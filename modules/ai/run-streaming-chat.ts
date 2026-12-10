import prisma from '@/lib/db';
import type { Content, FunctionCall, Part } from '@google/genai';
import { createGeminiClient } from './agent';
import { specialistAgents, triageAgent } from './agents';
import { messageToInput } from './message-to-input';
import { MESSAGE_ROLE } from '@/lib/generated/prisma/enums';
import type { ChatStreamEvent } from '@/modules/messages/lib/chat-stream-event';
import {
    createInputGuardrail,
    createOutputGuardrail,
    getGuardrailUserMessage,
} from './guardrails';
import {
    executeHumanEscalationTool,
    HUMAN_ESCALATION_TOOL_NAME,
} from './tools/human-escalation-tool';

const MAX_TOOL_ROUNDS = 5;
const encoder = new TextEncoder();

type SpecialistAgent = (typeof specialistAgents)[number];

function encodeEvent(event: ChatStreamEvent): Uint8Array {
    return encoder.encode(`${JSON.stringify(event)}\n`);
}

async function streamSpecialistResponse(
    agent: SpecialistAgent,
    contents: Content[],
    userId: string,
    conversationId: string,
    onTool: (name: string) => void,
    geminiClient: ReturnType<typeof createGeminiClient>,
): Promise<string> {
    const conversationContents = [...contents];
    let responseText = "";

    for (let turn = 0; turn <= MAX_TOOL_ROUNDS; turn += 1) {
        const responseStream = await geminiClient.models.generateContentStream({
            model: agent.model,
            contents: conversationContents,
            config: {
                systemInstruction: agent.instructions,
                tools: agent.tools,
            },
        });

        const functionCalls = new Map<string, FunctionCall>();
        const modelParts: Part[] = [];

        for await (const chunk of responseStream) {
            modelParts.push(...(chunk.candidates?.[0]?.content?.parts ?? []));

            for (const functionCall of chunk.functionCalls ?? []) {
                const key = functionCall.id ??
                    `${functionCall.name ?? "unknown"}:${JSON.stringify(functionCall.args ?? {})}`;
                functionCalls.set(key, functionCall);
            }

            if (chunk.text) {
                responseText += chunk.text;
            }
        }

        const calls = [...functionCalls.values()];
        if (calls.length === 0) {
            return responseText;
        }

        const escalationCall = calls.find(
            (functionCall) =>
                functionCall.name === HUMAN_ESCALATION_TOOL_NAME,
        );
        if (escalationCall) {
            onTool(HUMAN_ESCALATION_TOOL_NAME);
            return executeHumanEscalationTool(conversationId, userId);
        }

        if (turn === MAX_TOOL_ROUNDS) {
            throw new Error(`Specialist exceeded the ${MAX_TOOL_ROUNDS}-round tool limit`);
        }

        conversationContents.push({
            role: "model",
            parts: modelParts.length > 0
                ? modelParts
                : calls.map((functionCall) => ({ functionCall })),
        });

        const functionResponses: Part[] = [];
        for (const functionCall of calls) {
            if (!functionCall.name) {
                throw new Error("Gemini returned a specialist tool call without a name");
            }

            onTool(functionCall.name);

            const result = await agent.executeTool(
                functionCall.name,
                functionCall.args ?? {},
                userId,
            );
            functionResponses.push({
                functionResponse: {
                    name: functionCall.name,
                    response: { result },
                },
            });
        }

        conversationContents.push({
            role: "user",
            parts: functionResponses,
        });
    }

    return responseText;
}

async function SaveUserMessage(conversationId: string, content: string) {
    await prisma.message.create({
        data: {
            conversationId,
            content,
            role: MESSAGE_ROLE.USER
        }
    })
}

async function SaveAssistantMessage(
    conversationId: string,
    content: string,
    agentName: string | null,
    toolsUsed: string[],
) {
    await prisma.message.create({
        data: {
            conversationId,
            content,
            role: MESSAGE_ROLE.ASSISTANT,
            agentName,
            toolsUsed,
        }
    })

    await prisma.conversation.update({
        where: {id: conversationId},
        data: {updatedAt: new Date()}
    })
}

async function getConversationMessages(conversationId: string) {
    return prisma.message.findMany({
        where: {conversationId},
        orderBy: {createdAt: "asc"}
    })
} 

