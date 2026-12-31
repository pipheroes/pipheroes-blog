# Content model

Pipheroes supports two content types: **articles** and **pages**.

- Articles are stored under `content/{language}/articles/`.
- Static pages are stored under `content/{language}/pages/` and generated at `/p/{slug}.html`.

Each Markdown file uses front matter:

```yaml
---
title: "Mulai di Sini"
slug: "mulai-di-sini"
language: "id"
status: "draft"
translation_group: "start-here"
translations:
  en: "start-here"
  my: "mula-di-sini"
---

Page or article body in Markdown.
```

## Fields

- `title`: title shown on the page.
- `slug`: language-specific URL slug; it may differ between translations.
- `language`: must match a language key in `config/site-config.json` and the containing directory.
- `status`: use `draft` or `published`. Only published content enters a normal production build.
- `translation_group`: shared identifier connecting equivalent content across languages.
- `translations`: optional map of target language codes to the exact target slugs.

## Translation rules

- Every translation target must exist within the same content type.
- A target must use the same `translation_group`.
- Translation links must be reciprocal.
- Content cannot point to itself as a translation.
- Do not add a translation entry until its corresponding translation exists.

## Publishing

Keep new content as `draft` while it is being reviewed. Change the status to `published` only when it is ready for production.
