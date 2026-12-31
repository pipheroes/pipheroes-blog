import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { getArticlePath } from "./article-url.js";

const ROOT = process.cwd();
const CONTENT_ROOT = path.join(ROOT, "content");
const OUTPUT_ROOT = path.join(ROOT, "dist");
const LANGUAGES = ["id", "en", "my"];
const SITE_ORIGINS = {
  id: "https://idd.pipheroes.com",
  en: "https://enn.pipheroes.com",
  my: "https://myy.pipheroes.com"
};
const LANGUAGE_NAMES = { id: "Indonesia", en: "English", my: "Melayu" };
const LANGUAGE_LABELS = {
  id: { readMore: "Baca selengkapnya", home: "Beranda" },
  en: { readMore: "Read more", home: "Home" },
  my: { readMore: "Baca selanjutnya", home: "Laman utama" }
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function parseArguments(argv) {
  const index = argv.indexOf("--lang");
  if (index === -1) return LANGUAGES;
  const language = argv[index + 1];
  if (!LANGUAGES.includes(language)) {
    throw new Error(`Unsupported language: ${language ?? ""}`);
  }
  return [language];
}

async function findMarkdownFiles(directory) {
  let entries;
  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }

  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await findMarkdownFiles(fullPath));
    else if (entry.isFile() && entry.name.endsWith(".md")) files.push(fullPath);
  }
  return files;
}

function validateArticle(data, filePath, expectedLanguage) {
  const required = ["title", "date", "slug", "lang", "excerpt"];
  for (const field of required) {
    if (!data[field]) throw new Error(`${filePath}: missing required metadata "${field}".`);
  }
  if (data.lang !== expectedLanguage) {
    throw new Error(`${filePath}: language must be "${expectedLanguage}".`);
  }
  getArticlePath(data.date, data.slug);
}