export async function runStreamingSupportChat(
    conversationId: string,
    userMessage: string,
    userId: string,
) {
    await SaveUserMessage(conversationId, userMessage);

    const messages = await getConversationMessages(conversationId);
    const inputGuardrail = createInputGuardrail(triageAgent.name);
    const inputResult = inputGuardrail(userMessage);
    if (inputResult.tripwireTriggered) {
        const assistantReply = getGuardrailUserMessage(inputResult.outputInfo.reason);
        await SaveAssistantMessage(conversationId, assistantReply, triageAgent.name, []);

        return new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(encodeEvent({ type: "agent", name: triageAgent.name }));
                controller.enqueue(encodeEvent({ type: "text", delta: assistantReply }));
                controller.close();
            },
        });
    }

    const blockedReplies = new Set([
        getGuardrailUserMessage("jailbreak_attempt"),
        getGuardrailUserMessage("abusive_language"),
        getGuardrailUserMessage("possible_secret_leak"),
    ]);
    const safeMessages = messages.filter((message) => {
        if (message.role === MESSAGE_ROLE.USER) {
            return !inputGuardrail(message.content).tripwireTriggered;
        }

        return !blockedReplies.has(message.content);
    });
    const contents = messageToInput(safeMessages);

    const geminiClient = createGeminiClient();
    const responseStream = await geminiClient.models.generateContentStream({
        model: triageAgent.model,
        contents,
        config: {
            systemInstruction: triageAgent.instructions,
            tools: triageAgent.tools
        }
    });

    let assistantReply = "";
    let activeAgentName = triageAgent.name;
    const toolsUsed: string[] = [];

    return new ReadableStream<Uint8Array>({
        async start(controller) {
            const emitEvent = (event: ChatStreamEvent) => {
                controller.enqueue(encodeEvent(event));
            };
            const recordTool = (name: string) => {
                if (!toolsUsed.includes(name)) {
                    toolsUsed.push(name);
                    emitEvent({ type: "tool", name });
                }
            };

            try {
                emitEvent({ type: "agent", name: activeAgentName });

                let handoffFunctionCall: FunctionCall | undefined;

                for await (const chunk of responseStream) {
                    if (handoffFunctionCall?.name === HUMAN_ESCALATION_TOOL_NAME) {
                        continue;
                    }

                    if (chunk.functionCalls?.length) {
                        const escalationCall = chunk.functionCalls.find(
                            (functionCall) =>
                                functionCall.name === HUMAN_ESCALATION_TOOL_NAME,
                        );
                        if (escalationCall) {
                            handoffFunctionCall = escalationCall;
                            continue;
                        }

                        if (chunk.functionCalls.length > 1) {
                            throw new Error("Multiple triage tool calls are not supported");
                        }

                        const nextFunctionCall = chunk.functionCalls[0];
                        if (
                            handoffFunctionCall &&
                            handoffFunctionCall.name !== nextFunctionCall.name
                        ) {
                            throw new Error("Gemini returned conflicting specialist handoffs");
                        }
                        handoffFunctionCall = nextFunctionCall;
                    }

                    if (chunk.text) {
                        assistantReply += chunk.text;
                    }
                }

                if (handoffFunctionCall) {
                    if (handoffFunctionCall.name === HUMAN_ESCALATION_TOOL_NAME) {
                        recordTool(HUMAN_ESCALATION_TOOL_NAME);
                        assistantReply = await executeHumanEscalationTool(
                            conversationId,
                            userId,
                        );
                    } else {
                        const specialistAgent = specialistAgents.find(
                            (agent) =>
                                agent.handoffFunctionName ===
                                handoffFunctionCall?.name
                        );

                        if (!specialistAgent) {
                            throw new Error(
                                `No specialist agent found for handoff: ${handoffFunctionCall.name ?? "unknown"}`
                            );
                        }

                        activeAgentName = specialistAgent.name;
                        emitEvent({ type: "agent", name: activeAgentName });

                        assistantReply = await streamSpecialistResponse(
                            specialistAgent,
                            contents,
                            userId,
                            conversationId,
                            recordTool,
                            geminiClient,
                        );
                    }
                }

                const outputResult = createOutputGuardrail(activeAgentName)(assistantReply);
                if (outputResult.tripwireTriggered) {
                    assistantReply = getGuardrailUserMessage(outputResult.outputInfo.reason);
                }

                // Buffer text until the complete response passes the secret scan.
                if (assistantReply) {
                    emitEvent({ type: "text", delta: assistantReply });
                }

                await SaveAssistantMessage(
                    conversationId,
                    assistantReply,
                    activeAgentName,
                    toolsUsed,
                );
                controller.close();
            } catch(error) {
                controller.error(error);
            }
        }
    })

}