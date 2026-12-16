/**
 * Who is calling, without a trip to the sign-in service.
 *
 * A sign-in token is signed with the project's key, and the matching public
 * key is published. Checking the signature here takes a millisecond; asking
 * the sign-in service takes most of a second, which a parent hears as silence
 * after tapping Listen. The public keys are fetched once and kept while the
 * function stays warm.
 *
 * The cost of checking here: a token stays good until it runs out (an hour at
 * most) even if the parent has signed out elsewhere in the meantime. For a
 * token these keys cannot check, the sign-in service is asked as before.
 */
import { createLocalJWKSet, jwtVerify } from 'https://esm.sh/jose@5.9.6';

const KEEP_MS = 10 * 60 * 1000;

let kept: { keys: ReturnType<typeof createLocalJWKSet>; at: number } | null = null;

async function publicKeys(supabaseUrl: string, fresh = false) {
  if (kept && !fresh && Date.now() - kept.at < KEEP_MS) return kept.keys;
  const res = await fetch(`${supabaseUrl}/auth/v1/.well-known/jwks.json`);
  if (!res.ok) throw new Error(`public keys: ${res.status}`);
  const set = await res.json();
  if (!Array.isArray(set?.keys) || !set.keys.length) throw new Error('public keys: none');
  kept = { keys: createLocalJWKSet(set), at: Date.now() };
  return kept.keys;
}

/** Have the keys ready before the first real call. */
export function warmCaller(supabaseUrl: string) {
  return publicKeys(supabaseUrl).then(() => true, () => false);
}

// deno-lint-ignore no-explicit-any
type UserClient = any;

/**
 * The signed-in caller's id, or null when nobody is signed in.
 *
 * @param userClient a client made with the caller's Authorization header, for the slow path
 */
export async function callerId(req: Request, supabaseUrl: string, userClient: UserClient): Promise<string | null> {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;

  const check = async (fresh: boolean) => {
    const { payload } = await jwtVerify(token, await publicKeys(supabaseUrl, fresh), {
      issuer: `${supabaseUrl}/auth/v1`,
      audience: 'authenticated',
    });
    // The site's public key is also a signed token, but it is nobody's sign-in.
    return typeof payload.sub === 'string' && payload.role === 'authenticated' ? payload.sub : null;
  };

  try {
    return await check(false);
  } catch (error) {
    // The project may have changed its signing key since the keys were fetched.
    if ((error as { code?: string })?.code === 'ERR_JWKS_NO_MATCHING_KEY') {
      try {
        return await check(true);
      } catch {
        /* fall through to the sign-in service */
      }
    }
  }

  try {
    const { data } = await userClient.auth.getUser();
    return data?.user?.id || null;
  } catch {
    return null;
  }
}
