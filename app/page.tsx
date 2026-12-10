import { isAdminUser } from "@/modules/auth/admin";
import { ChatApp } from "@/modules/chat/components/chat-app";
import { requireAuth } from "@/modules/auth/actions";

export const instant = false;

export default async function Home() {
  const session = await requireAuth();
  return <ChatApp isAdmin={isAdminUser(session.user)} />;
}
