/**
 * Role-based permissions.
 *  - editor:     website content only (pages, ministries, leaders, events, gallery, announcements, uploads)
 *  - admin:      editor + private data (prayer requests, contact messages, donations, registrations, settings)
 *  - superadmin: admin + admin-user management
 */
export const ROLES = ['editor', 'admin', 'superadmin'];

export const PERMISSIONS = {
  'content:write': ['editor', 'admin', 'superadmin'],
  'private:read': ['admin', 'superadmin'],
  'donations:read': ['admin', 'superadmin'],
  'donations:manage': ['admin', 'superadmin'],
  'settings:write': ['admin', 'superadmin'],
  'users:manage': ['superadmin'],
};

export const can = (role, permission) => Boolean(PERMISSIONS[permission]?.includes(role));
