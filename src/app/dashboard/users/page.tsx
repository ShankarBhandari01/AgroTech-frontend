"use client";

import React, { useState } from "react";
import { Users, Shield } from "lucide-react";
import { useConfirm } from "@/components/dialog-box/ConfirmDialogProvider";
import {
  useUsersQuery, useRolesQuery, useActiveSessionsQuery, useOnlineUsersQuery,
  useCreateUserMutation, useUpdateUserMutation, useUpdateUserStatusMutation,
  useDeleteUserMutation, useAdminRevokeSessionMutation,
  usePermissionsQuery, useCreatePermissionMutation, useAssignPermissionMutation, useRevokePermissionMutation, useCreateRoleMutation,
  useModulesQuery, useCreateModuleMutation
} from "@/lib/queries/dashboard/dashboard";
import { Permission } from "@/lib/constants/permissions";
import { PermissionGuard } from "@/components/auth/PermissionGuard";

import { UserDirectoryTab } from "./components/UserDirectoryTab";
import { RolesPermissionsTab } from "./components/RolesPermissionsTab";
import { UserModal } from "./components/UserModal";
import { UserProfileModal } from "./components/UserProfileModal";
import { AuditLogsTab } from "./components/AuditLogsTab";
import { SystemMetadataTab } from "./components/SystemMetadataTab";
import { CreateRoleModal, CreateModuleModal } from "./components/RoleModals";
import { Activity, Database } from "lucide-react";

