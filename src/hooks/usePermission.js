import { useAuth } from "./useAuth";

const PERMISSIONS = {
  super_admin: ["*"],
  admin: [
    "student:read", "student:create", "student:update", "student:delete",
    "teacher:read", "teacher:create", "teacher:update", "teacher:delete",
    "attendance:read", "attendance:create", "attendance:update",
    "fees:read", "fees:create", "fees:update", "fees:delete",
    "timetable:read", "timetable:create", "timetable:update",
    "exam:read", "exam:create", "exam:update",
    "academic:read", "academic:create", "academic:update",
    "communication:read", "communication:create",
    "report:read",
  ],
  teacher: [
    "student:read", "attendance:read", "attendance:create", "attendance:update",
    "exam:read", "exam:create", "timetable:read",
    "communication:read", "communication:create",
  ],
  student: [
    "attendance:read", "exam:read", "timetable:read",
    "fees:read", "communication:read",
  ],
  parent: [
    "attendance:read", "exam:read", "fees:read", "communication:read",
  ],
  accountant: ["fees:read", "fees:create", "fees:update", "report:read"],
};

export const usePermission = () => {
  const { role } = useAuth();

  const can = (permission) => {
    const rolePermissions = PERMISSIONS[role] || [];
    if (rolePermissions.includes("*")) return true;
    return rolePermissions.includes(permission);
  };

  const canAny = (...permissions) => permissions.some((p) => can(p));
  const canAll = (...permissions) => permissions.every((p) => can(p));

  return { can, canAny, canAll };
};