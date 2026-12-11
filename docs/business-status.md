# Yarn Trails and Lullabook — business status

11 December 2026. For the nestmile team. What is live, what was just put on `main`, and the one connection that is still wrong.

## The two products

| Product | What a parent uses it for | Address | Code |
|---------|---------------------------|---------|------|
| Yarn Trails | Milestones, care, and the baby book | https://yarntrails.com | `coralbadaya/baby-milestones` |
| Lullabook | The book studio. Yarn Trails sends a parent here to open the year as a designed book | https://book.yarntrails.com | `mohittambi/lullabook` |

They share one login and one Supabase project. A person can have an account on one site without yet being a user of the other. Opening the second site is what joins them there.

## What is in production

**Yarn Trails.** `main` is `d48d4a4` (“One account, two sites”). That includes the baby book revamp and the Print action that opens Lullabook at book.yarntrails.com. Pushing `main` deploys yarntrails.com on its own. The shared-login database changes are applied. As checked on 11 December, the live site was still the previous build (`47c53d8`). The new `main` had not finished replacing it.

**Lullabook.** book.yarntrails.com is serving the studio from commit `1a690bd` on `mohittambi/lullabook`, deployed by hand. The sign-in screen is “Lullabook — Baby book studio”. https://book.yarntrails.com/api/health returns `{"ok":true,"ai":false}`. The health check is the Cloudflare Worker, reached through the rewrite already in `vercel.json`. DNS was not changed.

## Git connection — checked, and corrected

Mohit connected Git on [the Lullabook project](https://vercel.com/nestmile/lullabook/settings/git) and opened [the Vercel GitHub app install](https://github.com/apps/vercel/installations/new) as mohittambi.

What Vercel actually stored was the wrong repository: `coralbadaya/baby-milestones`, production branch `main`. That is the only repository the Vercel GitHub app on the nestmile team can see. Left in place, the next push to Yarn Trails would have replaced book.yarntrails.com with the Yarn Trails site. That link has been removed. Lullabook is not connected to Git.

The mohittambi install does not yet appear on the nestmile team. The team’s GitHub account is still only coralbadaya, and a search for `lullabook` still returns nothing.

To finish it: sign in to GitHub as **mohittambi**, install the Vercel app on `mohittambi/lullabook` only, then on the Lullabook project connect that repository and set the production branch to `main`. Do not choose `baby-milestones`.

## What was put on main

These were not on `main` this morning. They are now.

- Baby book revamp, including Print → Open in Lullabook at book.yarntrails.com (`47c53d8`).
- One sign-in for both sites, and a record of which site the account was created on (`d48d4a4`).
- A guard so a signed-in parent cannot change their own role to admin.

Not merged: `redesign/modern-today`. It is an older search-and-pages branch, 25 commits behind `main`, and it is not part of this launch.

## Still open

1. Connect `mohittambi/lullabook` to the Lullabook project, as above. Until then, a push to that repo does not update book.yarntrails.com.
2. Walk the parent path once on the live sites: yarntrails.com → Baby book → Print → Open in Lullabook. A first-year book should open with its months, photos, and stories.
