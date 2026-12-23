export const ROLES = ["staff", "manager", "owner"] as const;
export type Role = (typeof ROLES)[number];
export const atLeast = (role: Role, needed: Role) => ROLES.indexOf(role) >= ROLES.indexOf(needed);
