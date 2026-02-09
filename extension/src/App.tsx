import {
  SignedIn,
  SignedOut,
  UserButton,
  useUser,
  useClerk,
} from "@clerk/chrome-extension";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "needs_review", label: "Needs Review" },
  { value: "needs_assistance", label: "Needs Assistance" },
  { value: "completed", label: "Completed" },
] as const;

export default function App() {
  return (
    <>
      <SignedOut>
        <SignInScreen />
      </SignedOut>
      <SignedIn>
        <TicketDashboard />
      </SignedIn>
    </>
  );
}

/* ── Sign-in screen ── */
function SignInScreen() {
  const clerk = useClerk();
  const popupUrl = chrome.runtime.getURL("popup.html");

  const handleSignIn = () => {
    if (!clerk.loaded) return;
    
    // Get the sign-in URL from Clerk
    const signInUrl = clerk.buildSignInUrl({
      redirectUrl: popupUrl,
    });
    
    // Open in a new tab for Chrome extension
    chrome.tabs.create({ url: signInUrl });
  };

  return (
    <div className="sign-in-container">
      <svg
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#4f46e5"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15 5v2" />
        <path d="M15 11v2" />
        <path d="M15 17v2" />
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18" />
        <path d="M3 15h18" />
        <path d="M9 3v18" />
      </svg>
      <h2>Ticket Tracker</h2>
      <p>Sign in to view and update your assigned tickets.</p>
      <button 
        className="sign-in-btn" 
        onClick={handleSignIn}
        disabled={!clerk.loaded}
      >
        Sign In
      </button>
    </div>
  );
}

/* ── Ticket dashboard (signed-in view) ── */
function TicketDashboard() {
  const { user } = useUser();
  const clerkId = user?.id ?? "";

  const tickets = useQuery(
    api.tickets.getActiveByUser,
    clerkId ? { clerkId } : "skip"
  );
  const updateStatus = useMutation(api.tickets.updateStatus);

  const handleStatusChange = async (
    ticketId: Id<"tickets">,
    newStatus: string
  ) => {
    await updateStatus({
      ticketId,
      status: newStatus as
        | "open"
        | "in_progress"
        | "needs_review"
        | "needs_assistance"
        | "completed",
    });
  };

  return (
    <>
      {/* Header */}
      <header className="popup-header">
        <h1>Ticket Tracker</h1>
        <div className="user-area">
          {tickets !== undefined && (
            <span className="ticket-count">
              {tickets.length} ticket{tickets.length !== 1 ? "s" : ""}
            </span>
          )}
          <UserButton />
        </div>
      </header>

      {/* Content */}
      <div className="popup-content">
        {tickets === undefined ? (
          <div className="loading">
            <div className="spinner" />
          </div>
        ) : tickets.length === 0 ? (
          <div className="empty-state">
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#d1d5db"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <p>No active tickets assigned to you.</p>
          </div>
        ) : (
          <div className="ticket-list">
            {tickets.map((ticket) => (
              <TicketCard
                key={ticket._id}
                ticket={ticket}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/* ── Individual ticket card ── */
function TicketCard({
  ticket,
  onStatusChange,
}: {
  ticket: {
    _id: Id<"tickets">;
    title: string;
    description: string;
    status: string;
    priority: string;
  };
  onStatusChange: (ticketId: Id<"tickets">, status: string) => void;
}) {
  return (
    <div className="ticket-card">
      <div className="ticket-title">{ticket.title}</div>
      <div className="ticket-meta">
        <span className={`priority-badge priority-${ticket.priority}`}>
          {ticket.priority}
        </span>
        <select
          className={`status-select status-${ticket.status}`}
          value={ticket.status}
          onChange={(e) => onStatusChange(ticket._id, e.target.value)}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
