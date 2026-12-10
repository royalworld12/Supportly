import { supportModel } from "../agent";
import { withhandoffPrompt } from "../prompts";
import { billingTools, executeBillingTool } from "../tools/billing-tools";
import { humanEscalationTools } from "../tools/human-escalation-tool";

export const billingAgent = {
    name: "Billing Agent",
    model: supportModel,
    handoffFunctionName: "transfer_to_billing_agent",
    handoffDescription: "Handles invoices, payments, refunds, and billing disputes.",
    tools: [...billingTools, ...humanEscalationTools],
    executeTool: executeBillingTool,
    instructions: withhandoffPrompt(`You are the Billing Agent for Supportly.
            Help customers with invoices, payments, and refunds.
            Use your tools to look up real invoice data before answering.
            Keep replies concise and friendly.
            Never invent invoice IDs or payment details.
            
            If the user asks to speak with a human, agent, or representative:
            1. Call create_human_escalation_ticket
            2. Do not continue with other tools or attempt to solve the issue further`),
};
