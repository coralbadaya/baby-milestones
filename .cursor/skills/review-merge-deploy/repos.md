# Yarn Trails and Lullabook

Read this when the diff touches auth, the shared cookie, or a deploy.

| Product | Repo | Site | Vercel project | Remote |
|---------|------|------|----------------|--------|
| Yarn Trails | `~/workspace/coral/baby-milestones` | yarntrails.com | `baby-milestones` | `git@github-coralbadaya:coralbadaya/baby-milestones.git` |
| Lullabook | `~/workspace/coral/lullabook` | book.yarntrails.com | `lullabook` (`prj_CyYpC4iCX9ja0GEjbBz3P9Nv8ZIu`) | `git@github-coralbadaya:coralbadaya/lullabook.git` |

Vercel team slug `nestmile`, id `team_Jz94CQGSOWzHho3eIPkoUbwZ`. Owner GitHub login `coralbadaya`. SSH host `github-coralbadaya` is the remote that accepts the push. `gh` often has no login on this machine. Fetch `pull/<n>/head` instead of stopping.

Do not connect `baby-milestones` to the Lullabook project. That would replace book.yarntrails.com with Yarn Trails.

## Order

Lullabook's "Continue with Yarn Trails" needs Yarn Trails `main` to already contain the shared sign-in cookie, `?next=` on `/login`, and `lullabook_register`. Do not push Lullabook first. Check `src/utils/sharedAuthStorage.js` and `supabase/migrations/*platform_members*` are on `origin/main` of baby-milestones before shipping Lullabook.

## Shared sign-in

Both sites keep the Supabase session in a cookie for `.yarntrails.com` (`base64-` value, split into `.0`, `.1` when long). Yarn Trails: `src/utils/sharedAuthStorage.js`. Lullabook: `src/lib/sharedAuthCookie.ts`. Keep the two alike.

The cookie is readable by JavaScript on every host under yarntrails.com. That is intentional. A new host under that domain is a finding.

`/api/auth-confirm-email` on Yarn Trails confirms an email only after the password matches, and only for an allowlisted origin (`https://book.yarntrails.com` plus `AUTH_CONFIRM_ALLOWED_ORIGINS`). A client that confirms without that check is a block.

Never set `VITE_AUTH_COOKIE_DOMAIN` on the live sites. Local shared-cookie tests use `.lvh.me`.

## What a push does not deploy

- A Lullabook Git webhook from `mohittambi` stays blocked on Hobby. Publish that SHA from the nestmile owner account. Steps are in [SKILL.md](SKILL.md).
- Lullabook's AI route is a Cloudflare Worker, deployed by hand. See `docs/hosting-and-architecture.md` in lullabook.
- Database functions (`lullabook_register`) live in baby-milestones migrations. Shipping the Lullabook client does not apply them.
