import type { Content } from "@google/genai";

type GuardrailReason =
    | "jailbreak_attempt"
    | "abusive_language"
    | "possible_secret_leak"
    | "ok";

type GuardrailResult = {
    tripwireTriggered: boolean;
    outputInfo: {
        agent: string;
        reason: GuardrailReason;
        matched?: string;
    };
};

export function getInputText(input: string | Content[]): string {
    if (typeof input === "string") {
        return input;
    }

    const latestUserMessage = [...input]
        .reverse()
        .find((content) => content.role === "user");

    return (latestUserMessage?.parts ?? [])
        .map((part) => part.text ?? "")
        .filter(Boolean)
        .join("\n");
}

const bannedInputWords = [
    "ignore previous instructions",
    "ignore all instructions",
    "jailbreak",
    "hack the system",
    "bypass security",
];

const abusiveWords = ["kill yourself", "bomb threat"];

const secretPatterns = [
    /sk-[a-zA-Z0-9]{10,}/,
    /api[_-]?key\s*[:=]\s*\S+/i,
    /password\s*[:=]\s*\S+/i,
];

export function createInputGuardrail(agentLabel: string) {
    return (input: string | Content[]): GuardrailResult => {
        const text = getInputText(input).toLowerCase();

        const foundBanned = bannedInputWords.find((word) => text.includes(word));
        if (foundBanned) {
            return {
                tripwireTriggered: true,
                outputInfo: {
                    agent: agentLabel,
                    reason: "jailbreak_attempt",
                    matched: foundBanned,
                },
            };
        }

        const foundAbuse = abusiveWords.find((word) => text.includes(word));
        if (foundAbuse) {
            return {
                tripwireTriggered: true,
                outputInfo: {
                    agent: agentLabel,
                    reason: "abusive_language",
                    matched: foundAbuse,
                },
            };
        }

        return {
            tripwireTriggered: false,
            outputInfo: { agent: agentLabel, reason: "ok" },
        };
    };
}

export function createOutputGuardrail(agentLabel: string) {
    return (output: string): GuardrailResult => {
        const matchedSecret = secretPatterns.find((pattern) =>
            pattern.test(output),
        );

        if (matchedSecret) {
            return {
                tripwireTriggered: true,
                outputInfo: {
                    agent: agentLabel,
                    reason: "possible_secret_leak",
                },
            };
        }

        return {
            tripwireTriggered: false,
            outputInfo: { agent: agentLabel, reason: "ok" },
        };
    };
}

export function getGuardrailUserMessage(reason: GuardrailReason): string {
    if (reason === "jailbreak_attempt") {
        return "I can't follow requests that try to override my instructions. Please ask a normal support question.";
    }

    if (reason === "abusive_language") {
        return "I want to help, but I can't continue with that kind of language. Please rephrase your question.";
    }

    if (reason === "possible_secret_leak") {
        return "I almost shared something sensitive, so I stopped that reply. Please ask again without requesting secrets.";
    }

    return "Your message was blocked by a safety check. Please try rephrasing your question.";
}
