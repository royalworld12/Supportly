import type { FunctionDeclaration, Tool } from "@google/genai";
import {
    getInvoiceForUser,
    getInvoicesForUser,
    requestRefundForUser,
} from "../data/mock-store";
import { getRequiredStringArgument } from "./tool-utils";

const declarations: FunctionDeclaration[] = [
    {
        name: "get_invoices",
        description: "List all invoices for the current customer.",
        parametersJsonSchema: {
            type: "object",
            properties: {},
            additionalProperties: false,
        },
    },
    {
        name: "get_invoice_details",
        description: "Get details for a specific invoice by ID.",
        parametersJsonSchema: {
            type: "object",
            properties: {
                invoiceId: { type: "string", description: "The invoice ID, e.g. INV-1001" },
            },
            required: ["invoiceId"],
            additionalProperties: false,
        },
    },
    {
        name: "request_refund",
        description: "Submit a refund request for an invoice.",
        parametersJsonSchema: {
            type: "object",
            properties: {
                invoiceId: { type: "string", description: "The invoice ID to refund" },
                reason: { type: "string", description: "Why the customer wants a refund" },
            },
            required: ["invoiceId", "reason"],
            additionalProperties: false,
        },
    },
];

export const billingTools: Tool[] = [{ functionDeclarations: declarations }];

export async function executeBillingTool(
    name: string,
    args: Record<string, unknown>,
    userId: string,
): Promise<string> {
    switch (name) {
        case "get_invoices":
            return JSON.stringify(getInvoicesForUser(userId), null, 2);
        case "get_invoice_details": {
            const invoiceId = getRequiredStringArgument(args, "invoiceId");
            const invoice = getInvoiceForUser(userId, invoiceId);
            return invoice
                ? JSON.stringify(invoice, null, 2)
                : `Invoice ${invoiceId} was not found.`;
        }
        case "request_refund": {
            const invoiceId = getRequiredStringArgument(args, "invoiceId");
            const reason = getRequiredStringArgument(args, "reason");
            return requestRefundForUser(userId, invoiceId, reason).message;
        }
        default:
            throw new Error(`Unsupported billing tool: ${name}`);
    }
}