function renderArticle(article, html, canonicalUrl) {
  const title = escapeHtml(article.title);
  const description = escapeHtml(article.description || article.excerpt);
  const date = escapeHtml(article.date);
  const lang = article.lang === "my" ? "ms" : article.lang;
  const homeLabel = LANGUAGE_LABELS[article.lang].home;

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${description}">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <title>${title} | Pipheroes</title>
  <style>
    :root { color-scheme: dark; --bg: #0d1522; --surface: #141f30; --text: #f3f6fb; --muted: #a5b2c5; --accent: #8bd3c7; --line: #2a3a50; }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--text); font: 17px/1.75 system-ui, sans-serif; }
    header, main, footer { width: min(760px, calc(100% - 36px)); margin: 0 auto; }
    header { padding: 28px 0; border-bottom: 1px solid var(--line); }
    header a, footer a { color: var(--accent); text-decoration: none; font-weight: 700; }
    main { padding: 54px 0 72px; }
    h1 { font-size: clamp(2rem, 6vw, 3.4rem); line-height: 1.12; letter-spacing: -.04em; }
    time { color: var(--muted); font-size: .9rem; }
    .article-content { margin-top: 36px; }
    .article-content a { color: var(--accent); }
    .article-content img { max-width: 100%; height: auto; }
    footer { padding: 24px 0 36px; border-top: 1px solid var(--line); color: var(--muted); font-size: .9rem; }
  </style>
</head>
<body>
  <header><a href="/">Pipheroes</a></header>
  <main>
    <article>
      <h1>${title}</h1>
      <time datetime="${date}">${date}</time>
      <div class="article-content">${html}</div>
    </article>
  </main>
  <footer><a href="/">${homeLabel}</a> · Pipheroes</footer>
</body>
</html>
`;
}

function renderHomepage(language, articles) {
  const labels = {
    id: { title: "Artikel terbaru", description: "Cerita, wawasan, dan ide dari Pipheroes.", empty: "Belum ada artikel yang diterbitkan.", readMore: "Baca selengkapnya" },
    en: { title: "Latest articles", description: "Stories, insights, and ideas from Pipheroes.", empty: "No articles have been published yet.", readMore: "Read more" },
    my: { title: "Artikel terkini", description: "Cerita, pandangan, dan idea daripada Pipheroes.", empty: "Belum ada artikel diterbitkan.", readMore: "Baca selanjutnya" }
  }[language];
  const lang = language === "my" ? "ms" : language;
  const canonicalUrl = SITE_ORIGINS[language] + "/";
  const articleList = articles.length
    ? articles.map((article) => `<article class="article-card">
      <time datetime="${escapeHtml(article.publishedAt)}">${escapeHtml(article.publishedAt)}</time>
      <h2><a href="${escapeHtml(article.url)}">${escapeHtml(article.title)}</a></h2>
      <p>${escapeHtml(article.excerpt)}</p>
      <a class="read-more" href="${escapeHtml(article.url)}">${labels.readMore} →</a>
    </article>`).join("\\n")
    : `<p class="empty-state">${labels.empty}</p>`;

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(labels.description)}">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="Pipheroes | ${escapeHtml(labels.title)}">
  <meta property="og:description" content="${escapeHtml(labels.description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <title>Pipheroes | ${escapeHtml(labels.title)}</title>
  <style>
    :root { color-scheme: dark; --bg: #0d1522; --surface: #141f30; --text: #f3f6fb; --muted: #a5b2c5; --accent: #8bd3c7; --line: #2a3a50; }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--text); font: 17px/1.7 system-ui, sans-serif; }
    header, main, footer { width: min(900px, calc(100% - 36px)); margin: 0 auto; }
    header { padding: 28px 0; border-bottom: 1px solid var(--line); }
    header a, footer a { color: var(--accent); text-decoration: none; font-weight: 700; }
    main { padding: 54px 0 72px; }
    h1 { font-size: clamp(2rem, 6vw, 3.2rem); line-height: 1.12; letter-spacing: -.04em; margin: 0 0 12px; }
    .intro { color: var(--muted); margin: 0 0 38px; }
    .article-list { display: grid; gap: 18px; }
    .article-card { background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 24px; }
    time { color: var(--muted); font-size: .88rem; }
    h2 { margin: 8px 0; font-size: clamp(1.25rem, 4vw, 1.7rem); line-height: 1.3; }
    h2 a { color: var(--text); text-decoration: none; }
    .article-card p { color: var(--muted); margin: 8px 0 14px; }
    .read-more { color: var(--accent); text-decoration: none; font-weight: 700; }
    .empty-state { color: var(--muted); }
    footer { padding: 24px 0 36px; border-top: 1px solid var(--line); color: var(--muted); font-size: .9rem; }
  </style>
</head>
<body>
  <header><a href="/">Pipheroes</a></header>
  <main>
    <h1>${escapeHtml(labels.title)}</h1>
    <p class="intro">${escapeHtml(labels.description)}</p>
    <section class="article-list" aria-label="${escapeHtml(labels.title)}">${articleList}</section>
  </main>
  <footer>Pipheroes</footer>
</body>
</html>
`;
}

async function buildLanguage(language) {
  const sourceDirectory = path.join(CONTENT_ROOT, language, "articles");
  const files = (await findMarkdownFiles(sourceDirectory)).sort();
  const outputDirectory = path.join(OUTPUT_ROOT, language);
  const articles = [];

  for (const filePath of files) {
    const source = await fs.readFile(filePath, "utf8");
    const parsed = matter(source);
    validateArticle(parsed.data, path.relative(ROOT, filePath), language);

    const relativeUrl = getArticlePath(parsed.data.date, parsed.data.slug);
    const outputPath = path.join(outputDirectory, parsed.data.date.slice(0, 4), parsed.data.date.slice(5, 7), `${parsed.data.slug}.html`);
    const canonicalUrl = new URL(relativeUrl, SITE_ORIGINS[language]).toString();
    const html = marked.parse(parsed.content, { gfm: true, breaks: false });

    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, renderArticle(parsed.data, html, canonicalUrl), "utf8");

    articles.push({
      title: parsed.data.title,
      excerpt: parsed.data.excerpt,
      language,
      languageName: LANGUAGE_NAMES[language],
      publishedAt: parsed.data.date,
      slug: parsed.data.slug,
      url: relativeUrl
    });
  }

  articles.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.title.localeCompare(b.title));

  const dataDirectory = path.join(outputDirectory, "data");
  await fs.mkdir(dataDirectory, { recursive: true });
  await fs.writeFile(
    path.join(dataDirectory, "latest-articles.json"),
    JSON.stringify({ language, articles }, null, 2) + "\n",
    "utf8"
  );

  await fs.writeFile(
    path.join(outputDirectory, "index.html"),
    renderHomepage(language, articles),
    "utf8"
  );

  const sitemapEntries = articles.map((article) => {
    const location = new URL(article.url, SITE_ORIGINS[language]).toString();
    return `  <url><loc>${escapeHtml(location)}</loc><lastmod>${article.publishedAt}</lastmod></url>`;
  });
  sitemapEntries.unshift(`  <url><loc>${escapeHtml(SITE_ORIGINS[language] + "/")}</loc></url>`);\n  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join("\n")}\n</urlset>\n`;
  await fs.writeFile(path.join(outputDirectory, "sitemap.xml"), sitemap, "utf8");

  return { language, articleCount: articles.length };
}

async function main() {
  const languages = parseArguments(process.argv.slice(2));
  const results = [];
  for (const language of languages) results.push(await buildLanguage(language));
  for (const result of results) {
    process.stdout.write(`Built ${result.articleCount} ${result.language} article(s).\n`);
  }
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
