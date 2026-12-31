# Architecture

## Goal

Prepare a maintainable foundation for the three Pipheroes language sites while keeping the existing Blogger sites live during testing.

## Temporary language sites

| Language | Code | Testing site |
|---|---|---|
| Indonesian | `id` | https://idd.pipheroes.com/ |
| English | `en` | https://enn.pipheroes.com/ |
| Malay | `my` | https://myy.pipheroes.com/ |

The existing Blogger domains `id.pipheroes.com`, `en.pipheroes.com`, and `my.pipheroes.com` are intentionally unchanged.

## Repository layout

- `content/{language}/articles/`: Markdown source articles and translation metadata.
- `config/site-config.json`: language names, locale, testing host, flag, and localized homepage text.
- `shared/`: common CSS and JavaScript assets.
- `scripts/build.js`: dependency-free static site generator.
- `dist/{language}/`: production build output (generated locally; ignored by Git).
- `previews/{language}/`: article preview pages linked from the root landing page.
- `previews/sites/{language}/`: generated review-only site output with draft content and `noindex,nofollow`.
- Root `index.html`: language-selection landing page for `pipheroes.com`.

Each generated language folder is the document root for its matching language site. Each output contains only content for that language.

## Principles

1. Keep each language explicit in metadata and URLs.
2. Connect translations through a shared translation group ID; never assume translated slugs are identical.
3. Preserve existing Blogger URLs during any future migration unless a reviewed redirect plan exists.
4. Generate canonical and alternate-language (`hreflang`) metadata from verified page relationships.
5. Do not switch DNS or replace live Blogger sites while migration is still under review.
6. Keep content separate from presentation.
7. Only articles with `status: published` are included in a normal production build. Drafts require the explicit preview command.

## Build

- `npm run build`: create production output in `dist/id`, `dist/en`, and `dist/my`.
- `npm run build:preview`: create review pages in `previews/sites/id`, `previews/sites/en`, and `previews/sites/my`, including drafts and adding `noindex,nofollow`.

The language switcher links to a matching translated article when its translation slug is available. Otherwise, it links to that language's testing homepage.

## Deployment boundary

The `Deploy language sites` workflow publishes each production folder to its matching repository. It requires three destination repositories and the `PIPHEROES_DEPLOY_TOKEN` Actions secret. See [deployment setup](deployment.md).

DNS configuration is manual and is not changed by GitHub Actions. Existing Blogger domains remain the publishing source of truth until a migration and redirect plan is explicitly approved.

## Migration stages

- Stage 1: repository foundation and content model.
- Stage 2: inventory current Blogger pages, posts, media, and URLs.
- Stage 3: implement and review localized static previews on temporary domains.
- Stage 4: migrate a small sample and verify rendering, links, SEO, and language switching.
- Stage 5: approve the hosting and redirect plan before any production-domain cutover.

No live-site migration or DNS change is included in this repository change.
