# Content Inventory

This directory records the existing Blogger content before any migration work begins.

The inventory is a planning record only. Blogger remains the publishing source, and these files do not import, publish, redirect, or modify any Blogger content.

## Files

- `articles.csv`: inventory of blog posts.
- `pages.csv`: inventory of static Blogger pages.

## CSV fields

Both inventory files use the same core metadata:

- `source_language`: one of the language codes defined in `config/site-config.json`: `id`, `en`, or `my`.
- `title`, `slug`, and `source_url`: details copied from the source page. Preserve the complete Blogger URL exactly as it appears in the browser, including its query string when present.
- `translation_group`: a proposed grouping key for pages or posts that may be translations of one another.
- `translation_status`: one of `unverified`, `verified`, or `not_translated`.
- `last_verified_at`: the date the URL and metadata were last checked, in ISO format (`YYYY-MM-DD`). Leave it empty when no check has been performed.
- `notes`: optional context about the entry or verification.

## Translation status and grouping

- `unverified`: the entry or its translation relationship has not yet been checked against the live page. A `translation_group` on an unverified row is only a candidate grouping.
- `verified`: the live pages have been opened and compared, and the entries are confirmed to be equivalent translations. Use the same stable `translation_group` for each verified equivalent across languages.
- `not_translated`: no equivalent translation currently exists. Leave `translation_group` empty.

A candidate group is useful for tracking work, but it is not authoritative. Only rows marked `verified` may be used later to generate language-switcher destinations, canonical relationships, or `hreflang` metadata. Never generate those links or SEO relationships from unverified rows.

## Important rules

- Do not guess URLs, titles, slugs, publication dates, or translation relationships.
- Do not assume translated pages share the same slug.
- Do not mark a translation as verified until the actual live pages have been opened and compared.
- When verifying an entry, check that its URL resolves to the intended page and update `last_verified_at`.
- Avoid duplicate source URLs within the same content type.
- Use UTF-8 when editing these CSV files. Quote CSV fields when they contain commas, quotation marks, or line breaks.
- The sample rows in `pages.csv` are candidate Start Here mappings supplied for this project. Their `start-here` group is provisional because their status is `unverified`; do not treat them as confirmed translations until the live pages have been compared.

## Suggested workflow

1. Inventory all Indonesian posts and pages.
2. Inventory all English posts and pages.
3. Inventory all Malay posts and pages.
4. Add candidate translation groups only where there is a reasonable page match to review.
5. Open and compare candidate pages, then mark confirmed equivalents as `verified` and record the check date.
6. Mark entries with no equivalent translation as `not_translated` and leave their group empty.
7. Review missing translations and verify all URLs before building the site or generating SEO metadata.
