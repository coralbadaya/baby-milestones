/**
 * The daily cap, as the functions use it: take one from today's allowance
 * before asking an AI service for anything, and hand it back if the service
 * fails. The rules and wording are in `src/utils/aiAllowance.js`.
 */
import {
  aiDailyLimit,
  aiLimitMessage,
  aiLimitResetsAt,
  readAllowance,
} from '../../../src/utils/aiAllowance.js';

type Kind = 'story' | 'narration' | 'voice' | 'idea';

// deno-lint-ignore no-explicit-any
type Admin = any;

/**
 * @param admin a service-role client
 * @returns `null` to go ahead, or the body of a 429 answer.
 */
export async function takeAllowance(admin: Admin, userId: string, kind: Kind) {
  const limit = aiDailyLimit(kind, (name: string) => Deno.env.get(name));
  let result;
  try {
    result = await admin.rpc('use_ai_allowance', { p_user_id: userId, p_kind: kind, p_limit: limit, p_amount: 1 });
  } catch (error) {
    result = { error };
  }
  const answer = readAllowance(result, limit);
  if (!answer.enforced) {
    console.error('ai allowance not counted', kind, result?.error?.message || result?.error || 'no answer');
  }
  if (answer.allowed) return null;
  return {
    code: 'daily_limit',
    message: aiLimitMessage(kind, limit),
    limit,
    resetsAt: aiLimitResetsAt(),
  };
}

/** Hand one back: the AI service failed, so the parent got nothing for it. */
export async function returnAllowance(admin: Admin, userId: string, kind: Kind) {
  try {
    await admin.rpc('use_ai_allowance', { p_user_id: userId, p_kind: kind, p_limit: 0, p_amount: -1 });
  } catch {
    /* the count stays one high: harmless */
  }
}
