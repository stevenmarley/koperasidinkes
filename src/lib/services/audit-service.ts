import { db } from "../db";
import { auditLogs, type NewAuditLog } from "../db/schema";

export interface LogAuditParams {
  userId?: number;
  action: string;
  entity: string;
  entityId: string | number;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  description?: string;
}

export function logAudit({
  userId,
  action,
  entity,
  entityId,
  oldValues,
  newValues,
  description,
}: LogAuditParams) {
  try {
    const entry: NewAuditLog = {
      userId: userId || null,
      action,
      entity,
      entityId: String(entityId),
      oldValues: oldValues ? JSON.stringify(oldValues) : null,
      newValues: newValues ? JSON.stringify(newValues) : null,
      description: description || null,
    };

    db.insert(auditLogs).values(entry).run();
  } catch (error) {
    console.error("Gagal mencatat audit log:", error);
  }
}
