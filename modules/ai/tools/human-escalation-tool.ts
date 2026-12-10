import type { FunctionDeclaration, Tool } from "@google/genai";
import { createHumanEscalationTicket } from "@/modules/tickets/service";

export const HUMAN_ESCALATION_TOOL_NAME = "create_human_escalation_ticket";

const declaration: FunctionDeclaration = {
  name: HUMAN_ESCALATION_TOOL_NAME,
  description:
    "Create a human support ticket when the customer explicitly asks for a human agent or representative.",
  parametersJsonSchema: {
    type: "object",
    properties: {},
    additionalProperties: false,
  },
};

export const humanEscalationTools: Tool[] = [
  { functionDeclarations: [declaration] },
];

export async function executeHumanEscalationTool(
  conversationId: string,
  userId: string,
): Promise<string> {
  const result = await createHumanEscalationTicket(conversationId, userId);
  return result.message;
}
