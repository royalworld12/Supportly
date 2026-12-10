import type { Content } from "@google/genai";
import { Message, MESSAGE_ROLE } from "@/lib/generated/prisma/client";

export function messageToInput(messages: Message[]): Content[] {
    return messages.map((message) => ({
        role: message.role === MESSAGE_ROLE.USER ? "user" : "model",
        parts: [{ text: message.content }]
    }));
}