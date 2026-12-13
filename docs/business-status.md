# Yarn Trails and Lullabook

11 December 2026. For the nestmile org and the developers.

## What parents use

| Product | Address | What it is | Code |
|---------|---------|------------|------|
| Yarn Trails | https://yarntrails.com | Milestones, care, and the baby book | `coralbadaya/baby-milestones` |
| Lullabook | https://book.yarntrails.com | The book studio. Print in Yarn Trails opens the year here as a designed book | `coralbadaya/lullabook` |

Both sites use one login and one Supabase project. An account can exist on one site before the person has opened the other. Opening the second site is what joins them there.

## Who owns it

Coral owns both products.

- GitHub owner: **coralbadaya**
- Vercel team: **nestmile**, account **badayacoral23596@gmail.com**
- **mohittambi** can push to `coralbadaya/lullabook`. Coral remains the owner.
- Yarn Trails stays `coralbadaya/baby-milestones`. That repository is not connected to the Lullabook project.

The Lullabook repository was moved from `mohittambi/lullabook` to `coralbadaya/lullabook`. Push to the new address. GitHub still redirects the old one.

## What is live

**Yarn Trails.** https://yarntrails.com is on `main` and deploys when that branch is pushed. Production includes the baby book and Print → Open in Lullabook, which sends the parent to https://book.yarntrails.com. The shared-login database changes are applied.

**Lullabook.** https://book.yarntrails.com is serving the studio from commit `1a690bd`. The Vercel project `lullabook` is connected to `coralbadaya/lullabook`, production branch `main`, and Git deployments are on. The sign-in screen is “Lullabook — Baby book studio”. https://book.yarntrails.com/api/health returns `{"ok":true,"ai":false}`. DNS was not changed.

## How a change ships

- Yarn Trails: push to `coralbadaya/baby-milestones` `main`.
- Lullabook: push to `coralbadaya/lullabook` `main`.

The nestmile team is on the Hobby plan, and the Lullabook repository is private. A push by **mohittambi** updates GitHub. Vercel blocks that Git webhook (`TEAM_ACCESS_REQUIRED`) because the commit author is not **coralbadaya**. Publish the same SHA from the nestmile owner account. The steps are in [`.cursor/skills/review-merge-deploy/SKILL.md`](../.cursor/skills/review-merge-deploy/SKILL.md). Hobby has no second private-repo seat to approve.

Do not connect `baby-milestones` to the Lullabook Vercel project. That would replace book.yarntrails.com with the Yarn Trails site.

## Not in this launch

`redesign/modern-today` is an older search-and-pages branch. It is behind `main` and is not part of this release.

## Still to do

Walk the parent path once on the live sites: yarntrails.com → Baby book → Print → Open in Lullabook. A first-year book should open with its months, photos, and stories.
