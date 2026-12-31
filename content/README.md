# Content directory

Future migrated content should be organized by language and content type. This directory intentionally contains no copied Blogger articles yet.

Suggested layout:

```text
content/
  id/
    pages/
    posts/
  en/
    pages/
    posts/
  my/
    pages/
    posts/
```

Each content item should include a stable `id`, a `translationGroup`, a `language`, a `slug`, a title, publication metadata, and its body. Slugs may differ between translations. See [the content model](../docs/content-model.md).
