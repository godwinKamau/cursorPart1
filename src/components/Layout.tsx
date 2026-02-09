import { Link, useLocation, useParams } from "react-router-dom";
import { UserButton, useUser } from "@clerk/clerk-react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useUser();
  const clerkId = user?.id ?? "";

  const project = useQuery(
    api.projects.getById,
    projectId ? { projectId: projectId as Id<"projects"> } : "skip"
  );
  const membership = useQuery(
    api.projects.getMyMembership,
    projectId
      ? { projectId: projectId as Id<"projects">, clerkId }
      : "skip"
  );

  // Build nav items based on whether we're inside a project
  const isInsideProject = !!projectId;
  const isAdmin = membership?.role === "admin";

  const navItems = isInsideProject
    ? [
        {
          path: `/projects/${projectId}`,
          label: "Dashboard",
          icon: "📋",
          exact: true,
        },
        ...(isAdmin
          ? [
              {
                path: `/projects/${projectId}/create`,
                label: "Create Ticket",
                icon: "➕",
                exact: false,
              },
              {
                path: `/projects/${projectId}/settings`,
                label: "Settings",
                icon: "⚙️",
                exact: false,
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top navigation */}
      <nav className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            {/* Left side - Logo and nav */}
            <div className="flex items-center space-x-8">
              <Link to="/projects" className="flex items-center space-x-2">
                <span className="text-2xl font-bold text-indigo-600">
                  TicketSys
                </span>
              </Link>

              {/* Project breadcrumb */}
              {isInsideProject && project && (
                <div className="hidden sm:flex items-center space-x-2 text-sm">
                  <Link
                    to="/projects"
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    Projects
                  </Link>
                  <span className="text-gray-300">/</span>
                  <span className="font-medium text-gray-700">
                    {project.name}
                  </span>
                </div>
              )}

              <div className="hidden sm:flex space-x-1">
                {navItems.map((item) => {
                  const isActive = item.exact
                    ? location.pathname === item.path
                    : location.pathname.startsWith(item.path);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-indigo-50 text-indigo-700"
                          : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                      }`}
                    >
                      <span className="mr-1">{item.icon}</span>
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Right side - User info */}
            <div className="flex items-center space-x-4">
              {isInsideProject && membership && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    membership.role === "admin"
                      ? "bg-purple-100 text-purple-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {membership.role}
                </span>
              )}
              <UserButton afterSignOutUrl="/login" />
            </div>
          </div>
        </div>

        {/* Mobile nav */}
        {navItems.length > 0 && (
          <div className="sm:hidden border-t border-gray-200">
            <div className="flex space-x-1 px-2 py-2">
              {navItems.map((item) => {
                const isActive = item.exact
                  ? location.pathname === item.path
                  : location.pathname.startsWith(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex-1 text-center px-2 py-2 rounded-md text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    }`}
                  >
                    <span className="block text-base mb-0.5">{item.icon}</span>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
