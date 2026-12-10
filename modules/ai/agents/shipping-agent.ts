import { supportModel } from "../agent";
import { withhandoffPrompt } from "../prompts";
import { executeShippingTool, shippingTools } from "../tools/shipping-tools";
import { humanEscalationTools } from "../tools/human-escalation-tool";

export const shippingAgent = {
    name: "Shipping Agent",
    model: supportModel,
    handoffFunctionName: "transfer_to_shipping_agent",
    handoffDescription: "Handles order tracking, delivery status, and shipping questions.",
    tools: [...shippingTools, ...humanEscalationTools],
    executeTool: executeShippingTool,
    instructions: withhandoffPrompt(`You are the Shipping Agent for Supportly.
Help customers track orders and check delivery status.
Use your tools to look up order data before answering.
Keep replies concise and friendly.
Never invent tracking numbers or delivery dates.

If the user asks to speak with a human, agent, or representative:
1. Call create_human_escalation_ticket
2. Do not continue with other tools or attempt to solve the issue further`),
};
