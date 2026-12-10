import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { runStreamingSupportChat } from "@/modules/ai/run-streaming-chat";
import { getOpenTicketForConversation } from "@/modules/tickets/service";

const streamHeaders = {
    "Content-Type":"application/x-ndjson; charset=utf-8",
    "Cache-Control":"no-cache"
}

export async function POST(request: Request) {
    const session  = await auth.api.getSession({
        headers: await headers()
    })

    if(!session) {
        return new Response("Unauthorized", {status: 401});
    }

    const {conversationId, content} = await request.json();

    if(
        typeof conversationId !== "string" ||
        typeof content !== "string" ||
        !conversationId.trim() ||
        !content.trim()
    ) {
        return new Response("Conversation ID and content are required", {status: 400});
    }

    const conversation = await prisma.conversation.findFirst({
        where: {
            id: conversationId,
            userId: session.user.id
        }
    })

    if(!conversation) {
        return new Response("Conversation not found", {status: 400});
    }

    const openTicket = await getOpenTicketForConversation(
        conversationId,
        session.user.id,
    );
    if (openTicket) {
        return new Response(
            "This conversation is with human support until its ticket is resolved.",
            { status: 423 },
        );
    }

    if(!process.env.GEMINI_API_KEY) {
        return new Response("Gemini API key is not set", {status: 500})
    }

    const stream = await runStreamingSupportChat(conversationId, content, session.user.id);

    return new Response(stream, {headers: streamHeaders})

}