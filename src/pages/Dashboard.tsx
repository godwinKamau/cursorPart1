import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useUser } from "@clerk/clerk-react";
import { useParams, Navigate } from "react-router-dom";
import { api } from "../../convex/_generated/api";
import StatusBadge from "../components/StatusBadge";
import type { Id } from "../../convex/_generated/dataModel";

type TicketDoc = {
  _id: Id<"tickets">;
  projectId: Id<"projects">;
  title: string;
  description: string;
  status: string;
  priority: string;
  assignedTo?: string;
  assignedToName?: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
};

export default function Dashboard() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useUser();
  const clerkId = user?.id ?? "";

  const tickets = useQuery(
    api.tickets.getByProject,
    projectId ? { projectId: projectId as Id<"projects"> } : "skip"
  );
  const membership = useQuery(
    api.projects.getMyMembership,
    projectId
      ? { projectId: projectId as Id<"projects">, clerkId }
      : "skip"
  );
  const members = useQuery(
    api.projects.getMembers,
    projectId ? { projectId: projectId as Id<"projects"> } : "skip"
  );

  const assignTicket = useMutation(api.tickets.assign);
  const removeTicket = useMutation(api.tickets.remove);
  const updateStatus = useMutation(api.tickets.updateStatus);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTicket, setSelectedTicket] = useState<TicketDoc | null>(null);

  if (!projectId) return <Navigate to="/projects" replace />;

  if (tickets === undefined || membership === undefined || members === undefined) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (!membership) {
    return <Navigate to="/projects" replace />;
  }

  const isAdmin = membership.role === "admin";

  // Filter tickets
  let filtered = tickets ?? [];
  if (statusFilter !== "all") {
    filtered = filtered.filter((t) => t.status === statusFilter);
  }
  if (priorityFilter !== "all") {
    filtered = filtered.filter((t) => t.priority === priorityFilter);
  }
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        (t.assignedToName && t.assignedToName.toLowerCase().includes(q))
    );
  }

  const handleAssign = async (
    ticketId: Id<"tickets">,
    memberClerkId: string
  ) => {
    const assignee = members?.find((m) => m.clerkId === memberClerkId);
    if (assignee) {
      await assignTicket({
        ticketId,
        assignedTo: memberClerkId,
        assignedToName: assignee.name,
      });
    }
  };

  const handleDelete = async (ticketId: Id<"tickets">) => {
    if (window.confirm("Are you sure you want to delete this ticket?")) {
      await removeTicket({ ticketId });
    }
  };

  const handleStatusChange = async (
    ticketId: Id<"tickets">,
    status: string
  ) => {
    await updateStatus({
      ticketId,
      status: status as
        | "open"
        | "in_progress"
        | "needs_review"
        | "needs_assistance"
        | "completed",
    });
  };

  // Stats
  const allTickets = tickets ?? [];
  const totalOpen = allTickets.filter((t) => t.status === "open").length;
  const totalInProgress = allTickets.filter(
    (t) => t.status === "in_progress"
  ).length;
  const totalReview = allTickets.filter(
    (t) => t.status === "needs_review"
  ).length;
  const totalCompleted = allTickets.filter(
    (t) => t.status === "completed"
  ).length;

  return (
    <div>
      {/* Ticket detail modal */}
      {selectedTicket && (
        <TicketDetailModal
          ticket={selectedTicket}
          assignedToLabel={
            !selectedTicket.assignedToName
              ? "Unassigned"
              : selectedTicket.assignedTo === clerkId
              ? `${selectedTicket.assignedToName} (You)`
              : selectedTicket.assignedToName
          }
          onClose={() => setSelectedTicket(null)}
        />
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Open" count={totalOpen} color="gray" />
        <StatCard label="In Progress" count={totalInProgress} color="blue" />
        <StatCard label="Needs Review" count={totalReview} color="yellow" />
        <StatCard label="Completed" count={totalCompleted} color="green" />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Search tickets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="needs_review">Needs Review</option>
            <option value="needs_assistance">Needs Assistance</option>
            <option value="completed">Completed</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Ticket table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ticket
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Priority
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Assigned To
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                {isAdmin && (
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 6 : 5}
                    className="px-6 py-12 text-center text-gray-500"
                  >
                    No tickets found.
                  </td>
                </tr>
              ) : (
                filtered.map((ticket) => (
                  <tr
                    key={ticket._id}
                    onClick={() => setSelectedTicket(ticket as TicketDoc)}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {ticket.title}
                      </div>
                      <div className="text-sm text-gray-500 truncate max-w-xs">
                        {ticket.description}
                      </div>
                    </td>
                    <td
                      className="px-6 py-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {ticket.assignedTo === clerkId ? (
                        <select
                          value={ticket.status}
                          onChange={(e) =>
                            handleStatusChange(ticket._id, e.target.value)
                          }
                          className="text-xs border border-gray-200 rounded-lg px-2 py-1 focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="needs_review">Needs Review</option>
                          <option value="needs_assistance">
                            Needs Assistance
                          </option>
                          <option value="completed">Completed</option>
                        </select>
                      ) : (
                        <StatusBadge status={ticket.status} />
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td
                      className="px-6 py-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isAdmin ? (
                        <select
                          value={ticket.assignedTo ?? ""}
                          onChange={(e) =>
                            handleAssign(ticket._id, e.target.value)
                          }
                          className="text-sm border border-gray-200 rounded-lg px-2 py-1 focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                          <option value="">Unassigned</option>
                          {(members ?? []).map((m) => (
                            <option key={m.clerkId} value={m.clerkId}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-sm text-gray-700">
                          {!ticket.assignedToName
                            ? "Unassigned"
                            : ticket.assignedTo === clerkId
                            ? `${ticket.assignedToName} (You)`
                            : ticket.assignedToName}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </td>
                    {isAdmin && (
                      <td
                        className="px-6 py-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => handleDelete(ticket._id)}
                          className="text-red-600 hover:text-red-800 text-sm font-medium transition-colors"
                        >
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  count,
  color,
}: {
  label: string;
  count: number;
  color: string;
}) {
  const colorMap: Record<string, string> = {
    gray: "bg-gray-50 border-gray-200 text-gray-700",
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    yellow: "bg-yellow-50 border-yellow-200 text-yellow-700",
    green: "bg-green-50 border-green-200 text-green-700",
  };
  return (
    <div className={`rounded-xl border p-4 ${colorMap[color]}`}>
      <div className="text-2xl font-bold">{count}</div>
      <div className="text-sm font-medium opacity-75">{label}</div>
    </div>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const map: Record<string, string> = {
    high: "bg-red-100 text-red-700",
    medium: "bg-amber-100 text-amber-700",
    low: "bg-slate-100 text-slate-700",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${map[priority] ?? map.low}`}
    >
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  );
}

function TicketDetailModal({
  ticket,
  assignedToLabel,
  onClose,
}: {
  ticket: TicketDoc;
  assignedToLabel: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-detail-title"
    >
      <div
        className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2
            id="ticket-detail-title"
            className="text-lg font-semibold text-gray-900"
          >
            Ticket details
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1 rounded transition-colors"
            aria-label="Close"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
        <div className="px-6 py-4 overflow-y-auto flex-1 space-y-4">
          <div>
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
              Title
            </h3>
            <p className="text-sm font-medium text-gray-900">{ticket.title}</p>
          </div>
          <div>
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
              Description
            </h3>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">
              {ticket.description}
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <div>
              <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                Status
              </h3>
              <StatusBadge status={ticket.status} />
            </div>
            <div>
              <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                Priority
              </h3>
              <PriorityBadge priority={ticket.priority} />
            </div>
            <div>
              <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                Assigned to
              </h3>
              <p className="text-sm text-gray-700">{assignedToLabel}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-gray-500">
            <span>
              Created {new Date(ticket.createdAt).toLocaleString()}
            </span>
            <span>
              Updated {new Date(ticket.updatedAt).toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
