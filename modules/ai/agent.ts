import { GoogleGenAI } from "@google/genai";

export const supportAgentInstructions =
    "You are a friendly customer support assistant for Supportly. " +
    "Answer clearly, keep replies concise, and ask follow-up questions when helpful.";

export const supportModel = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";

export function createGeminiClient() {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not set");
    }

    return new GoogleGenAI({ apiKey });
}