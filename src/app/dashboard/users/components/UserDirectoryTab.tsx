import React from 'react';
import { Users, UserCheck, UserX, Activity, Search, Plus, Edit2, Trash2, ShieldOff, PowerOff, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { StatCard } from '@/components/ui/StatCard'; // Need to make sure this exists or just build it here since we deleted it in the parent? Wait, we can define it inline here or import it if we make it a shared component. Let's just define it inline for now or import if it's there. Actually, I will define it in this file since it's just used here.

function TabStatCard({ title, value, icon: Icon, color, bg }: any) {
  return (
    <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-5 flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-stone-500 mb-1">{title}</p>
        <p className="text-3xl font-bold text-gray-900">{value}</p>
      </div>
      <div className={`p-3 rounded-xl ${bg}`}>
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
    </div>
  );
}

export function UserDirectoryTab({
  users, isLoadingUsers, pagination, activeSessionsCount, activeUsersCount, disabledUsersCount,
  searchTerm, setSearchTerm, statusFilter, setStatusFilter, page, setPage, limit,
  handleOpenUserModal, handleOpenProfile, handleToggleStatus, handleRevokeSession, handleDeleteUser,
  hasActiveSession, isOnline
}: any) {
  return (
    <div className="animate-in fade-in duration-300">
      {/* Header Actions */}
      <div className="flex justify-end mb-6">
        <button
          onClick={() => handleOpenUserModal()}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add User
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <TabStatCard title="Total Users" value={pagination.total} icon={Users} color="text-blue-600" bg="bg-blue-50" />
        <TabStatCard title="Active Users" value={activeUsersCount} icon={UserCheck} color="text-emerald-600" bg="bg-emerald-50" />
        <TabStatCard title="Disabled Users" value={disabledUsersCount} icon={UserX} color="text-red-600" bg="bg-red-50" />
        <TabStatCard title="Active Sessions" value={activeSessionsCount} icon={Activity} color="text-indigo-600" bg="bg-indigo-50" />
      </div>

      {/* Main Content */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
        {/* Filters */}
        <div className="p-5 border-b border-stone-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-stone-50/50">
          <div className="relative w-full sm:max-w-md">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-5 w-5 text-stone-400" />
            </div>
            <input
              type="text"
              className="block w-full rounded-lg border border-stone-200 py-2 pl-10 text-stone-900 placeholder-stone-400 focus:ring-2 focus:ring-emerald-600 focus:outline-none sm:text-sm"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="block w-full sm:w-auto rounded-lg border border-stone-200 py-2 pl-3 pr-10 text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none sm:text-sm"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200">
            <thead className="bg-stone-50">
              <tr>
                <th className="py-3.5 pl-6 pr-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">User</th>
                <th className="px-3 py-3.5 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Contact</th>
                <th className="px-3 py-3.5 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Roles</th>
                <th className="px-3 py-3.5 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Status</th>
                <th className="relative py-3.5 pl-3 pr-6"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 bg-white">
              {isLoadingUsers ? (
                <tr><td colSpan={5} className="py-12 text-center text-stone-500"><Loader2 className="h-6 w-6 animate-spin mx-auto text-emerald-600" /></td></tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <Users className="mx-auto h-10 w-10 text-stone-300 mb-3" />
                    <h3 className="text-sm font-medium text-stone-900">No users found</h3>
                    <p className="mt-1 text-sm text-stone-500">Try adjusting your search or filter.</p>
                  </td>
                </tr>
              ) : (
                users.map((user: any) => (
                  <tr key={user.id} className="hover:bg-stone-50 transition-colors group cursor-pointer" onClick={() => handleOpenProfile(user)}>
                    <td className="whitespace-nowrap py-4 pl-6 pr-3">
                      <div className="flex items-center">
                        <div className="relative h-10 w-10 flex-shrink-0">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-semibold border border-emerald-200">
                            {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                          </div>
                          {(hasActiveSession(user.id) || isOnline(user.id)) && (
                            <span className={`absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ring-2 ring-white ${isOnline(user.id) ? 'bg-emerald-500' : 'bg-stone-400'}`} />
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="font-medium text-stone-900">{user.firstName} {user.lastName}</div>
                          <div className="text-stone-500 text-xs mt-0.5">Joined {new Date(user.createdAt).toLocaleDateString()}</div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4">
                      <div className="text-stone-900 text-sm">{user.email}</div>
                      <div className="text-stone-500 text-xs mt-0.5">{user.phone}</div>
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {user.roles.map((r: any) => (
                          <span key={r.roleId} className="inline-flex items-center rounded-md bg-stone-100 px-2 py-1 text-xs font-medium text-stone-600 border border-stone-200">
                            {r.role.name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border ${user.status === "active" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200"}`}>
                        {user.status === "active" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                        {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                      </span>
                    </td>
                    <td className="relative whitespace-nowrap py-4 pl-3 pr-6 text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={(e) => { e.stopPropagation(); handleToggleStatus(user.id, user.status); }} className={`p-1 ${user.status === "active" ? "text-stone-400 hover:text-red-600" : "text-stone-400 hover:text-emerald-600"}`}><ShieldOff className="h-4 w-4" /></button>
                        {hasActiveSession(user.id) && <button onClick={(e) => { e.stopPropagation(); handleRevokeSession(user.id); }} className="text-stone-400 hover:text-orange-600 p-1"><PowerOff className="h-4 w-4" /></button>}
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteUser(user.id); }} className="text-stone-400 hover:text-red-600 p-1"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-stone-200 bg-stone-50 px-6 py-3">
          <div className="flex flex-1 items-center justify-between">
            <p className="text-sm text-stone-700">
              Showing <span className="font-medium">{users.length > 0 ? (page - 1) * limit + 1 : 0}</span> to <span className="font-medium">{Math.min(page * limit, pagination.total)}</span> of <span className="font-medium">{pagination.total}</span> results
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage((p: number) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 disabled:opacity-50">Previous</button>
              <button onClick={() => setPage((p: number) => Math.min(pagination.totalPages, p + 1))} disabled={page >= pagination.totalPages} className="px-3 py-1.5 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 disabled:opacity-50">Next</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
