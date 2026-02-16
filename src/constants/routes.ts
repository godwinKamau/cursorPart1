// Application routes
export const ROUTES = {
  LOGIN: '/login',
  PROJECTS: '/projects',
  PROJECT_DASHBOARD: (projectId: string) => `/projects/${projectId}`,
  CREATE_TICKET: (projectId: string) => `/projects/${projectId}/create`,
  PROJECT_SETTINGS: (projectId: string) => `/projects/${projectId}/settings`,
  /** Auth callback for Chrome extension - must be https/http for Clerk */
  EXTENSION_AUTH_CALLBACK: '/auth/extension-callback',
} as const;

// Base URL for the deployed app
export const APP_BASE_URL =
  (import.meta.env.VITE_APP_URL as string) || "http://localhost:5173";

// Full URL helpers
export const getFullUrl = (path: string) => `${APP_BASE_URL}${path}`;
