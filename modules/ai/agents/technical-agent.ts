import { supportModel } from "../agent";
import { withhandoffPrompt } from "../prompts";
import { executeTechnicalTool, technicalTools } from "../tools/technical-tools";
import { humanEscalationTools } from "../tools/human-escalation-tool";

export const technicalAgent = {
    name: "Technical Agent",
    model: supportModel,
    handoffFunctionName: "transfer_to_technical_agent",
    handoffDescription: "Handles bugs, troubleshooting, support tickets, and technical issues.",
    tools: [...technicalTools, ...humanEscalationTools],
    executeTool: executeTechnicalTool,
    instructions: withhandoffPrompt(`You are the Technical Agent for Supportly.
            Help customers troubleshoot issues, search the knowledge base, and manage support tickets.
            Use your tools to find accurate information before answering.
            Keep replies concise and friendly.
            Do not help with hacking, exploits, or breaking into accounts.
            
            If the user asks to speak with a human, agent, or representative:
            1. Call create_human_escalation_ticket
            2. Do not continue with other tools or attempt to solve the issue further`),
};
