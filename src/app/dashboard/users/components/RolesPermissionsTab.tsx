import React from 'react';
import { Shield, Plus, Key, Loader2 } from 'lucide-react';
import { Toggle } from '@/components/ui/Toggle';
import { RESOURCES, ACTIONS } from '@/lib/constants/permissions';

export function RolesPermissionsTab({
  roles, isLoadingRoles, isLoadingPermissions, selectedRole, selectedRoleId, setSelectedRoleId,
  permissions, modules, assignPermission, revokePermission, handleTogglePermission,
  setNewRoleName, setNewRoleDesc, setIsCreateRoleModalOpen,
  setNewModuleName, setNewModuleDesc, setIsCreateModuleModalOpen
}: any) {
  return (
    <div className="animate-in fade-in duration-300">
      {/* Header Actions */}
      <div className="flex justify-between items-end mb-8">
        <div className="max-w-2xl">
          <h2 className="text-xl font-bold text-stone-900 tracking-tight">Access Management</h2>
          <p className="text-sm text-stone-500 mt-1">
            Define roles and dynamically configure feature permissions across the platform. System defaults (like SUPER_ADMIN) are read-only.
          </p>
        </div>
      </div>

      {isLoadingRoles || isLoadingPermissions ? (
        <div className="py-20 text-center flex flex-col items-center justify-center text-stone-400">
          <Loader2 className="h-8 w-8 animate-spin mb-4 text-emerald-500" />
          <p>Loading security profiles...</p>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start min-h-[600px]">
          
          {/* Left Sidebar: Roles List */}
          <div className="w-full lg:w-72 flex-shrink-0 flex flex-row lg:flex-col gap-3 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
            <h3 className="hidden lg:block text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2 px-2">Configured Roles</h3>
            {roles?.map((role: any) => (
              <button
                key={role.id}
                onClick={() => setSelectedRoleId(role.id)}
                className={`w-64 lg:w-full flex-shrink-0 text-left px-4 py-3 rounded-xl transition-all duration-200 group ${
                  selectedRoleId === role.id 
                    ? 'bg-white shadow-[0_2px_10px_-3px_rgba(6,182,212,0.15)] border border-emerald-200 ring-1 ring-emerald-500/20' 
                    : 'bg-stone-50/50 hover:bg-white hover:shadow-sm border border-transparent hover:border-stone-200'
                }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <h4 className={`font-semibold text-sm ${selectedRoleId === role.id ? 'text-emerald-800' : 'text-stone-700 group-hover:text-stone-900'}`}>
                    {role.name.replace('_', ' ')}
                  </h4>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${selectedRoleId === role.id ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-600'}`}>
                    {(role.rolePermissions || []).length}
                  </span>
                </div>
                <p className={`text-xs truncate ${selectedRoleId === role.id ? 'text-emerald-600/80' : 'text-stone-500'}`}>
                  {role.description || 'No description provided.'}
                </p>
              </button>
            ))}
            
            <div className="w-64 lg:w-full flex-shrink-0 lg:pt-4 lg:mt-2 lg:border-t border-stone-200 border-dashed flex items-center">
              <button
                onClick={() => {
                  setNewRoleName('');
                  setNewRoleDesc('');
                  setIsCreateRoleModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-stone-200 rounded-xl text-sm font-medium text-stone-500 hover:text-emerald-600 hover:border-emerald-200 hover:bg-emerald-50 transition-colors h-full lg:h-auto min-h-[72px] lg:min-h-0"
              >
                <Plus className="w-4 h-4" />
                Create New Role
              </button>
            </div>
          </div>

          {/* Right Content: Permission Matrix */}
          <div className="flex-1 min-w-0 w-full bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col">
            {selectedRole ? (
              <>
                <div className="px-8 py-6 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-stone-50/30">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="text-xl font-bold text-stone-900">{selectedRole.name.replace('_', ' ')}</h2>
                      {selectedRole.name === 'SUPER_ADMIN' && (
                        <span className="bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Shield className="w-3 h-3" /> System Managed
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-stone-500 mt-1">{selectedRole.description || 'Manage granular access levels for this role.'}</p>
                  </div>
                  <button
                    onClick={() => {
                      setNewModuleName('');
                      setNewModuleDesc('');
                      setIsCreateModuleModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-stone-800 transition-colors shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    New Module
                  </button>
                </div>
                
                <div className="flex-1 overflow-x-auto p-0">
                  <table className="w-full text-left text-sm whitespace-nowrap min-w-[600px]">
                    <thead className="bg-stone-50/80 text-stone-500 uppercase tracking-wider text-xs sticky top-0 z-10 backdrop-blur-sm">
                      <tr>
                        <th className="px-8 py-4 font-semibold border-b border-stone-200">System Module</th>
                        {ACTIONS.map(action => (
                          <th key={action} className="px-4 py-4 font-semibold text-center border-b border-stone-200">{action}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {Array.from(new Set([...RESOURCES, ...(modules?.map((m: any) => m.name.toLowerCase()) || [])])).map((resource: any, idx) => (
                        <tr key={resource} className={`hover:bg-emerald-50/30 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/10'}`}>
                          <td className="px-8 py-4 font-medium text-stone-900 capitalize flex items-center gap-3">
                            <div className="h-8 w-8 rounded-lg bg-stone-100 flex items-center justify-center text-stone-500 border border-stone-200 shadow-sm">
                              <Key className="w-4 h-4" />
                            </div>
                            {resource}
                          </td>
                          {ACTIONS.map(action => {
                            const permStringPlural = `${resource}:${action}`.toLowerCase();
                            const permStringSingular = resource.endsWith('s') ? `${resource.slice(0, -1)}:${action}`.toLowerCase() : `${resource}:${action}`.toLowerCase();
                            
                            // Find all permission objects in database matching this resource & action (singular or plural)
                            const matchingPerms = permissions?.filter((p: any) => {
                              const pName = p.name?.toLowerCase();
                              return pName === permStringPlural || pName === permStringSingular;
                            }) || [];

                            const primaryPermObj = matchingPerms[0];

                            // Check if ANY assigned rolePermission matches by ID or permission name
                            const assignedRp = (selectedRole.rolePermissions || []).find((rp: any) => {
                              if (matchingPerms.some((p: any) => p.id === rp.permissionId)) return true;
                              const pName = (rp.permission?.name)?.toLowerCase();
                              return pName === permStringPlural || pName === permStringSingular;
                            });

                            const hasPermission = !!assignedRp;
                            const isModifying = assignPermission?.isPending || revokePermission?.isPending;
                            
                            return (
                              <td key={action} className="px-4 py-4 text-center">
                                {matchingPerms.length > 0 ? (
                                  <div className="flex justify-center">
                                    <Toggle
                                      checked={hasPermission}
                                      disabled={isModifying || selectedRole.name === 'SUPER_ADMIN'}
                                      onChange={() => {
                                        // Use the assigned permission ID if present, otherwise primary ID
                                        const targetId = assignedRp?.permissionId || assignedRp?.permission?.id || primaryPermObj?.id;
                                        if (!targetId) return;
                                        handleTogglePermission(selectedRole.id, targetId, hasPermission);
                                      }}
                                    />
                                  </div>
                                ) : (
                                  <span className="text-stone-300 text-xs">-</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-stone-400 p-12">
                <Shield className="w-12 h-12 mb-4 text-stone-200" />
                <p className="text-lg font-medium text-stone-500">Select a role to configure</p>
                <p className="text-sm mt-1">Choose a role from the sidebar to view and edit its permissions.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
