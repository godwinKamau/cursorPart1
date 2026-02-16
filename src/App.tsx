import { Routes, Route, Navigate } from "react-router-dom";
import {
  SignedIn,
  SignedOut,
  useUser,
} from "@clerk/clerk-react";
import { useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { useEffect } from "react";
import Layout from "./components/Layout";
import ProjectList from "./pages/ProjectList";
import Dashboard from "./pages/Dashboard";
import CreateTicket from "./pages/CreateTicket";
import ProjectSettings from "./pages/ProjectSettings";
import LoginPage from "./pages/LoginPage";
import ExtensionAuthCallback from "./pages/ExtensionAuthCallback";

function SyncUser({ children }: { children: React.ReactNode }) {
  const { user, isLoaded } = useUser();
  const storeUser = useMutation(api.users.store);

  useEffect(() => {
    if (!isLoaded || !user) return;
    storeUser({
      clerkId: user.id,
      name: user.fullName ?? user.firstName ?? "Unknown",
      email: user.primaryEmailAddress?.emailAddress ?? "",
      imageUrl: user.imageUrl,
    });
  }, [isLoaded, user, storeUser]);

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/auth/extension-callback/:extId" element={<ExtensionAuthCallback />} />
      <Route path="/auth/extension-callback" element={<ExtensionAuthCallback />} />
      <Route
        path="*"
        element={
          <>
            <SignedOut>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </SignedOut>
            <SignedIn>
              <SyncUser>
                <Routes>
            {/* Project list (no Layout nav — standalone) */}
            <Route
              path="/projects"
              element={
                <Layout>
                  <ProjectList />
                </Layout>
              }
            />

            {/* Project-scoped routes */}
            <Route
              path="/projects/:projectId"
              element={
                <Layout>
                  <Dashboard />
                </Layout>
              }
            />
            <Route
              path="/projects/:projectId/create"
              element={
                <Layout>
                  <CreateTicket />
                </Layout>
              }
            />
            <Route
              path="/projects/:projectId/settings"
              element={
                <Layout>
                  <ProjectSettings />
                </Layout>
              }
            />

            {/* Redirect root to projects list */}
            <Route path="/" element={<Navigate to="/projects" replace />} />
            <Route path="*" element={<Navigate to="/projects" replace />} />
                </Routes>
              </SyncUser>
            </SignedIn>
          </>
        }
      />
    </Routes>
  );
}
