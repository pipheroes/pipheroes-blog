# Article Publishing

Markdown files are the source of truth. Add each language version under:

- `content/id/articles/`
- `content/en/articles/`
- `content/my/articles/`

Every article must include YAML front matter with `title`, `date`, `slug`, `lang`, and `excerpt`.

Example:

```yaml
---
title: "Halo Dunia"
date: "2025-04-15"
slug: "halo-dunia"
lang: "id"
excerpt: "Artikel percobaan Pipheroes."
---
```

The public article path is generated from the publication date and the language-specific slug:

```text
/2025/04/halo-dunia.html
```

The date uses `YYYY-MM-DD` in Markdown. The URL uses the four-digit year and zero-padded month as `/YYYY/MM/slug.html`. The build never uses the current date to construct article URLs.

Build all languages with `npm run build`, or one language with `npm run build:id`, `npm run build:en`, or `npm run build:my`.

Generated files are written to `dist/{language}/`. Each language output includes dated HTML article pages, `data/latest-articles.json`, and `sitemap.xml`. The current test domains are `idd.pipheroes.com`, `enn.pipheroes.com`, and `myy.pipheroes.com`.

This change validates and builds the dated URL structure. Deployment from the generated language directories to the three language repositories is a separate publishing step.
