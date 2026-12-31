# Architecture

## Goal

Prepare a maintainable foundation for the three existing Pipheroes language sites without moving or changing the live Blogger sites yet.

## Language sites

| Language | Code | Current site |
|---|---|---|
| Indonesian | `id` | https://id.pipheroes.com/ |
| English | `en` | https://en.pipheroes.com/ |
| Malay | `my` | https://my.pipheroes.com/ |

## Principles

1. Keep each language explicit in metadata and URLs.
2. Connect translations through a shared translation group ID; never assume translated slugs are identical.
3. Preserve each existing Blogger URL during any future migration unless a reviewed redirect plan exists.
4. Generate canonical and alternate-language (`hreflang`) metadata from verified page relationships.
5. Do not publish placeholder pages or switch DNS while migration is still under review.
6. Keep content separate from presentation so a static site generator can be selected later.

## Suggested URL model

Use one language per host, matching the current sites. A page record stores its language and canonical URL. Equivalent translations share a `translationGroup` value and have independent slugs and URLs.

## Migration stages

- Stage 1: repository foundation and content model.
- Stage 2: inventory current Blogger pages, posts, media, and URLs.
- Stage 3: choose the publishing/build approach and implement a local preview.
- Stage 4: migrate a small sample and verify rendering, links, SEO, and language switching.
- Stage 5: migrate the remaining content and plan redirects/cutover.

No stage beyond the repository foundation is implied by merging this pull request.
