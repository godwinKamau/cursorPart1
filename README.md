# Ticket System

A ticketing system with a **React admin website** and a **Chrome extension** for users to update their ticket status. Built with **Convex** (real-time backend), **Clerk** (authentication), and **Tailwind CSS**.

## Architecture

- **Admin Website** (React + Vite) — Admins create, assign, and manage tickets
- **Chrome Extension** (React + Vite) — Users view assigned tickets and update status
- **Convex** — Serverless backend with real-time subscriptions
- **Clerk** — Authentication (email/password + Google OAuth)

## Prerequisites

- Node.js 18+
- A [Convex](https://convex.dev) account (free tier)
- A [Clerk](https://clerk.com) account (free tier)

## Setup

### 1. Clerk Configuration

1. Create a new Clerk application at [dashboard.clerk.com](https://dashboard.clerk.com)
2. Enable **Email/Password** and **Google OAuth** sign-in methods
3. Go to **JWT Templates** and create a new template:
   - Name: `convex`
   - Issuer: Copy this value (you'll need it for Convex)
4. Copy your **Publishable Key** from the Clerk dashboard

### 2. Convex Configuration

1. Install the Convex CLI globally (optional): `npm install -g convex`
2. From the project root, run:
   ```bash
   npx convex dev
   ```
   This will prompt you to log in to Convex and create a new project.
3. In the [Convex dashboard](https://dashboard.convex.dev), go to **Settings > Environment Variables** and add:
   - `CLERK_JWT_ISSUER_DOMAIN` = your Clerk JWT issuer domain (e.g., `https://your-app.clerk.accounts.dev`)

### 3. Environment Variables

Create `.env.local` in the project root:

```
VITE_CONVEX_URL=<your convex deployment URL>
VITE_CLERK_PUBLISHABLE_KEY=<your clerk publishable key>
```

Create `.env.local` in the `extension/` folder with the same values:

```
VITE_CONVEX_URL=<your convex deployment URL>
VITE_CLERK_PUBLISHABLE_KEY=<your clerk publishable key>
```

### 4. Install Dependencies

```bash
# Root project (admin website)
npm install

# Chrome extension
cd extension
npm install
```

### 5. Run the Admin Website

```bash
# From the project root
npx convex dev   # Start Convex dev server (keep this running)
npm run dev       # Start Vite dev server
```

Visit `http://localhost:5173` to access the admin website.

### 6. Build the Chrome Extension

```bash
cd extension
npm run build
```

Then load the extension in Chrome:
1. Go to `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `extension/` folder (the folder containing `manifest.json`)

## Usage

### Admin Website

1. **Sign in** — The first user to sign in automatically becomes an admin
2. **Dashboard** — View all tickets with real-time status updates, filter by status/priority, search
3. **Create Ticket** — Create new tickets with title, description, priority, and optional assignee
4. **Manage Users** — View all users, promote/demote between admin and user roles

### Chrome Extension

1. **Sign in** — Users sign in through the extension popup
2. **View Tickets** — See all tickets assigned to you
3. **Update Status** — Change ticket status to:
   - **In Progress** — Currently working on it
   - **Needs Review** — Ready for review
   - **Needs Assistance** — Blocked or needs help
   - **Completed** — Done

Status changes sync in real-time to the admin dashboard.

## Project Structure

```
├── convex/                  # Convex backend
│   ├── schema.ts            # Database schema (users, tickets)
│   ├── tickets.ts           # Ticket queries & mutations
│   ├── users.ts             # User management functions
│   └── auth.config.ts       # Clerk auth config
├── src/                     # Admin website
│   ├── main.tsx             # Entry point with Clerk + Convex providers
│   ├── App.tsx              # Routes and user sync
│   ├── pages/
│   │   ├── Dashboard.tsx    # Ticket overview table
│   │   ├── CreateTicket.tsx # Ticket creation form
│   │   ├── ManageUsers.tsx  # User role management
│   │   └── LoginPage.tsx    # Sign-in page
│   └── components/
│       ├── Layout.tsx       # Navigation and layout
│       └── StatusBadge.tsx  # Status indicator component
├── extension/               # Chrome extension
│   ├── manifest.json        # Manifest V3
│   ├── src/popup/
│   │   ├── main.tsx         # Entry with Clerk + Convex
│   │   ├── Popup.tsx        # Main popup view
│   │   ├── Login.tsx        # Sign-in view
│   │   ├── TicketList.tsx   # Assigned tickets list
│   │   └── TicketItem.tsx   # Ticket with status dropdown
│   └── package.json
├── package.json
├── vite.config.ts
└── tailwind.config.js
```

## Ticket Statuses

| Status | Description |
|--------|-------------|
| Open | Newly created, not yet started |
| In Progress | Actively being worked on |
| Needs Review | Ready for admin/peer review |
| Needs Assistance | Blocked, needs help |
| Completed | Finished |

## Tech Stack

- **Frontend**: React 18, React Router, Tailwind CSS
- **Backend**: Convex (real-time serverless)
- **Auth**: Clerk (email/password + Google OAuth)
- **Extension**: Chrome Manifest V3
- **Build**: Vite, TypeScript
