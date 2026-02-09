import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useUser } from "@clerk/clerk-react";
import { useParams, Navigate } from "react-router-dom";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

export default function ProjectSettings() {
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
  const members = useQuery(
    api.projects.getMembers,
    projectId ? { projectId: projectId as Id<"projects"> } : "skip"
  );

  const updateMemberRole = useMutation(api.projects.updateMemberRole);
  const removeMember = useMutation(api.projects.removeMember);
  const regenerateJoinCode = useMutation(api.projects.regenerateJoinCode);

  const [copied, setCopied] = useState(false);

  if (!projectId) return <Navigate to="/projects" replace />;

  if (project === undefined || membership === undefined || members === undefined) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (!project || !membership) {
    return <Navigate to="/projects" replace />;
  }

  const isAdmin = membership.role === "admin";

  if (!isAdmin) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-semibold text-gray-700">Access Denied</h2>
        <p className="text-gray-500 mt-2">
          Only project admins can manage settings.
        </p>
      </div>
    );
  }

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(project.joinCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleRegenerate = async () => {
    if (
      window.confirm(
        "Regenerate the join code? The old code will stop working."
      )
    ) {
      await regenerateJoinCode({
        projectId: projectId as Id<"projects">,
        clerkId,
      });
    }
  };

  const handleRoleChange = async (
    targetClerkId: string,
    newRole: "admin" | "member"
  ) => {
    await updateMemberRole({
      projectId: projectId as Id<"projects">,
      callerClerkId: clerkId,
      targetClerkId,
      newRole,
    });
  };

  const handleRemove = async (targetClerkId: string, name: string) => {
    if (window.confirm(`Remove ${name} from this project?`)) {
      await removeMember({
        projectId: projectId as Id<"projects">,
        callerClerkId: clerkId,
        targetClerkId,
      });
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Project Settings</h1>
        <p className="text-gray-500 mt-1">{project.name}</p>
      </div>

      {/* Join Code section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Join Code</h2>
        <p className="text-sm text-gray-500 mb-4">
          Share this code with others so they can join your project.
        </p>
        <div className="flex items-center gap-3">
          <code className="px-4 py-2 bg-gray-100 rounded-lg text-lg font-mono tracking-widest text-gray-900 select-all">
            {project.joinCode}
          </code>
          <button
            onClick={handleCopyCode}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
          <button
            onClick={handleRegenerate}
            className="px-3 py-2 border border-gray-300 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Regenerate
          </button>
        </div>
      </div>

      {/* Members section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Members ({members.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {members.map((m) => {
                const isSelf = m.clerkId === clerkId;
                return (
                  <tr
                    key={m._id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {m.imageUrl ? (
                          <img
                            src={m.imageUrl}
                            alt={m.name}
                            className="w-8 h-8 rounded-full"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-medium text-sm">
                            {m.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="text-sm font-medium text-gray-900">
                          {m.name}
                          {isSelf && (
                            <span className="ml-2 text-xs text-gray-400">
                              (you)
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {m.email}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          m.role === "admin"
                            ? "bg-purple-100 text-purple-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {m.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {!isSelf && (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() =>
                              handleRoleChange(
                                m.clerkId,
                                m.role === "admin" ? "member" : "admin"
                              )
                            }
                            className="text-sm font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
                          >
                            {m.role === "admin"
                              ? "Demote"
                              : "Promote"}
                          </button>
                          <button
                            onClick={() => handleRemove(m.clerkId, m.name)}
                            className="text-sm font-medium text-red-600 hover:text-red-800 transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
