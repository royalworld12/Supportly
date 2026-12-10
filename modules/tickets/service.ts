import "server-only";

import prisma from "@/lib/db";
import { MESSAGE_ROLE } from "@/lib/generated/prisma/enums";
import { requireAdmin } from "@/modules/auth/admin";

const ACTIVE_TICKET_STATUSES = ["OPEN", "IN_PROGRESS"] as const;
const MAX_TRANSCRIPT_LENGTH = 12_000;

export async function getOpenTicketForConversation(
  conversationId: string,
  userId: string,
) {
  return prisma.ticket.findFirst({
    where: {
      conversationId,
      userId,
      status: { in: [...ACTIVE_TICKET_STATUSES] },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function createHumanEscalationTicket(
  conversationId: string,
  userId: string,
) {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId },
    select: {
      id: true,
      message: {
        select: { role: true, content: true },
        orderBy: { createdAt: "desc" },
        take: 12,
      },
    },
  });

  if (!conversation) {
    throw new Error("Conversation not found for the authenticated user");
  }

  const existing = await getOpenTicketForConversation(conversationId, userId);
  if (existing) {
    return {
      ticket: existing,
      created: false,
      message: `A human support ticket already exists for this conversation. Reference: ${existing.id}. AI replies remain paused until the ticket is resolved.`,
    };
  }

  const recentMessages = [...conversation.message].reverse();
  const latestUserMessage = [...recentMessages]
    .reverse()
    .find((message) => message.role === MESSAGE_ROLE.USER)?.content;
  const titleSource = latestUserMessage?.trim() || "Customer requested human support";
  const title =
    titleSource.length > 120 ? `${titleSource.slice(0, 117)}...` : titleSource;
  const transcript = recentMessages
    .map((message) => `${message.role}: ${message.content}`)
    .join("\n\n")
    .slice(-MAX_TRANSCRIPT_LENGTH);

  const ticket = await prisma.ticket.create({
    data: {
      title,
      description: transcript || "Customer requested human support.",
      priority: "MEDIUM",
      status: "OPEN",
      userId,
      conversationId,
    },
  });

  return {
    ticket,
    created: true,
    message: `I've created human support ticket ${ticket.id}. A human agent will follow up. AI replies are paused until the ticket is resolved.`,
  };
}

export async function getAdminTickets() {
  await requireAdmin();

  return prisma.ticket.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true, email: true } },
      conversation: { select: { title: true } },
    },
  });
}
