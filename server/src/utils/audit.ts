import { PoolClient } from 'pg';
import { query } from '../db/pool.js';

export interface AuditLogInput {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
}

export async function logActivity(input: AuditLogInput, client?: PoolClient): Promise<void> {
  const sql = `
    INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details, ip_address)
    VALUES ($1, $2, $3, $4, $5::jsonb, $6)
  `;
  const params = [
    input.userId ?? null,
    input.action,
    input.entityType,
    input.entityId ?? null,
    JSON.stringify(input.details ?? {}),
    input.ipAddress ?? null,
  ];
  try {
    if (client) {
      await client.query(sql, params);
    } else {
      await query(sql, params);
    }
  } catch (err) {
    // Audit logging should not crash a completed mutation, but should be logged server-side
    console.error('[Audit] Failed to write activity_logs:', err);
  }
}
