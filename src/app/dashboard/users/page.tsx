"use client";

import { useActiveSessionsQuery, useRevokeSessionMutation } from "@/lib/queries/dashboard/dashboard";
import { Users, LogOut, ShieldAlert, CheckCircle2, Shield } from "lucide-react";
import { useRBAC, RoleEnum } from "@/lib/core/useRBAC";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useConfirm } from "@/components/dialog-box/ConfirmDialogProvider";

export default function UsersPage() {
  const { data: sessions, isLoading, refetch } = useActiveSessionsQuery();
  const revokeMutation = useRevokeSessionMutation();
  const { hasRole, isLoading: isRBACLoading } = useRBAC();
  const router = useRouter();
  const { confirm } = useConfirm();

  const isAdmin = hasRole([RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN]);

  useEffect(() => {
    if (!isRBACLoading && !isAdmin) {
      router.replace("/dashboard");
    }
  }, [isAdmin, isRBACLoading, router]);

  if (isRBACLoading || !isAdmin) {
    return null;
  }

  const handleRevoke = async (userId: string, name: string) => {
    const ok = await confirm({
      title: "Revoke Session?",
      description: `Are you sure you want to revoke the session for ${name}? They will be immediately logged out.`,
      confirmText: "Revoke",
      cancelText: "Cancel",
      danger: true,
      onConfirm: async () => {
        await revokeMutation.mutateAsync(userId);
      },
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-stone-800 flex items-center gap-2">
            <Users className="w-6 h-6 text-emerald-600" />
            System Users & Sessions
          </h1>
          <p className="text-stone-500 mt-1">Manage active user sessions and roles</p>
        </div>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-white border border-stone-200 rounded-lg text-sm font-medium text-stone-600 hover:bg-stone-50 transition shadow-sm"
        >
          Refresh Data
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">User</th>
                  <th className="px-6 py-4 font-semibold">Contact</th>
                  <th className="px-6 py-4 font-semibold">Roles</th>
                  <th className="px-6 py-4 font-semibold">Tenant</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {sessions?.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-stone-500">
                      No active sessions found.
                    </td>
                  </tr>
                ) : (
                  sessions?.map((session) => (
                    <tr key={session.id} className="hover:bg-stone-50/50 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                            {session.firstName?.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-stone-800">
                              {session.firstName} {session.lastName}
                            </p>
                            <p className="text-xs text-emerald-600 flex items-center gap-1 mt-0.5">
                              <CheckCircle2 className="w-3 h-3" /> Active Now
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-stone-600">
                        <p>{session.email}</p>
                        <p className="text-xs text-stone-400">{session.phone}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {session.roles?.map((r: any) => (
                            <span
                              key={r.role.id}
                              className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-medium border border-blue-100 flex items-center gap-1"
                            >
                              <Shield className="w-3 h-3" />
                              {r.role.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-stone-600">
                        {session.tenant?.name || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleRevoke(session.id, session.firstName)}
                          disabled={revokeMutation.isPending}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-sm font-medium transition"
                        >
                          <LogOut className="w-4 h-4" />
                          Revoke Session
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
