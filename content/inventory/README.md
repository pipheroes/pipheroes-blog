# Content Inventory

This directory records the existing Blogger content before any migration work begins.

The inventory is a planning record only. Blogger remains the publishing source, and these files do not import, publish, redirect, or modify any Blogger content.

## Files

- `articles.csv`: inventory of blog posts.
- `pages.csv`: inventory of static Blogger pages.

## How to add an entry

1. Add one row for each source-language item.
2. Copy the complete, current Blogger URL exactly as it appears in the browser.
3. Use the language codes defined in `config/languages.json`: `id`, `en`, or `my`.
4. Use a stable `translation_group` value only when the equivalent translations have been checked. Use the same value for verified translations across languages.
5. Leave `translation_group` empty when an equivalent translation has not been confirmed.
6. Set `translation_status` to `unverified`, `verified`, or `not_translated`.
7. Record the date the URL and metadata were last checked in ISO format (`YYYY-MM-DD`).

## Important rules

- Do not guess URLs, titles, slugs, publication dates, or translation relationships.
- Do not assume translated pages share the same slug.
- Keep the original Blogger URL unchanged, including its path and query string when present.
- Do not mark a translation as verified until the actual pages have been compared.
- Avoid duplicate source URLs within the same content type.
- Use UTF-8 when editing these CSV files. Quote CSV fields when they contain commas, quotation marks, or line breaks.
- The sample rows in `pages.csv` are the three Start Here pages supplied for this project. Their translation relationship is recorded as a starting mapping and should be checked against the live pages before it is treated as verified.

## Suggested workflow

1. Inventory all Indonesian posts and pages.
2. Inventory all English posts and pages.
3. Inventory all Malay posts and pages.
4. Match translated equivalents using `translation_group`.
5. Review missing translations and verify all URLs before building the site or generating SEO metadata.
