import { AuditLog } from "@/models";

export const audit = (by: string, action: string, target = "") => AuditLog.create({ by, action, target });
