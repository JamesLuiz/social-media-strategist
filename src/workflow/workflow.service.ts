import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { analyticsToGenerateResult } from '../common/normalize-posts';
import { unwrapN8nPayload } from '../common/unwrap-n8n';

@Injectable()
export class WorkflowService {
  constructor(private readonly config: ConfigService) {}

  private webhookUrl(path: string) {
    const base = (this.config.get('N8N_BASE_URL') ?? '').replace(/\/$/, '');
    const prefix = this.config.get('N8N_WEBHOOK_PREFIX') ?? 'webhook';
    const p = path.startsWith('/') ? path : `/${path}`;
    return `${base}/${prefix}${p}`;
  }

  private async post(path: string, body: Record<string, unknown>) {
    const url = this.webhookUrl(path);
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'fetch failed';
      throw new BadGatewayException(`Cannot reach n8n at ${url}: ${msg}`);
    }

    const text = await res.text();
    let parsed: unknown = null;
    if (text.trim()) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { raw: text };
      }
    }

    if (!res.ok) {
      const msg =
        typeof parsed === 'object' && parsed && 'message' in parsed
          ? String((parsed as { message: unknown }).message)
          : `Workflow HTTP ${res.status}`;
      throw new BadGatewayException(msg);
    }

    try {
      return unwrapN8nPayload(parsed);
    } catch (e) {
      const msg = e instanceof Error ? e.message : EMPTY_FALLBACK;
      if (!text.trim()) {
        throw new BadGatewayException(
          `${msg} (empty body — is VITE_N8N_WEBHOOK_PREFIX=webhook-test and "Listen for test event" active?)`,
        );
      }
      throw new BadGatewayException(msg);
    }
  }

  async socialChat(
    userId: string,
    opts: { message?: string; action?: string },
  ) {
    const payload = await this.post('/flowcheq-social-chat', {
      user_id: userId,
      session_id: userId,
      ...(opts.message ? { message: opts.message } : {}),
      ...(opts.action ? { action: opts.action } : {}),
    });

    if (payload.success === false) {
      throw new InternalServerErrorException(
        String(payload.message ?? 'Workflow failed'),
      );
    }

    const status = typeof payload.status === 'string' ? payload.status : undefined;

    if (status === 'ready_for_review') {
      return analyticsToGenerateResult(payload);
    }

    return payload;
  }
}

const EMPTY_FALLBACK = 'Invalid workflow response';
