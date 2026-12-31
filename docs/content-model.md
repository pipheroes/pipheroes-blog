# Content model

A future page or post should carry language and translation metadata. Example YAML front matter:

```yaml
id: page-start-here-id
translationGroup: start-here
language: id
contentType: page
slug: mulai-di-sini
 title: Mulai di Sini
status: published
canonicalUrl: https://id.pipheroes.com/p/mulai-di-sini.html
translations:
  en: https://en.pipheroes.com/p/start-here.html
  my: https://my.pipheroes.com/p/mula-di-sini.html
```

Remove the accidental leading space before `title` when implementing a parser; this example is illustrative only.

## Rules

- `id` is stable and unique within the repository.
- `translationGroup` identifies equivalent content across languages.
- `language` must match a code in `config/languages.json`.
- Each translation has its own slug and canonical URL.
- Only list a translation when the corresponding page exists and has been verified.
- Dates must use ISO 8601 format and include a timezone when a time is present.
