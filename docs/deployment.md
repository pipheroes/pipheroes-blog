# GitHub Pages deployment setup

This repository builds three language-specific static sites and publishes each output to a separate GitHub repository. The temporary testing domains are deliberately different from the current Blogger domains.

## Destination mapping

| Build output | Destination repository | Custom domain |
|---|---|---|
| `dist/id` | `pipheroes/pipheroes-id` | `idd.pipheroes.com` |
| `dist/en` | `pipheroes/pipheroes-en` | `enn.pipheroes.com` |
| `dist/my` | `pipheroes/pipheroes-my` | `myy.pipheroes.com` |

## One-time GitHub setup

1. Create the three repositories above under the `pipheroes` account. Public repositories are suitable for GitHub Pages on the free plan.
2. Create a fine-grained personal access token limited to these three repositories, with **Contents: Read and write** permission.
3. In `pipheroes-blog`, open **Settings → Secrets and variables → Actions → New repository secret**.
4. Name the secret `PIPHEROES_DEPLOY_TOKEN` and paste the token value.
5. In each destination repository, open **Settings → Pages** and select **Deploy from a branch**, branch `gh-pages`, folder `/ (root)`.
6. Add the matching custom domain in each repository's Pages settings:
   - `pipheroes-id`: `idd.pipheroes.com`
   - `pipheroes-en`: `enn.pipheroes.com`
   - `pipheroes-my`: `myy.pipheroes.com`

## DNS setup

At the DNS provider for `pipheroes.com`, create these CNAME records:

| Type | Name | Target |
|---|---|---|
| CNAME | `idd` | `pipheroes.github.io` |
| CNAME | `enn` | `pipheroes.github.io` |
| CNAME | `myy` | `pipheroes.github.io` |

Do not edit the existing `id`, `en`, or `my` DNS records. The new records use separate names.

After DNS has propagated and GitHub has verified each custom domain, enable **Enforce HTTPS** in each repository's Pages settings.

## Deployment

The workflow runs after changes are pushed to `main`, or manually through **Actions → Deploy language sites → Run workflow**. It builds production output only; articles marked `draft` are excluded. Each destination receives only its own language folder and a matching `CNAME` file.

The workflow does not create repositories, configure Pages settings, create DNS records, or change Blogger. Complete the one-time setup before running it.