export default function UsersPage() {
  const [activeTab, setActiveTab] = useState<'directory' | 'roles' | 'audit' | 'metadata'>('directory');
  
  // Directory State
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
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

  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchTerm(searchTerm), 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearchTerm, statusFilter]);

  const { confirm } = useConfirm();

  // Queries
  const { data: usersData, isLoading: isLoadingUsers } = useUsersQuery(statusFilter, page, limit, debouncedSearchTerm);
  const users = usersData?.data || [];
  const pagination = usersData?.pagination || { total: 0, totalPages: 1, page: 1, limit: 10 };
  
  const { data: roles = [], isLoading: isLoadingRoles } = useRolesQuery();
  const { data: permissions = [], isLoading: isLoadingPermissions } = usePermissionsQuery();
  const { data: modules = [], isLoading: isLoadingModules } = useModulesQuery();
  const { data: sessions = [] } = useActiveSessionsQuery();
  const { data: onlineUsers = [] } = useOnlineUsersQuery();

  // Mutations
  const createUserMutation = useCreateUserMutation();
  const updateUserMutation = useUpdateUserMutation();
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

  React.useEffect(() => {
    if (roles?.length > 0 && !selectedRoleId) {
      setSelectedRoleId(roles[0].id);
    }
  }, [roles, selectedRoleId]);

  const selectedRole = roles?.find((r: any) => r.id === selectedRoleId);

  // Form State
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    roles: [] as string[],
    profileData: {} as Record<string, any>,
  });

  const activeSessionsCount = sessions.length;
  const activeUsersCount = users.filter((u: any) => u.status === "active").length;
  const disabledUsersCount = users.filter((u: any) => u.status === "disabled").length;

  const hasActiveSession = (userId: string) => sessions.some((s) => s.id === userId);
  const isOnline = (userId: string) => onlineUsers.includes(userId);

  // User Handlers
  const handleOpenProfile = (user: any) => {
    setSelectedUser(user);
    setIsUserProfileModalOpen(true);
  };

  const handleOpenUserModal = (user?: any) => {
    if (user) {
      setEditingUser(user);
      const farmerObj = user.farmer || user.profile || {};
      const extObj = user.extensionWorker || user.profile || {};
      const officeObj = user.officeProfile || user.office_profile || user.officeUserProfile || user.office_user_profile || user.profile || {};

      const currentRegionId = extObj.regionId || extObj.region_id || (typeof extObj.region === 'object' ? extObj.region?.id : '') || farmerObj.regionId || farmerObj.region?.id || '';
      const currentRegionName = typeof extObj.region === 'object' ? (extObj.region?.name || '') : (extObj.region || extObj.regionName || extObj.assignedRegion || farmerObj.region?.name || '');
      const currentSpecialties = extObj.specialties ? extObj.specialties.map((s: any) => s.specialtyId || s.specialty?.id || s.id || (typeof s === 'string' ? s : '')) : [];

      const userRoles = (user.roles || []).map((r: any) => (typeof r === 'string' ? r : r.role?.name || r.name)).filter(Boolean);

      setFormData({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        phone: user.phone || "",
        address: user.address || "",
        password: "",
        roles: userRoles,
        profileData: {
          farmSize: farmerObj.farmSize || "",
          crops: farmerObj.crops || [],
          lga: farmerObj.lga || "",
          state: farmerObj.state || "",
          educationLevel: farmerObj.educationLevel || "",
          gender: farmerObj.gender || "",
          landTenure: farmerObj.landTenure || "",
          incomeBand: farmerObj.incomeBand || "",
          nin: farmerObj.nin || "",
          dateOfBirth: farmerObj.dateOfBirth ? new Date(farmerObj.dateOfBirth).toISOString().split('T')[0] : "",
          householdSize: farmerObj.householdSize || "",
          dependents: farmerObj.dependents || "",
          latitude: farmerObj.latitude || "",
          longitude: farmerObj.longitude || "",
          profilePicture: farmerObj.profilePicture || "",
          farmPhoto: farmerObj.farmPhoto || "",
          regionId: currentRegionId,
          region: currentRegionName,
          specialtyIds: currentSpecialties,
          specialization: extObj.specialization || "",
          department: officeObj.department || officeObj.dept || "",
          designation: officeObj.designation || officeObj.jobTitle || officeObj.job_title || "",
        },
      });
    } else {
      setEditingUser(null);
      setFormData({
        firstName: "", lastName: "", email: "", phone: "", address: "", password: "", roles: [], profileData: {},
      });
    }
    setIsUserModalOpen(true);
  };

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await updateUserMutation.mutateAsync({
          id: editingUser.id,
          data: {
            firstName: formData.firstName, lastName: formData.lastName, email: formData.email,
            phone: formData.phone, address: formData.address, roles: formData.roles,
            userProfile: Object.keys(formData.profileData).length > 0 ? formData.profileData : undefined,
          },
        });
      } else {
        await createUserMutation.mutateAsync({
          ...formData,
          userProfile: Object.keys(formData.profileData).length > 0 ? formData.profileData : undefined,
        });
      }
      setIsUserModalOpen(false);
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (await confirm({ title: "Delete User", description: "Are you sure you want to delete this user? This action cannot be undone.", confirmText: "Delete" })) {
      deleteUserMutation.mutate(id);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "disabled" : "active";
    if (await confirm({ title: `${newStatus === "active" ? "Activate" : "Disable"} User`, description: `Are you sure you want to ${newStatus === "active" ? "activate" : "disable"} this user?`, confirmText: "Yes" })) {
      updateStatusMutation.mutate({ id, status: newStatus });
    }
  };

  const handleRevokeSession = async (id: string) => {
    if (await confirm({ title: "Revoke Session", description: "Are you sure you want to revoke this user's active session? They will be logged out immediately.", confirmText: "Revoke" })) {
      revokeSessionMutation.mutate(id);
    }
  };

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
    console.log("handleTogglePermission called", { roleId, permissionId, hasPermission });
    try {
      if (hasPermission) {
        await revokePermission.mutateAsync({ roleId, permissionId });
      } else {
        await assignPermission.mutateAsync({ roleId, permissionId });
      }
      console.log("Mutation successful");
    } catch (e) {
      console.error("Mutation failed", e);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8">
        
        {/* Tabs */}
        <div className="border-b border-stone-200 mb-8">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('directory')}
              className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
                activeTab === 'directory' 
                  ? 'border-emerald-500 text-emerald-600' 
                  : 'border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700'
              }`}
            >
              <Users className="w-4 h-4" />
              User Directory
            </button>
            <PermissionGuard resource="roles" action="read">
              <button
                onClick={() => setActiveTab('roles')}
                className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
                  activeTab === 'roles' 
                    ? 'border-emerald-500 text-emerald-600' 
                    : 'border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700'
                }`}
              >
                <Shield className="w-4 h-4" />
                Roles & Permissions
              </button>
            </PermissionGuard>
            <button
              onClick={() => setActiveTab('audit')}
              className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
                activeTab === 'audit' 
                  ? 'border-emerald-500 text-emerald-600' 
                  : 'border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700'
              }`}
            >
              <Activity className="w-4 h-4" />
              Audit Logs
            </button>

            <button
              onClick={() => setActiveTab('metadata')}
              className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
                activeTab === 'metadata' 
                  ? 'border-emerald-500 text-emerald-600' 
                  : 'border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-700'
              }`}
            >
              <Database className="w-4 h-4" />
              Regions & Specialties
            </button>
          </nav>
        </div>

        {activeTab === 'directory' && (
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
            page={page}
            setPage={setPage}
            limit={limit}
            handleOpenUserModal={handleOpenUserModal}
            handleOpenProfile={handleOpenProfile}
            handleToggleStatus={handleToggleStatus}
            handleRevokeSession={handleRevokeSession}
            handleDeleteUser={handleDeleteUser}
            hasActiveSession={hasActiveSession}
            isOnline={isOnline}
          />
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

        {activeTab === 'audit' && (
          <AuditLogsTab />
        )}

        {activeTab === 'metadata' && (
          <SystemMetadataTab />
        )}

      </div>

      <UserModal 
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        editingUser={editingUser}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleUserSubmit}
        roles={roles}
        isPending={createUserMutation.isPending || updateUserMutation.isPending}
      />

      <UserProfileModal
        isOpen={isUserProfileModalOpen}
        onClose={() => { setIsUserProfileModalOpen(false); setSelectedUser(null); }}
        user={selectedUser}
        roles={roles}
        onUpdateUser={async (data: any) => {
          if (selectedUser) {
            await updateUserMutation.mutateAsync({ id: selectedUser.id, data });
            setSelectedUser((prev: any) => ({ ...prev, ...data }));
          }
        }}
        onEdit={() => handleOpenUserModal(selectedUser)}
        onToggleStatus={() => handleToggleStatus(selectedUser?.id, selectedUser?.status)}
        onRevokeSession={() => handleRevokeSession(selectedUser?.id)}
        onDelete={() => {
          setIsUserProfileModalOpen(false);
          handleDeleteUser(selectedUser?.id);
        }}
        hasActiveSession={selectedUser ? hasActiveSession(selectedUser.id) : false}
        isOnline={selectedUser ? isOnline(selectedUser.id) : false}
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
