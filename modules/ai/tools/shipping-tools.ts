import type { FunctionDeclaration, Tool } from "@google/genai";
import { getOrdersForUser, trackOrderForUser } from "../data/mock-store";
import { getRequiredStringArgument } from "./tool-utils";

const declarations: FunctionDeclaration[] = [
    {
        name: "track_order",
        description: "Track an order by order ID or tracking number.",
        parametersJsonSchema: {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description: "Order ID (e.g. ORD-1001) or tracking number (e.g. TRK-7829104)",
                },
            },
            required: ["query"],
            additionalProperties: false,
        },
    },
    {
        name: "get_order_status",
        description: "Get a summary of the customer's recent orders.",
        parametersJsonSchema: {
            type: "object",
            properties: {},
            additionalProperties: false,
        },
    },
];

export const shippingTools: Tool[] = [{ functionDeclarations: declarations }];

export async function executeShippingTool(
    name: string,
    args: Record<string, unknown>,
    userId: string,
): Promise<string> {
    switch (name) {
        case "track_order": {
            const query = getRequiredStringArgument(args, "query");
            const order = trackOrderForUser(userId, query);
            return order
                ? JSON.stringify(order, null, 2)
                : `No order found for "${query}".`;
        }
        case "get_order_status":
            return JSON.stringify(getOrdersForUser(userId), null, 2);
        default:
            throw new Error(`Unsupported shipping tool: ${name}`);
    }
}
