"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { requireAdmin } from "@/modules/auth/admin";
import { requireAuth } from "@/modules/auth/actions";
import { getOpenTicketForConversation } from "../service";

function getRequiredString(formData: FormData, name: string): string {
  const value = formData.get(name);

  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Ticket field "${name}" must be a non-empty string`);
  }

  return value.trim();
}

function parseTicketStatus(value: string) {
  switch (value) {
    case "OPEN":
    case "IN_PROGRESS":
    case "RESOLVED":
      return value;
    default:
      throw new Error("Invalid ticket status");
  }
}

function parseTicketPriority(value: string) {
  switch (value) {
    case "LOW":
    case "MEDIUM":
    case "HIGH":
    case "URGENT":
      return value;
    default:
      throw new Error("Invalid ticket priority");
  }
}

export async function getOpenTicketForCurrentConversation(
  conversationId: string,
) {
  const session = await requireAuth();
  return getOpenTicketForConversation(conversationId, session.user.id);
}

export async function getTicketByIdForCurrentUser(ticketId: string) {
  const session = await requireAuth();

  return prisma.ticket.findFirst({
    where: {
      id: ticketId,
      userId: session.user.id,
    },
  });
}

export async function getTicketsForCurrentUser() {
  const session = await requireAuth();

  return prisma.ticket.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });
}

export async function updateTicketAction(formData: FormData) {
  await requireAdmin();

  const ticketId = getRequiredString(formData, "ticketId");
  const status = parseTicketStatus(getRequiredString(formData, "status"));
  const priority = parseTicketPriority(getRequiredString(formData, "priority"));

  await prisma.ticket.update({
    where: { id: ticketId },
    data: { status, priority },
  });

  revalidatePath("/admin/tickets");
}
