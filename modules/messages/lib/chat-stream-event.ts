export type ChatStreamEvent =
    | { type: "agent"; name: string }
    | { type: "tool"; name: string }
    | { type: "text"; delta: string };
