import Link from "next/link";
import { updateTicketAction } from "@/modules/tickets/actions";
import { getAdminTickets } from "@/modules/tickets/service";

export const instant = false;

const ticketStatuses = ["OPEN", "IN_PROGRESS", "RESOLVED"] as const;
const ticketPriorities = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

export default async function AdminTicketsPage() {
  const tickets = await getAdminTickets();

  return (
    <main className="min-h-svh bg-background px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Support tickets
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Update ticket status to manage the customer handoff. Resolving a
              ticket unlocks AI replies for its conversation.
            </p>
          </div>
          <Link
            href="/"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Back to chat
          </Link>
        </div>

        {tickets.length === 0 ? (
          <div className="rounded-xl border px-6 py-12 text-center text-sm text-muted-foreground">
            No support tickets yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Ticket</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Conversation</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {tickets.map((ticket) => (
                  <tr key={ticket.id} className="align-top">
                    <td className="max-w-sm px-4 py-4">
                      <p className="font-medium">{ticket.title}</p>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
                        {ticket.description}
                      </p>
                      <p className="mt-2 break-all text-xs text-muted-foreground">
                        {ticket.id}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p>{ticket.user.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {ticket.user.email}
                      </p>
                    </td>
                    <td className="px-4 py-4">{ticket.conversation.title}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">
                      {ticket.createdAt.toLocaleString()}
                    </td>
                    <td className="px-4 py-4">
                      <form action={updateTicketAction} className="grid gap-2">
                        <input
                          type="hidden"
                          name="ticketId"
                          value={ticket.id}
                        />
                        <label className="grid gap-1 text-xs text-muted-foreground">
                          Status
                          <select
                            name="status"
                            defaultValue={ticket.status}
                            className="h-9 rounded-md border bg-background px-2 text-sm text-foreground"
                          >
                            {ticketStatuses.map((status) => (
                              <option key={status} value={status}>
                                {status.replace("_", " ")}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="grid gap-1 text-xs text-muted-foreground">
                          Priority
                          <select
                            name="priority"
                            defaultValue={ticket.priority}
                            className="h-9 rounded-md border bg-background px-2 text-sm text-foreground"
                          >
                            {ticketPriorities.map((priority) => (
                              <option key={priority} value={priority}>
                                {priority}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="submit"
                          className="mt-1 h-9 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90"
                        >
                          Save changes
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
