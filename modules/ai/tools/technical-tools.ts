import type { FunctionDeclaration, Tool } from "@google/genai";
import { searchKnowledgeBase } from "../data/mock-store";
import { getRequiredStringArgument } from "./tool-utils";

const declarations: FunctionDeclaration[] = [
    {
        name: "search_knowledge_base",
        description: "Search the support knowledge base for technical help articles.",
        parametersJsonSchema: {
            type: "object",
            properties: {
                query: { type: "string", description: "Search terms, such as crash or password reset" },
            },
            required: ["query"],
            additionalProperties: false,
        },
    },
    {
        name: "get_ticket",
        description: "Look up a support ticket or knowledge-base entry by ID or topic. Ticket records are currently represented by knowledge-base entries.",
        parametersJsonSchema: {
            type: "object",
            properties: {
                ticketId: { type: "string", description: "Ticket ID, knowledge-base article ID, or related topic" },
            },
            required: ["ticketId"],
            additionalProperties: false,
        },
    },
];

export const technicalTools: Tool[] = [{ functionDeclarations: declarations }];

export async function executeTechnicalTool(
    name: string,
    args: Record<string, unknown>,
    userId: string,
): Promise<string> {
    if (!userId) {
        throw new Error("An authenticated user is required to use technical support tools");
    }

    switch (name) {
        case "search_knowledge_base": {
            const query = getRequiredStringArgument(args, "query");
            const articles = searchKnowledgeBase(query);
            return articles.length > 0
                ? JSON.stringify(articles, null, 2)
                : `No articles found for "${query}".`;
        }
        case "get_ticket": {
            const ticketId = getRequiredStringArgument(args, "ticketId");
            const entries = searchKnowledgeBase(ticketId);
            return entries.length > 0
                ? JSON.stringify(entries, null, 2)
                : `No ticket or knowledge-base entry found for "${ticketId}".`;
        }
        default:
            throw new Error(`Unsupported technical tool: ${name}`);
    }
}
