import { getServiceClient } from './supabase.ts';

export async function auditLog(
  actorId: string | null,
  entity: string,
  entityId: string | null,
  action: string,
  payload?: unknown
) {
  const supabase = getServiceClient();
  await supabase.from('audit_logs').insert({
    actor_id: actorId,
    entity,
    entity_id: entityId,
    action,
    payload,
  });
}
