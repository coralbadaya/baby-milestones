---
name: review-merge-deploy
description: >-
  Review a GitHub pull request, run its tests, fast-forward it onto main, and
  publish Yarn Trails or Lullabook. When Vercel blocks a deploy because the
  commit author is not the Hobby team owner, publish that exact GitHub SHA
  from the nestmile owner account. Use when the user says code review and
  merge, merge and deploy, ship a PR, the push is on GitHub but the site is
  old, or a nestmile deployment is blocked.
---

# Review, merge, deploy

Review first. Merge and push only when the user asked to ship it and nothing below blocks the push. Do not edit the PR's code unless they ask for a fix.

For auth, cookies, or which site a push updates, read [repos.md](repos.md).

## 1. Get the pull request

From `https://github.com/<owner>/<repo>/pull/<n>`:

1. Try `gh pr view <n> --repo <owner>/<repo> --json title,body,state,baseRefName,headRefName,mergeable,statusCheckRollup,url`.
2. If `gh` is not logged in, do not run `gh auth login`. Use the local clone.

Find the clone: the current workspace if `origin` is that repo, otherwise `~/workspace/coral/<repo>` (`baby-milestones` or `lullabook`).

```bash
git fetch origin pull/<n>/head:pr-<n>
git diff --stat main...pr-<n>
git log --oneline main..pr-<n>
```

## 2. Review

Findings are the answer. Order by severity. Look for bugs, behavioral regressions, security holes, and missing tests. Skip style nits.

- **Block.** Data loss, an auth bypass, a secret in the diff, or tests that fail. Do not merge. Say what must change.
- **Ship with a note.** A real bug that does not lose data and does not open an account. Merge if the user asked, and put the note in the reply.
- **No finding.** Say the tests and the push.

## 3. Test before any push

On the PR branch, from that repo:

```bash
git checkout pr-<n>
npm test
```

If the test runner is missing, `npm install` and then `npm test`. If that install changes `package-lock.json` and the PR did not, restore the lockfile before leaving the branch. Do not commit `node_modules`.

Yarn Trails only: also `npm run verify:data` when milestone or mom-milestone data changed, then `npm run build`. The build rewrites `public/sitemap.xml`; restore that file if it was not part of the PR (`git checkout -- public/sitemap.xml`).

A failing test blocks the push.

## 4. Merge and push

Ship only if the user asked to merge, deploy, or ship, and step 2 did not block.

```bash
git checkout main
git merge --ff-only pr-<n>
git push origin main
git status -sb
```

- Fast-forward only. If it is not a fast-forward, stop and say so. Do not force-push, rebase, or change git config.
- `main` of `coralbadaya/baby-milestones` is yarntrails.com. `main` of `coralbadaya/lullabook` is book.yarntrails.com.
- Leave the clone on `main` with a clean tree.

Pushing `main` starts the Git webhook. On this Hobby team that webhook often does not build Lullabook. Continue at step 5 before telling the user the site is updated.

## 5. Publish when the webhook is blocked

Team **nestmile** (`team_Jz94CQGSOWzHho3eIPkoUbwZ`) is Hobby. Both repos are private. The Git webhook builds a commit only when its author is the team owner's GitHub user, **coralbadaya**.

Commits from this Mac are by Mohit Tambi. Lullabook uses `er.mohittambi@gmail.com` and GitHub user **mohittambi** (id `11803129`). Those webhooks land `readyState: BLOCKED` with `seatBlock.blockCode: TEAM_ACCESS_REQUIRED` and the reason that the commit author cannot create deployments. Yarn Trails commits use `mohit.t@i2b.in` and have been publishing. If the latest Yarn Trails production deployment is already `READY` for that SHA, leave it.

This block is not a pending member request. Hobby has no second private-repo committer to approve under Settings → Members → Collaboration. The owner's GitHub login is already coralbadaya, so Account Settings → Login Connections is already done when the deployment names `mohittambi`. Do not send anyone through those screens.

The Vercel CLI on this Mac is the nestmile owner, `badayacoral23596-9914` (`badayacoral23596@gmail.com`). A browser session can be a different account and cannot do this. Use the CLI or the Vercel connection as that owner. Never print the auth token.

Deploy the GitHub SHA, not the working tree:

1. Take the full SHA that is on `origin/main`.
2. Create a production deployment. Team slug `nestmile`. `forceNew` `"1"`. `skipAutoDetectionConfirmation` `"1"`. `target` `"production"`. `name` and `project` are `lullabook` or `baby-milestones`. Git source type `github`, org `coralbadaya`, that repo, ref `main`, that sha.
3. Wait until `readyState` is `READY` and the aliases include `book.yarntrails.com` or `yarntrails.com`.
4. Fetch the live page and confirm `/assets/index-*.js` changed.

Do not run `vercel deploy` from a local directory. That can publish files that are not on GitHub.

A blocked webhook stays blocked. The owner deployment is a new deployment of the same SHA. Do not push an empty commit to retry the webhook. Approving a person, if the team is ever on Pro, also does not restart a blocked deploy.

The next push authored by `mohittambi` will block again. Say that. Do not rewrite the commit author, force-push, or add a seat.

Lullabook's Cloudflare Worker (`/api` theme maker) is not this deployment. Deploy it only when the diff changes `worker/` and the user asks, with the `wrangler` command in Lullabook's `docs/hosting-and-architecture.md`.

## 6. Reply

Lead with the findings, highest severity first. Then one line: merged or not, the commit range, and whether the live domain is on that SHA.
