# Architecture

## Goal

Prepare a maintainable foundation for the three existing Pipheroes language sites without moving or changing the live Blogger sites yet.

## Language sites

| Language | Code | Current site |
|---|---|---|
| Indonesian | `id` | https://id.pipheroes.com/ |
| English | `en` | https://en.pipheroes.com/ |
| Malay | `my` | https://my.pipheroes.com/ |

## Repository layout

- `content/{language}/articles/`: Markdown source articles and translation metadata.
- `config/site-config.json`: language names, locale, host, flag, and localized homepage text.
- `shared/`: common CSS and JavaScript assets.
- `scripts/build.js`: dependency-free static site generator.
- `dist/{language}/`: production build output (generated locally; ignored by Git).
- `previews/sites/{language}/`: review-only output generated with draft content and `noindex,nofollow`.
- Root `index.html`: language-selection landing page for `pipheroes.com`.

Each generated language folder is intended to become the document root for its matching subdomain. The Indonesian output contains only Indonesian articles, and likewise for English and Malay.

## Principles

1. Keep each language explicit in metadata and URLs.
2. Connect translations through a shared translation group ID; never assume translated slugs are identical.
3. Preserve each existing Blogger URL during any future migration unless a reviewed redirect plan exists.
4. Generate canonical and alternate-language (`hreflang`) metadata from verified page relationships.
5. Do not publish placeholder pages or switch DNS while migration is still under review.
6. Keep content separate from presentation.
7. Only articles with `status: published` are included in a normal production build. Drafts require the explicit preview command.

## Build

- `npm run build`: create production output in `dist/id`, `dist/en`, and `dist/my`.
- `npm run build:preview`: create review pages in `previews/sites/id`, `previews/sites/en`, and `previews/sites/my`, including drafts and adding `noindex,nofollow`.

The language switcher links to a matching translated article when its translation slug is available. Otherwise, it links to that language's homepage.

## Deployment boundary

The generated folders are not connected to hosting or custom domains by this change. Deployment must be configured separately so each subdomain serves only its matching language folder. Existing Blogger sites remain the publishing source of truth until a migration and redirect plan is explicitly approved.

## Migration stages

- Stage 1: repository foundation and content model.
- Stage 2: inventory current Blogger pages, posts, media, and URLs.
- Stage 3: implement and review localized static previews.
- Stage 4: migrate a small sample and verify rendering, links, SEO, and language switching.
- Stage 5: select hosting, plan redirects, and approve cutover.

No live-site migration or DNS change is included in this repository change.
