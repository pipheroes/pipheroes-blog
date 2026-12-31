# Pipheroes Blog

A multilingual static publishing foundation for the three Pipheroes language sites.

## Temporary language sites

- Indonesian (`id`): https://idd.pipheroes.com/
- English (`en`): https://enn.pipheroes.com/
- Malay (`my`): https://myy.pipheroes.com/

These are temporary testing domains. The existing Blogger domains (`id.pipheroes.com`, `en.pipheroes.com`, and `my.pipheroes.com`) remain unchanged until a separately approved migration.

## Repository structure

- `content/{id,en,my}/articles/`: Markdown article sources.
- `content/{id,en,my}/pages/`: Markdown static pages, generated at `/p/{slug}.html`.
- `config/site-config.json`: single source of truth for site and language settings.
- `shared/`: shared presentation assets.
- `scripts/build.js`: static site generator.
- `previews/{id,en,my}/`: article preview pages linked from the root landing page.
- `previews/sites/{id,en,my}/`: generated review-only localized site previews, including drafts and `noindex,nofollow` metadata.
- `dist/{id,en,my}/`: production build output (generated and git-ignored).
- `index.html`: root language selector for `pipheroes.com`.

## Build locally

Requires Node.js 18 or newer. No third-party packages are required.

```sh
npm run build
npm run build:preview
npm test
```

The production build includes only articles marked `status: published`. The preview build includes drafts and adds `noindex,nofollow`.

## GitHub Pages deployment

The `Deploy language sites` workflow publishes the three production folders to separate repositories:

| Source folder | Destination repository | Custom domain |
|---|---|---|
| `dist/id` | `pipheroes/pipheroes-id` | `idd.pipheroes.com` |
| `dist/en` | `pipheroes/pipheroes-en` | `enn.pipheroes.com` |
| `dist/my` | `pipheroes/pipheroes-my` | `myy.pipheroes.com` |

Before enabling deployment, create the three destination repositories, add an Actions secret named `PIPHEROES_DEPLOY_TOKEN` with Contents read/write access to those repositories, and configure GitHub Pages as described in [deployment setup](docs/deployment.md).

The workflow runs on pushes to `main` and can also be started manually. It does not modify DNS or the existing Blogger sites. It will fail until the destination repositories and secret are configured.

See [the architecture notes](docs/architecture.md), [deployment setup](docs/deployment.md), and [content model](docs/content-model.md) for details.
