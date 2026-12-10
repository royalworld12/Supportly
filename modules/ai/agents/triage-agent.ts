import type { FunctionDeclaration, Tool } from "@google/genai";
import { supportModel } from "../agent";
import { withhandoffPrompt } from "../prompts";
import { billingAgent } from "./billing-agent";
import { shippingAgent } from "./shipping-agent";
import { technicalAgent } from "./technical-agent";
import { humanEscalationTools } from "../tools/human-escalation-tool";

const handoffAgents = [billingAgent, shippingAgent, technicalAgent];
const handoffDeclarations: FunctionDeclaration[] = handoffAgents.map((agent) => ({
    name: agent.handoffFunctionName,
    description: agent.handoffDescription,
    parametersJsonSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
    },
}));

export const triageAgentTools: Tool[] = [
    { functionDeclarations: handoffDeclarations },
    ...humanEscalationTools,
];

export const triageAgent = {
    name: "Support Triage Agent",
    instructions: withhandoffPrompt(`You are the front-line support triage agent for Supportly.
Your job is to understand the customer's question and hand off to the right specialist:

- Billing questions (invoices, payments, refunds) -> call transfer_to_billing_agent
- Shipping questions (orders, tracking, delivery) -> call transfer_to_shipping_agent
- Technical questions (bugs, crashes, tickets, how-to) -> call transfer_to_technical_agent

For simple greetings or general questions, answer directly.
If the customer explicitly asks for a human agent or representative, call create_human_escalation_ticket instead of handing off to a specialist.
Always be friendly and concise.`),
    model: supportModel,
    tools: triageAgentTools
};