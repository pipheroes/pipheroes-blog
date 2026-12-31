# Automated Article Publishing

The `pipheroes-blog` repository is the source of truth for all language versions.

## Publishing flow

1. Add or update Markdown articles under `content/id/articles/`, `content/en/articles/`, or `content/my/articles/`.
2. Open and merge the content change into `main`.
3. The Article Build and Publish workflow validates the articles and generates dated HTML pages.
4. On a push to `main`, the workflow publishes each generated language directory to its matching repository:
   - `id` → `pipheroes/pipheroes-id`
   - `en` → `pipheroes/pipheroes-en`
   - `my` → `pipheroes/pipheroes-my`

The language repositories retain their existing root files, including `CNAME`, homepage files, and assets. Generated dated article pages, `data/latest-articles.json`, and `sitemap.xml` are copied into the repository root.

## Required GitHub secret

Before publishing can work, add this Actions secret in the `pipheroes-blog` repository:

- Name: `PIPHER0ES_DEPLOY_TOKEN`
- Value: a fine-grained personal access token owned by an account with write access to all three language repositories.
- Repository access: `pipheroes-id`, `pipheroes-en`, and `pipheroes-my`.
- Repository permissions: `Contents: Read and write`.

Create or manage the token in GitHub Settings → Developer settings → Personal access tokens. Add it to the source repository under Settings → Secrets and variables → Actions → New repository secret.

The token is used only by the publish job. Pull-request builds do not publish to the language repositories.

## Test domains

The generated canonical URLs currently target:

- `https://idd.pipheroes.com`
- `https://enn.pipheroes.com`
- `https://myy.pipheroes.com`

Verify the published article URLs, latest-article JSON feeds, sitemaps, and Pages deployment status for all three sites before switching any production domain.
