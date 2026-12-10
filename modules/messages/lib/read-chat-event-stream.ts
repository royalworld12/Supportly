import type { ChatStreamEvent } from "./chat-stream-event";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function parseChatStreamEvent(line: string): ChatStreamEvent {
    const value: unknown = JSON.parse(line);

    if (!isRecord(value)) {
        throw new Error("Invalid chat stream event");
    }

    if (value.type === "agent" && typeof value.name === "string") {
        return { type: "agent", name: value.name };
    }

    if (value.type === "tool" && typeof value.name === "string") {
        return { type: "tool", name: value.name };
    }

    if (value.type === "text" && typeof value.delta === "string") {
        return { type: "text", delta: value.delta };
    }

    throw new Error("Invalid chat stream event");
}

export async function readChatEventStream(
    response: Response,
    onEvent: (event: ChatStreamEvent) => void,
): Promise<void> {
    if (!response.body) {
        throw new Error("No response stream");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
        while (true) {
            const { done, value } = await reader.read();
            buffer += decoder.decode(value, { stream: !done });

            let newlineIndex = buffer.indexOf("\n");
            while (newlineIndex !== -1) {
                const line = buffer.slice(0, newlineIndex).trim();
                buffer = buffer.slice(newlineIndex + 1);
                if (line) {
                    onEvent(parseChatStreamEvent(line));
                }
                newlineIndex = buffer.indexOf("\n");
            }

            if (done) {
                break;
            }
        }

        if (buffer.trim()) {
            onEvent(parseChatStreamEvent(buffer.trim()));
        }
    } finally {
        reader.releaseLock();
    }
}
