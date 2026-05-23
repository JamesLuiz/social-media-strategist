const EMPTY_MSG =
  'No data returned from n8n. Check workflow Executions, fix failed nodes, and ensure the webhook is active or in test mode.';

function isWebhookEcho(obj: Record<string, unknown>): boolean {
  return (
    typeof obj.webhookUrl === 'string' ||
    (obj.headers != null && obj.body != null && !('status' in obj) && !('success' in obj))
  );
}

/** Unwrap n8n webhook JSON (arrays, body/json wrappers, nested items). */
export function unwrapN8nPayload(raw: unknown): Record<string, unknown> {
  if (raw == null) {
    throw new Error(EMPTY_MSG);
  }

  if (typeof raw === 'string') {
    const t = raw.trim();
    if (!t) throw new Error(EMPTY_MSG);
    return unwrapN8nPayload(JSON.parse(t));
  }

  if (Array.isArray(raw)) {
    const first = raw[0] as Record<string, unknown> | undefined;
    if (!first) throw new Error(EMPTY_MSG);
    if (first.json != null && typeof first.json === 'object') {
      return unwrapN8nPayload(first.json);
    }
    return unwrapN8nPayload(first);
  }

  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (isWebhookEcho(obj)) {
      throw new Error(
        'n8n returned the inbound webhook payload, not a workflow result. Listen for test event or activate the workflow.',
      );
    }
    if (obj.body != null && typeof obj.body === 'object' && obj.body !== obj) {
      return unwrapN8nPayload(obj.body);
    }
    if (obj.json != null && typeof obj.json === 'object' && obj.json !== obj) {
      return unwrapN8nPayload(obj.json);
    }
    if (obj.success === false) {
      throw new Error(String(obj.message ?? obj.error ?? 'Workflow failed'));
    }
    return obj;
  }

  throw new Error(EMPTY_MSG);
}
