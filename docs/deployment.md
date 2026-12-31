# GitHub Pages deployment setup

The publishing source is `pipheroes-blog`. Each language repository independently checks out the public source, runs its tests and production build, and publishes only its own language output using that repository's built-in `GITHUB_TOKEN`.

This design does not require a personal access token or the `PIPHEROES_DEPLOY_TOKEN` secret.

## Repository mapping

| Source output | Destination repository | Custom domain |
|---|---|---|
| `dist/id` | `pipheroes/pipheroes-id` | `idd.pipheroes.com` |
| `dist/en` | `pipheroes/pipheroes-en` | `enn.pipheroes.com` |
| `dist/my` | `pipheroes/pipheroes-my` | `myy.pipheroes.com` |

## One-time GitHub Pages setup

After merging the deployment workflow PR in each destination repository:

1. Open that repository's **Settings → Pages**.
2. Select **Deploy from a branch**.
3. Select branch `gh-pages` and folder `/ (root)`.
4. Confirm the custom domain matches the repository mapping above.

The workflow creates or updates the `gh-pages` branch on its first successful run. It runs every 15 minutes and can also be started manually from **Actions → Deploy [language] site → Run workflow**. Scheduled runs may be delayed by GitHub.

## Permissions

Each destination workflow declares `contents: write` and uses its own repository-scoped `GITHUB_TOKEN` to publish to its own `gh-pages` branch. The source repository is public, so checking it out does not require a cross-repository credential.

No personal access token, `PIPHEROES_DEPLOY_TOKEN` secret, cross-repository write permission, DNS edit, or Blogger change is needed.

## DNS

The temporary testing domains remain:

| Type | Name | Target |
|---|---|---|
| CNAME | `idd` | `pipheroes.github.io` |
| CNAME | `enn` | `pipheroes.github.io` |
| CNAME | `myy` | `pipheroes.github.io` |

Do not edit the existing `id`, `en`, or `my` DNS records. DNS changes are not part of this deployment workflow.

## Deployment behavior

Each destination repository checks out the latest `main` branch of `pipheroes-blog`, runs `npm test` and `npm run build`, adds its own `CNAME`, and publishes only its language folder. Draft content remains excluded by the production build.

Merge the three destination workflow PRs first. Then merge the source-repository PR that removes the old cross-repository publishing workflow. Finally, run each destination workflow manually once and verify its `gh-pages` branch and Pages deployment.
