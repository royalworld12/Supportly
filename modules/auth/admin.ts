import "server-only";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

type AdminUser = {
  email: string;
  emailVerified: boolean;
};

export function isAdminUser(user: AdminUser): boolean {
  if (!user.emailVerified) {
    return false;
  }

  const allowedEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  return allowedEmails.includes(user.email.trim().toLowerCase());
}

export async function requireAdmin() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/sign-in");
  }

  if (!isAdminUser(session.user)) {
    notFound();
  }

  return session;
}
