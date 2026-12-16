/**
 * The daily cap on what one parent can ask of the AI services, shared by the
 * Supabase functions (which enforce it) and the app (which words it).
 *
 * Imports nothing: the functions run on Deno, which needs every import
 * spelled out. The counting itself is in the database (`use_ai_allowance`,
 * migration `20261215230000_ai_usage_daily.sql`), so two calls at once
 * cannot both slip under the limit.
 */

/** Per parent, per UTC day. Each can be changed with a function secret, no deploy. */
export const AI_DAILY_LIMITS = {
  story: { limit: 10, env: 'STORY_DAILY_LIMIT' },
  narration: { limit: 150, env: 'NARRATION_DAILY_LIMIT' },
  voice: { limit: 3, env: 'VOICE_DAILY_LIMIT' },
  idea: { limit: 20, env: 'IDEA_DAILY_LIMIT' },
};

/**
 * Today's limit for a kind of use. `read` looks up a setting by name
 * (`Deno.env.get` in a function); a missing or nonsense setting means the
 * default. Zero switches that use off.
 */
export function aiDailyLimit(kind, read = () => undefined) {
  const rule = AI_DAILY_LIMITS[kind];
  if (!rule) return 0;
  const raw = read(rule.env);
  if (raw === undefined || raw === null || String(raw).trim() === '') return rule.limit;
  const set = Number(raw);
  return Number.isInteger(set) && set >= 0 && set <= 100000 ? set : rule.limit;
}

/** When today's count starts again: the next midnight, UTC. */
export function aiLimitResetsAt(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString();
}

/** What a parent is told when they reach the day's limit. */
export function aiLimitMessage(kind, limit) {
  if (kind === 'story') {
    return `You have had ${limit} ${limit === 1 ? 'story' : 'stories'} written today, which is the most for one day. You can write more tomorrow, and edit any story now.`;
  }
  if (kind === 'narration') {
    return 'The storyteller has read as much as it can for today. Stories you have already heard still play, and it reads new ones again tomorrow.';
  }
  if (kind === 'voice') {
    return `You can make your voice ${limit} ${limit === 1 ? 'time' : 'times'} a day. Please try again tomorrow.`;
  }
  return `You have made ${limit} special ${limit === 1 ? 'page' : 'pages'} today, which is the most for one day. You can make more tomorrow.`;
}

/**
 * Read the database's answer. Anything that is not a clear "no" lets the
 * call through: the cap guards against runaway use, and a parent should not
 * lose a bedtime story because the counter could not be reached. `enforced`
 * says whether the counter really answered.
 *
 * @param {{ data?: any, error?: any }} result of the `use_ai_allowance` call
 * @returns {{ allowed: boolean, used: number|null, limit: number, enforced: boolean }}
 */
export function readAllowance(result, limit) {
  const data = result?.data;
  if (result?.error || !data || typeof data.allowed !== 'boolean') {
    return { allowed: true, used: null, limit, enforced: false };
  }
  return {
    allowed: data.allowed,
    used: Number.isFinite(data.used) ? data.used : null,
    limit,
    enforced: true,
  };
}
