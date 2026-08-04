export const RESOURCES = ['users', 'roles', 'permissions', 'farmers', 'crops', 'alerts', 'reports', 'map', 'settings'] as const;
export const ACTIONS = ['create', 'read', 'update', 'delete', 'manage', 'review'] as const;

export type Resource = typeof RESOURCES[number];
export type Action = typeof ACTIONS[number];

export type PermissionString = `${Resource}:${Action}`;

// For legacy code compatibility, export a Permission object
export const Permission = RESOURCES.reduce((acc, resource) => {
  ACTIONS.forEach(action => {
    const key = `${resource.toUpperCase()}_${action.toUpperCase()}`;
    acc[key as string] = `${resource}:${action}`;
  });
  return acc;
}, {} as Record<string, string>);
