"use client";

import React, { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { Users, Shield, Sprout } from "lucide-react";
import { useConfirm } from "@/components/dialog-box/ConfirmDialogProvider";
import {
  useUsersQuery, useRolesQuery, useActiveSessionsQuery, useOnlineUsersQuery, useUserStatsQuery,
  useUpdateUserMutation, useUpdateUserStatusMutation, useResetUserPasswordMutation,
  useDeleteUserMutation, useAdminRevokeSessionMutation,
  usePermissionsQuery, useCreatePermissionMutation, useAssignPermissionMutation, useRevokePermissionMutation, useCreateRoleMutation,
  useModulesQuery, useCreateModuleMutation
} from "@/lib/queries/dashboard/dashboard";
import { Permission } from "@/lib/constants/permissions";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import { useRBAC } from "@/lib/core/useRBAC";
import { useSnackbar } from "notistack";

import { UserDirectoryTab } from "./components/UserDirectoryTab";
import { RolesPermissionsTab } from "./components/RolesPermissionsTab";
import { UserComposer } from "./components/UserComposer";
import { DraftsPanel } from "./components/DraftsPanel";
import { useRegistrationDraftsQuery } from "@/lib/queries/drafts/registration-drafts";
import { UserProfileModal } from "./components/UserProfileModal";
import { AuditLogsTab } from "./components/AuditLogsTab";
import { OnlineUsersTab } from "./components/OnlineUsersTab";
import { SystemMetadataTab } from "./components/SystemMetadataTab";
import { CreateRoleModal, CreateModuleModal } from "./components/RoleModals";
import { getDashboardApiService } from "@/lib/services";
import { Activity, Database, Radio } from "lucide-react";

const VALID_TABS = ['directory', 'roles', 'online', 'audit', 'metadata'] as const;
type TabKey = typeof VALID_TABS[number];

export default function UsersPage() {
  const searchParams = useSearchParams();
  // Deep-link support: /dashboard/users?tab=farmers (used by the farmers-route redirect).
  const initialTab = (VALID_TABS as readonly string[]).includes(searchParams.get('tab') || '')
    ? (searchParams.get('tab') as TabKey)
    : 'directory';
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const { hasPermission, hasRole } = useRBAC();
  const queryClient = useQueryClient();

  // Directory State
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  // Farmer risk-triage controls (absorb the old "Farmers & Risk" tab): rank by vulnerability + a
  // high-risk-only quick filter (minRisk >= 70). Only meaningful when the type filter is FARMER.
  const [sortByRisk, setSortByRisk] = useState(false);
  const [highRiskOnly, setHighRiskOnly] = useState(false);
  const [pendingOnly, setPendingOnly] = useState(false); // farmer review queue (verificationStatus=PENDING)
  // Page is stored together with the filter combination it belongs to, so changing a filter
  // implicitly resets to page 1 (see `page` below). The previous effect-based reset rendered — and
  // fetched — one pass at the stale page number before correcting itself.
  const [pageState, setPageState] = useState<{ key: string; page: number }>({ key: '', page: 1 });
  const [limit, setLimit] = useState(10);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [isDraftsPanelOpen, setIsDraftsPanelOpen] = useState(false);
  /** Set when resuming; cleared on close so the next "Add User" starts blank rather than reopening it. */
  const [resumeDraft, setResumeDraft] = useState<any>(null);
  const { data: drafts = [] } = useRegistrationDraftsQuery();
  const [isUserProfileModalOpen, setIsUserProfileModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);

  // Roles State
  const [isCreatePermissionModalOpen, setIsCreatePermissionModalOpen] = useState(false);
  const [newPermissionName, setNewPermissionName] = useState<string>(Permission.USER_WILD_CARD);
  const [newPermissionDesc, setNewPermissionDesc] = useState('');

  const [isCreateRoleModalOpen, setIsCreateRoleModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  const [isCreateModuleModalOpen, setIsCreateModuleModalOpen] = useState(false);
  const [newModuleName, setNewModuleName] = useState('');
  const [newModuleDesc, setNewModuleDesc] = useState('');

  // null = "nothing picked yet", which resolves to the first role during render (see below).
  const [selectedRoleIdState, setSelectedRoleId] = useState<string | null>(null);

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchTerm(searchTerm), 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const { confirm } = useConfirm();
  const { enqueueSnackbar } = useSnackbar();

  // Only fire an admin query if the user can actually access it. Otherwise a farmers-only user (e.g.
  // an extension worker) landing on this hub would hammer every admin endpoint, get a wall of 403s,
  // and — before the interceptor fix — get logged straight out. Gating keeps their session clean and
  // silent; they just see the Farmers & Risk tab they have rights to.
  const canReadUsers = hasPermission('users', 'read');
  // Presence is gated by ROLE on the backend — AdminSessionApi carries
  // @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')"), not an Authz permission constant like the
  // rest of the API. Mirroring that exactly is the only way the tab and the endpoint agree:
  // users:read is held by OFFICE_USER and OWNER too, so gating on it would still 403 for them.
  const canSeePresence = hasRole(['ADMIN', 'SUPER_ADMIN']);
  const canReadRoles = hasPermission('roles', 'read');
  const canReadSettings = hasPermission('settings', 'read');
  // The unified directory now serves farmers:read callers too (backend scopes them to FARMER + their
  // own farmers). `directoryPrivileged` = can see every user type; non-privileged is locked to farmers.
  const canReadDirectory = canReadUsers || hasPermission('farmers', 'read');
  const directoryPrivileged = canReadUsers || hasPermission('users', 'manage');

  // A farmers:read-only viewer (e.g. an extension worker) is farmer-scoped server-side, so the UI
  // type filter is pinned to FARMER to match — derived during render rather than pushed into state
  // from an effect, which rendered one throwaway pass with the wrong filter (and fired a query for
  // it) before correcting itself.
  const effectiveRoleFilter =
    canReadDirectory && !directoryPrivileged ? 'FARMER' : roleFilter;

  const filterKey = [
    debouncedSearchTerm, statusFilter, effectiveRoleFilter, sortByRisk, highRiskOnly, pendingOnly,
  ].join('|');
  const page = pageState.key === filterKey ? pageState.page : 1;
  const setPage = useCallback(
    (next: number) => setPageState({ key: filterKey, page: next }),
    [filterKey],
  );

  // Queries
  const { data: usersData, isLoading: isLoadingUsers } = useUsersQuery(
    statusFilter, effectiveRoleFilter, page, limit, debouncedSearchTerm,
    sortByRisk ? 'risk' : undefined,
    highRiskOnly ? 70 : undefined,
    pendingOnly ? 'PENDING' : undefined,
    { enabled: canReadDirectory },
  );
  const users = usersData?.data || [];
  const pagination = usersData?.pagination || { total: 0, totalPages: 1, page: 1, limit: 10 };

  // Roles are needed by the directory rows and the user composer, so they load on any tab. The
  // permission/module catalogues are only ever rendered by the Roles tab, and the session list only
  // by the directory's presence column — loading all of them up front meant every visitor to this
  // hub paid for five tabs' worth of data (one of them on a 15s poll) to look at one.
  const { data: roles = [], isLoading: isLoadingRoles } = useRolesQuery({ enabled: canReadRoles });
  const { data: permissions = [], isLoading: isLoadingPermissions } = usePermissionsQuery({
    enabled: canReadRoles && activeTab === 'roles',
  });
  const { data: modules = [], isLoading: isLoadingModules } = useModulesQuery({
    enabled: canReadRoles && activeTab === 'roles',
  });
  const { data: sessions = [] } = useActiveSessionsQuery({
    enabled: canReadUsers && activeTab === 'directory',
  });
  // Tenant-wide stat-card counts — only for privileged viewers (endpoint is users:read gated); it
  // refreshes on the same cadence as the list so cards and rows stay in sync.
  const { data: userStats } = useUserStatsQuery({ enabled: directoryPrivileged });
  // Extension workers (non-privileged) don't get the tenant-wide /users/stats endpoint, but still need
  // a Pending Review count for THEIR OWN farmers. A limit=1 list read (server-scoped to their farmers)
  // gives the accurate total without loading the rows.
  const { data: workerPendingData } = useUsersQuery(
    'all', undefined, 1, 1, '', undefined, undefined, 'PENDING',
    { enabled: canReadDirectory && !directoryPrivileged },
  );
  const workerPendingCount = workerPendingData?.pagination?.total ?? 0;
  // Filter-independent total of the worker's own farmers (the main list's total shifts with filters).
  const { data: workerTotalData } = useUsersQuery(
    'all', undefined, 1, 1, '', undefined, undefined, undefined,
    { enabled: canReadDirectory && !directoryPrivileged },
  );
  const workerTotalCount = workerTotalData?.pagination?.total ?? 0;
  // Paused while the Online tab is open: that tab polls /online/users, which carries the same
  // presence information plus identity, so running both means two requests every 15s for
  // overlapping data — and each /online/users call costs a Redis scan and two batched queries
  // server-side. The directory dot this feeds isn't rendered on that tab anyway.
  const { data: onlineUsers = [] } = useOnlineUsersQuery({
    enabled: canReadUsers && activeTab !== 'online',
  });

  // Mutations (create/update-via-composer own their own; this updateUser is for inline profile edits)
  const updateUserMutation = useUpdateUserMutation();
  const resetPasswordMutation = useResetUserPasswordMutation();
  const updateStatusMutation = useUpdateUserStatusMutation();
  const deleteUserMutation = useDeleteUserMutation();
  const revokeSessionMutation = useAdminRevokeSessionMutation();
  
  const createPermission = useCreatePermissionMutation();
  const createRole = useCreateRoleMutation({
    onSuccess: () => {
      setIsCreateRoleModalOpen(false);
      setNewRoleName('');
      setNewRoleDesc('');
    },
    onError: (error: any) => {
      console.error(error.message || 'Failed to create role');
    }
  });
  const createModule = useCreateModuleMutation({
    onSuccess: () => {
      setIsCreateModuleModalOpen(false);
      setNewModuleName('');
      setNewModuleDesc('');
    },
    onError: (error: any) => {
      console.error(error.message || 'Failed to create module');
    }
  });
  const assignPermission = useAssignPermissionMutation();
  const revokePermission = useRevokePermissionMutation();

  // Default to the first role once they load, derived rather than written back into state from an
  // effect — the effect version rendered the panel empty for a frame before selecting anything.
  const selectedRoleId = selectedRoleIdState ?? roles?.[0]?.id ?? null;
  const selectedRole = roles?.find((r: any) => r.id === selectedRoleId);

  const activeSessionsCount = sessions.length;
  const activeUsersCount = users.filter((u: any) => u.status === "active").length;
  const disabledUsersCount = users.filter((u: any) => u.status === "disabled").length;

  const hasActiveSession = useCallback(
    (userId: string) => sessions.some((s: any) => (s.userId ?? s.id) === userId),
    [sessions]
  );
  const isOnline = useCallback((userId: string) => onlineUsers.includes(userId), [onlineUsers]);

  // Full user detail (residential + every role profile + farms), served through the query cache so a
  // hover prefetch makes the profile/edit panel open instantly. staleTime keeps a just-warmed entry fresh.
  const fetchUserDetailCached = useCallback(
    (id: string) =>
      queryClient.ensureQueryData({
        queryKey: ["user-detail", id],
        queryFn: () => getDashboardApiService().getUserDetail(id),
        staleTime: 60 * 1000,
      }),
    [queryClient]
  );

  // Warm the cache on row hover so the panel opens with zero fetch gap. Fire-and-forget; errors surface
  // when the panel actually opens.
  const prefetchUserDetail = useCallback(
    (id?: string) => {
      if (!id) return;
      queryClient.prefetchQuery({
        queryKey: ["user-detail", id],
        queryFn: () => getDashboardApiService().getUserDetail(id),
        staleTime: 60 * 1000,
      });
    },
    [queryClient]
  );

  // User Handlers
  const handleOpenProfile = useCallback(async (user: any) => {
    // Open immediately with the list row, then enrich with the full detail (residential + every role
    // profile + farms) so the panel can show everything, not just the thin list fields.
    setSelectedUser(user);
    setIsUserProfileModalOpen(true);
    if (user?.id) {
      try {
        const detail = await fetchUserDetailCached(user.id);
        if (detail) setSelectedUser((prev: any) => ({ ...prev, ...detail }));
      } catch (err) {
        console.error("Failed to load full user detail for profile", err);
      }
    }
  }, [fetchUserDetailCached]);

  const handleOpenUserModal = useCallback(async (user?: any) => {
    if (user?.id) {
      // Fetch the FULL edit-ready detail (identity + every role profile + farms) so the wizard
      // round-trips instead of starting blank. Fall back to the list row if the detail call fails.
      try {
        const detail = await fetchUserDetailCached(user.id);
        setEditingUser(detail || user);
      } catch (err) {
        console.error("Failed to load user detail; opening with list data", err);
        setEditingUser(user);
      }
    } else {
      setEditingUser(null);
    }
    setIsUserModalOpen(true);
  }, [fetchUserDetailCached]);

  const handleDeleteUser = useCallback(async (id: string) => {
    if (await confirm({ title: "Delete User", description: "Are you sure you want to delete this user? This action cannot be undone.", confirmText: "Delete" })) {
      deleteUserMutation.mutate(id);
    }
  }, [confirm, deleteUserMutation]);

  const handleToggleStatus = useCallback(async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "disabled" : "active";
    if (await confirm({ title: `${newStatus === "active" ? "Activate" : "Disable"} User`, description: `Are you sure you want to ${newStatus === "active" ? "activate" : "disable"} this user?`, confirmText: "Yes" })) {
      updateStatusMutation.mutate({ id, status: newStatus });
    }
  }, [confirm, updateStatusMutation]);

  const handleRevokeSession = useCallback(async (id: string) => {
    if (await confirm({ title: "Revoke Session", description: "Are you sure you want to revoke this user's active session? They will be logged out immediately.", confirmText: "Revoke" })) {
      revokeSessionMutation.mutate(id);
    }
  }, [confirm, revokeSessionMutation]);

  // Roles & Permissions Handlers
  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName) return;
    await createRole.mutateAsync({ name: newRoleName, description: newRoleDesc });
  };

  const handleCreateModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModuleName) return;
    createModule.mutate({ name: newModuleName.toLowerCase().replace(/[^a-z0-9]/g, ''), description: newModuleDesc });
  };

  const handleTogglePermission = async (roleId: string, permissionId: string, hasPermission: boolean) => {
    try {
      if (hasPermission) {
        await revokePermission.mutateAsync({ roleId, permissionId });
      } else {
        await assignPermission.mutateAsync({ roleId, permissionId });
      }
    } catch (e: any) {
      // Surface the actual backend message (e.g. a 409 conflict), not a silent console log.
      enqueueSnackbar(e?.message || "Failed to update permission", { variant: "error" });
    }
  };

  // Farmers & Risk was consolidated into the Directory (type filter = Farmers + risk triage), so it's
  // no longer a tab. Directory is visible to anyone who can read users OR farmers.
  const TABS: { key: TabKey; label: string; icon: any; visible: boolean }[] = [
    { key: 'directory', label: 'Directory', icon: Users, visible: canReadDirectory },
    { key: 'roles', label: 'Roles & Permissions', icon: Shield, visible: canReadRoles },
    // canReadUsers, NOT canReadDirectory: /admin-dashboard/online/users is gated on the
    // ADMIN/SUPER_ADMIN roles (AdminSessionApi), so a farmers:read holder such as an extension
    // worker would see the tab, fire the query and get a 403. Presence across the tenant is
    // admin information — the gate here has to match the one on the endpoint.
    { key: 'online', label: 'Online Now', icon: Radio, visible: canSeePresence },
    { key: 'audit', label: 'Audit Logs', icon: Activity, visible: hasPermission('audit', 'read') },
    { key: 'metadata', label: 'Regions & Specialties', icon: Database, visible: canReadSettings },
  ];

  return (
    <div className="min-h-screen bg-app pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8">

        {/* Tabs */}
        <div className="border-b border-line mb-8">
          <nav className="-mb-px flex gap-6 sm:gap-8 overflow-x-auto">
            {TABS.filter((t) => t.visible).map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
                    active
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted hover:border-line-strong hover:text-content'
                  }`}
                >
                  <Icon className={`w-4 h-4 transition-colors ${active ? 'text-primary' : 'text-faint group-hover:text-content'}`} />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>

        {activeTab === 'directory' && (
          canReadDirectory ? (
          <UserDirectoryTab
            users={users}
            isLoadingUsers={isLoadingUsers}
            pagination={pagination}
            activeSessionsCount={activeSessionsCount}
            activeUsersCount={activeUsersCount}
            disabledUsersCount={disabledUsersCount}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            roleFilter={effectiveRoleFilter}
            setRoleFilter={setRoleFilter}
            sortByRisk={sortByRisk}
            setSortByRisk={setSortByRisk}
            highRiskOnly={highRiskOnly}
            setHighRiskOnly={setHighRiskOnly}
            pendingOnly={pendingOnly}
            setPendingOnly={setPendingOnly}
            page={page}
            setPage={setPage}
            limit={limit}
            handleOpenUserModal={handleOpenUserModal}
            draftCount={drafts.length}
            onOpenDrafts={() => setIsDraftsPanelOpen(true)}
            handleOpenProfile={handleOpenProfile}
            handleToggleStatus={handleToggleStatus}
            handleRevokeSession={handleRevokeSession}
            handleDeleteUser={handleDeleteUser}
            hasActiveSession={hasActiveSession}
            isOnline={isOnline}
            prefetchUserDetail={prefetchUserDetail}
            directoryPrivileged={directoryPrivileged}
            stats={userStats}
            workerPendingCount={workerPendingCount}
            workerTotalCount={workerTotalCount}
          />
          ) : (
            <div className="bg-surface rounded-2xl border border-line shadow-sm p-10 text-center">
              <p className="text-sm font-medium text-muted">You don’t have access to the directory.</p>
            </div>
          )
        )}

        {activeTab === 'roles' && (
          <RolesPermissionsTab 
            roles={roles}
            isLoadingRoles={isLoadingRoles}
            isLoadingPermissions={isLoadingPermissions}
            selectedRole={selectedRole}
            selectedRoleId={selectedRoleId}
            setSelectedRoleId={setSelectedRoleId}
            permissions={permissions}
            modules={modules}
            assignPermission={assignPermission}
            revokePermission={revokePermission}
            handleTogglePermission={handleTogglePermission}
            setNewRoleName={setNewRoleName}
            setNewRoleDesc={setNewRoleDesc}
            setIsCreateRoleModalOpen={setIsCreateRoleModalOpen}
            setNewModuleName={setNewModuleName}
            setNewModuleDesc={setNewModuleDesc}
            setIsCreateModuleModalOpen={setIsCreateModuleModalOpen}
          />
        )}

        {/* canReadUsers repeated here, not just on the tab button: ?tab=online is a supported
            deep link, so without it an unprivileged user could land straight on the panel. */}
        {activeTab === 'online' && canSeePresence && (
          <OnlineUsersTab />
        )}

        {activeTab === 'audit' && (
          <AuditLogsTab />
        )}

        {activeTab === 'metadata' && (
          <SystemMetadataTab />
        )}

      </div>

      <UserProfileModal
        isOpen={isUserProfileModalOpen}
        onClose={() => { setIsUserProfileModalOpen(false); setSelectedUser(null); }}
        user={selectedUser}
        roles={roles}
        privileged={directoryPrivileged}
        onUpdateUser={async (data: any) => {
          if (selectedUser) {
            await updateUserMutation.mutateAsync({ id: selectedUser.id, data });
            setSelectedUser((prev: any) => ({ ...prev, ...data }));
          }
        }}
        // Deliberately NOT merged into selectedUser afterwards: the password is not part of the
        // user object the panel renders, and holding it in state serves no purpose.
        onResetPassword={async (newPassword: string) => {
          if (selectedUser) {
            await resetPasswordMutation.mutateAsync({ id: selectedUser.id, newPassword });
          }
        }}
        // Open the editor synchronously with the profile's already-loaded detail (no re-fetch gap),
        // then close the profile behind the full-screen composer so the hand-off is seamless.
        onEdit={() => { setEditingUser(selectedUser); setIsUserModalOpen(true); setIsUserProfileModalOpen(false); }}
        onToggleStatus={() => handleToggleStatus(selectedUser?.id, selectedUser?.status)}
        onRevokeSession={() => handleRevokeSession(selectedUser?.id)}
        onDelete={() => {
          setIsUserProfileModalOpen(false);
          handleDeleteUser(selectedUser?.id);
        }}
        hasActiveSession={selectedUser ? hasActiveSession(selectedUser.id) : false}
        isOnline={selectedUser ? isOnline(selectedUser.id) : false}
      />

      {/* Rendered AFTER the profile panel so the full-screen composer stacks on top during the
          profile → edit hand-off. Owns its own state + create/update mutations. */}
      <UserComposer
        open={isUserModalOpen}
        onClose={() => { setIsUserModalOpen(false); setResumeDraft(null); }}
        editingUser={editingUser}
        resumeDraft={resumeDraft}
      />

      <DraftsPanel
        open={isDraftsPanelOpen}
        onClose={() => setIsDraftsPanelOpen(false)}
        onResume={(draft) => {
          // A resumed draft is always a CREATE — clear any user being edited, or the composer would
          // hydrate from them instead.
          setEditingUser(null);
          setResumeDraft(draft);
          setIsUserModalOpen(true);
        }}
      />

      <CreateRoleModal 
        isOpen={isCreateRoleModalOpen}
        onClose={() => setIsCreateRoleModalOpen(false)}
        newRoleName={newRoleName}
        setNewRoleName={setNewRoleName}
        newRoleDesc={newRoleDesc}
        setNewRoleDesc={setNewRoleDesc}
        onSubmit={handleCreateRole}
        isPending={createRole.isPending}
      />

      <CreateModuleModal 
        isOpen={isCreateModuleModalOpen}
        onClose={() => setIsCreateModuleModalOpen(false)}
        newModuleName={newModuleName}
        setNewModuleName={setNewModuleName}
        newModuleDesc={newModuleDesc}
        setNewModuleDesc={setNewModuleDesc}
        onSubmit={handleCreateModule}
        isPending={createModule.isPending}
      />
    </div>
  );
}
