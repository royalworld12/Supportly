"use client";

import { useState } from "react";
import type { ChatStreamEvent } from "../lib/chat-stream-event";
import { readChatEventStream } from "../lib/read-chat-event-stream";

type SendMessageInput = {
    conversationId: string;
    content: string;
    onChunk?:()=>void;
}

export function useChatStream(onMessageChange:() => Promise<unknown>) {
    const [streamingContent, setStreamingContent] = useState("");
    const [streamingAgentName, setStreamingAgentName] = useState<string | null>(null);
    const [streamingTools, setStreamingTools] = useState<string[]>([]);
    const [isStreaming, setIsStreaming] = useState(false);
    const [streamError, setStreamError] = useState<string | null>(null);

    async function sendMessage({
        conversationId,
        content,
        onChunk,
    }: SendMessageInput): Promise<boolean> {
        setIsStreaming(true);
        setStreamingContent("");
        setStreamingAgentName(null);
        setStreamingTools([]);
        setStreamError(null);

        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({conversationId, content})
            })

            if(!response.ok) {
                if (response.status === 423) {
                    await onMessageChange();
                    return false;
                }

                if (response.status === 401) {
                    setStreamError("Your session has expired. Please sign in again.");
                } else if (response.status >= 500) {
                    setStreamError(
                        "The AI support service is temporarily unavailable. Please try again.",
                    );
                } else {
                    setStreamError(
                        "Your message could not be sent. Please try again.",
                    );
                }
                return false;
            }

            await onMessageChange();

            let streamedText = "";
            await readChatEventStream(response, (event: ChatStreamEvent) => {
                if (event.type === "agent") {
                    setStreamingAgentName(event.name);
                } else if (event.type === "tool") {
                    setStreamingTools((tools) =>
                        tools.includes(event.name) ? tools : [...tools, event.name],
                    );
                } else {
                    streamedText += event.delta;
                    setStreamingContent(streamedText);
                }
                onChunk?.();
            })

            await onMessageChange()
            return true;

        } catch(error) {
            console.error("Error sending message:", error);
            setStreamError(
                "The AI support service could not complete this response. Please try again.",
            );
            return false;
        } finally {
            setIsStreaming(false);
            setStreamingContent("");
            setStreamingAgentName(null);
            setStreamingTools([]);
        }
        
    }

    return {
        streamingContent,
        streamingAgentName,
        streamingTools,
        isStreaming,
        streamError,
        sendMessage
    }
}