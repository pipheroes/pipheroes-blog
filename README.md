# Pipheroes Blog

A multilingual static publishing foundation for the three Pipheroes language sites.

## Language sites

- Indonesian (`id`): https://id.pipheroes.com/
- English (`en`): https://en.pipheroes.com/
- Malay (`my`): https://my.pipheroes.com/

## Repository structure

- `content/{id,en,my}/articles/`: Markdown article sources.\n- `content/{id,en,my}/pages/`: Markdown static pages, generated at `/p/{slug}.html`.
- `config/site-config.json`: single source of truth for the brand, root URL, default language, language names, locales, hosts, flags, and localized homepage text.
- `shared/`: shared presentation assets.
- `scripts/build.js`: static site generator.
- `previews/sites/{id,en,my}/`: review-only localized site previews.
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

The current Blogger sites remain unchanged and are still the publishing source of truth. Hosting, DNS, redirects, and live deployment are intentionally outside this change.

See [the architecture notes](docs/architecture.md) and [content model](docs/content-model.md) for details.
