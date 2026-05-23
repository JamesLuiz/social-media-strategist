export type PlatformKey = 'linkedin' | 'twitter' | 'whatsapp';

export type NormalizedPost = {
  id: string;
  post_id: string;
  hook: string;
  content: string;
  hook_score: number;
  score_reason?: string;
  format?: string;
  angle?: string;
  hook_type?: string;
  recommendation_reason?: string;
  posted?: boolean;
};

export type NormalizedPlatform = {
  posts: NormalizedPost[];
  recommended?: NormalizedPost;
  recommendation_reason?: string;
  adaptive_reasoning?: string;
  recommended_post_id?: string | number | null;
};

function scoreOf(p: Record<string, unknown>): number {
  const n = p.hook_score ?? p.score;
  return typeof n === 'number' ? n : Number(n) || 0;
}

function textOf(p: Record<string, unknown>): string {
  if (typeof p.content === 'string' && p.content.trim()) return p.content;
  if (typeof p.hook === 'string' && p.hook.trim()) return p.hook;
  if (typeof p.angle === 'string' && p.angle.trim()) return p.angle;
  return '';
}

export function normalizePost(
  raw: Record<string, unknown>,
  idx: number,
): NormalizedPost {
  const id = String(raw.id ?? raw.post_id ?? idx + 1);
  const hook =
    (typeof raw.hook === 'string' && raw.hook) ||
    (typeof raw.angle === 'string' && raw.angle) ||
    'Untitled post';
  return {
    id,
    post_id: id,
    hook,
    content: textOf(raw),
    hook_score: scoreOf(raw),
    score_reason:
      (raw.hook_explanation as string) ||
      (raw.explanation as string) ||
      (raw.score_reason as string),
    format: raw.format as string | undefined,
    angle: raw.angle as string | undefined,
    hook_type: raw.hook_type as string | undefined,
    recommendation_reason: raw.recommendation_reason as string | undefined,
    posted: raw.posted === true,
  };
}

export function normalizePlatformBlock(
  block: Record<string, unknown> | null | undefined,
): NormalizedPlatform | undefined {
  if (!block || typeof block !== 'object') return undefined;
  const rawPosts = (block.all_posts ?? block.posts ?? []) as Record<
    string,
    unknown
  >[];
  const posts = rawPosts.map((p, i) => normalizePost(p, i));
  const recRaw = block.recommended as Record<string, unknown> | undefined;
  const recommended = recRaw ? normalizePost(recRaw, 0) : posts[0];
  if (recommended && block.recommendation_reason) {
    recommended.recommendation_reason = block.recommendation_reason as string;
  }
  return {
    posts,
    recommended,
    recommendation_reason: (block.recommendation_reason as string) || '',
    adaptive_reasoning: (block.adaptive_reasoning as string) || '',
    recommended_post_id:
      (block.recommended_post_id as string | number | null) ??
      recommended?.id ??
      null,
  };
}

export function analyticsToGenerateResult(doc: Record<string, unknown>) {
  const linkedin = normalizePlatformBlock(
    doc.linkedin as Record<string, unknown>,
  );
  const twitter = normalizePlatformBlock(
    doc.twitter as Record<string, unknown>,
  );
  const whatsapp = normalizePlatformBlock(
    doc.whatsapp as Record<string, unknown>,
  );
  return {
    status: 'ready_for_review',
    run_id: doc.run_id as string,
    session_id: (doc.session_id as string) || (doc.user_id as string),
    user_id: doc.user_id as string,
    time_slot: doc.time_slot as string,
    wat_time: doc.wat_time as string,
    day: doc.day_of_week as string,
    day_of_week: doc.day_of_week as string,
    timestamp: doc.timestamp as string,
    total_posts_generated:
      (linkedin?.posts.length ?? 0) +
      (twitter?.posts.length ?? 0) +
      (whatsapp?.posts.length ?? 0),
    linkedin,
    twitter,
    whatsapp,
  };
}
