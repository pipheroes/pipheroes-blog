# Content model

Each article is stored as a Markdown file under `content/{language}/articles/`. Its front matter must use the field names consumed by the site generator.

Example:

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

Article body in Markdown.
```

## Fields

- `title`: article title shown on the page.
- `slug`: language-specific URL slug; it may differ between translations.
- `language`: must match a language key in `config/site-config.json` and the containing directory.
- `status`: use `draft` or `published`. Only published articles enter a normal production build.
- `translation_group`: shared identifier connecting equivalent articles across languages.
- `translations`: optional map of target language codes to the exact target article slugs.

## Translation rules

- Every translation target must exist.
- A target article must use the same `translation_group`.
- Translation links must be reciprocal.
- An article cannot point to itself as a translation.
- Do not add a translation entry until its corresponding article exists.

## Publishing

Keep new articles as `draft` while they are being reviewed. Change the status to `published` only when the content is ready for production.
