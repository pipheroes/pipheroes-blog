"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const includeDrafts = args.includes("--include-drafts");
const preview = args.includes("--preview");
const outputArg = args.find((arg) => arg.startsWith("--output="));
const outputRoot = path.resolve(root, outputArg ? outputArg.slice(9) : "dist");
const config = JSON.parse(fs.readFileSync(path.join(root, "config/site-config.json"), "utf8"));
const languageCodes = Object.keys(config.languages || {});

function validateSiteConfig() {
  if (!config || typeof config !== "object" || Array.isArray(config)) throw new Error("Site config must be a JSON object.");
  for (const field of ["brand", "rootUrl", "defaultLanguage"]) {
    if (typeof config[field] !== "string" || !config[field].trim()) throw new Error("Site config requires a non-empty " + field + ".");
  }
  let rootUrl;
  try { rootUrl = new URL(config.rootUrl); } catch { throw new Error("Site config rootUrl must be a valid HTTPS URL."); }
  if (rootUrl.protocol !== "https:") throw new Error("Site config rootUrl must use HTTPS.");
  if (!config.languages || typeof config.languages !== "object" || Array.isArray(config.languages) || !languageCodes.length) {
    throw new Error("Site config languages must be a non-empty object.");
  }
  if (!Object.prototype.hasOwnProperty.call(config.languages, config.defaultLanguage)) {
    throw new Error("Default language is not defined in site config: " + config.defaultLanguage);
  }
  for (const [code, language] of Object.entries(config.languages)) {
    if (!/^[a-z]{2}$/.test(code)) throw new Error("Invalid language code in site config: " + code);
    if (!language || typeof language !== "object" || Array.isArray(language)) throw new Error("Invalid language configuration: " + code);
    for (const field of ["name", "nativeName", "host", "locale", "flag", "homeTitle", "emptyMessage", "siteTitle", "siteDescription"]) {
      if (typeof language[field] !== "string" || !language[field].trim()) {
        throw new Error("Language '" + code + "' requires a non-empty " + field + ".");
      }
    }
    let host;
    try { host = new URL(language.host); } catch { throw new Error("Invalid HTTPS host for language '" + code + "'."); }
    if (host.protocol !== "https:" || host.pathname !== "/" || host.search || host.hash) {
      throw new Error("Language host must be an HTTPS origin for '" + code + "'.");
    }
  }
}
validateSiteConfig();


function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function readFrontMatter(source, filePath) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error("Missing front matter: " + filePath);
  const meta = {};
  let currentMap = null;
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([a-z_]+):\s*(.*)$/);
    if (pair) {
      currentMap = null;
      const key = pair[1], value = pair[2].trim();
      if (value) meta[key] = value.replace(/^["']|["']$/g, "");
      else { meta[key] = {}; currentMap = key; }
      continue;
    }
    const nested = line.match(/^\s+([a-z]+):\s*["']?([^"']+)["']?$/);
    if (nested && currentMap) meta[currentMap][nested[1]] = nested[2].trim();
  }
  return { meta, body: match[2].trim() };
}

function safeMarkdownUrl(value) {
  const url = String(value).trim();
  if (!url || /^(javascript|data|vbscript):/i.test(url)) return null;
  if (/^(https?:|mailto:|\/|\.\.?\/|#)/i.test(url)) return url;
  return null;
}

function renderInline(markdown) {
  const inlineHtml = [];
  let text = markdown;

  function preserve(html) {
    const token = "PIPHEROESINLINE" + inlineHtml.length + "TOKEN";
    inlineHtml.push(html);
    return token;
  }

  text = text.replace(/`([^`]+)`/g, (_, code) =>
    preserve("<code>" + escapeHtml(code) + "</code>")
  );
  text = text.replace(/!\[([^\]]*)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)/g, (match, alt, rawUrl, title) => {
    const url = safeMarkdownUrl(rawUrl);
    if (!url) return escapeHtml(alt);
    return preserve(
      '<img src="' + escapeHtml(url) + '" alt="' + escapeHtml(alt) + '"' +
      (title ? ' title="' + escapeHtml(title) + '"' : "") + ' loading="lazy">'
    );
  });
  text = text.replace(/\[([^\]]+)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)/g, (match, label, rawUrl, title) => {
    const url = safeMarkdownUrl(rawUrl);
    if (!url) return escapeHtml(label);
    return preserve(
      '<a href="' + escapeHtml(url) + '"' +
      (/^https?:/i.test(url) ? ' rel="noopener noreferrer"' : "") +
      (title ? ' title="' + escapeHtml(title) + '"' : "") + '>' +
      escapeHtml(label) + '</a>'
    );
  });

  text = escapeHtml(text);
  text = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/_(.+?)_/g, "<em>$1</em>")
    .replace(/~~(.+?)~~/g, "<del>$1</del>");

  return text.replace(/PIPHEROESINLINE(\d+)TOKEN/g, (_, index) => inlineHtml[Number(index)]);
}

function markdownToHtml(markdown, title) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  if (lines[0] && lines[0].trim() === "# " + title) lines.shift();
  const output = [];
  let paragraph = [];
  let listType = null;
  let listItems = [];
  let quoteLines = [];
  let codeLines = [];
  let codeLanguage = "";
  let inCode = false;

  function flushParagraph() {
    if (!paragraph.length) return;
    output.push("<p>" + paragraph.map(renderInline).join("<br>") + "</p>");
    paragraph = [];
  }
  function flushList() {
    if (!listType) return;
    const tag = listType === "ordered" ? "ol" : "ul";
    output.push("<" + tag + ">" + listItems.map((item) => "<li>" + renderInline(item) + "</li>").join("") + "</" + tag + ">");
    listType = null;
    listItems = [];
  }
  function flushQuote() {
    if (!quoteLines.length) return;
    output.push("<blockquote>" + markdownToHtml(quoteLines.join("\n"), "") + "</blockquote>");
    quoteLines = [];
  }
  function flushCode() {
    if (!inCode) return;
    const languageClass = /^[a-z0-9_-]+$/i.test(codeLanguage) ? ' class="language-' + escapeHtml(codeLanguage) + '"' : "";
    output.push("<pre><code" + languageClass + ">" + escapeHtml(codeLines.join("\n")) + "</code></pre>");
    codeLines = [];
    codeLanguage = "";
    inCode = false;
  }
  function flushBlocks() {
    flushParagraph();
    flushList();
    flushQuote();
  }

  for (const line of lines) {
    if (inCode) {
      if (/^\s*```\s*$/.test(line)) flushCode();
      else codeLines.push(line);
      continue;
    }
    const fence = line.match(/^\s*```([a-z0-9_-]*)\s*$/i);
    if (fence) {
      flushBlocks();
      inCode = true;
      codeLanguage = fence[1];
      continue;
    }
    if (!line.trim()) {
      flushBlocks();
      continue;
    }
    if (/^\s*```/.test(line)) {
      flushBlocks();
      inCode = true;
      codeLanguage = "";
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      flushBlocks();
      const level = heading[1].length;
      output.push("<h" + level + ">" + renderInline(heading[2]) + "</h" + level + ">");
      continue;
    }
    if (/^\s*(---+|___+|\*\*\*+)\s*$/.test(line)) {
      flushBlocks();
      output.push("<hr>");
      continue;
    }
    const quote = line.match(/^\s*>\s?(.*)$/);
    if (quote) {
      flushParagraph();
      flushList();
      quoteLines.push(quote[1]);
      continue;
    }
    if (quoteLines.length) flushQuote();
    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      const nextType = unordered ? "unordered" : "ordered";
      if (listType && listType !== nextType) flushList();
      listType = nextType;
      listItems.push((unordered || ordered)[1]);
      continue;
    }
    flushList();
    if (/^\s*</.test(line)) {
      paragraph.push(line);
    } else {
      paragraph.push(line);
    }
  }
  flushBlocks();
  flushCode();
  return output.join("\n");
}
function readAllArticles() {
  const articles = [];
  for (const language of languageCodes) {
    const dir = path.join(root, "content", language, "articles");
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter((name) => name.endsWith(".md"))) {
      const filePath = path.join(dir, file);
      const parsed = readFrontMatter(fs.readFileSync(filePath, "utf8"), filePath);
      const meta = parsed.meta;
      if (meta.language !== language) throw new Error("Language mismatch: " + filePath);
      if (typeof meta.title !== "string" || !meta.title.trim()) throw new Error("Article requires a non-empty title: " + filePath);
      if (typeof meta.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.slug)) {
        throw new Error("Invalid article slug in " + filePath + ": " + meta.slug);
      }
      if (file !== meta.slug + ".md") throw new Error("Article filename must match its slug in " + filePath);
      if (typeof meta.translation_group !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.translation_group)) {
        throw new Error("Article requires a valid translation_group: " + filePath);
      }
      if (!["draft", "published"].includes(meta.status)) throw new Error("Invalid article status in " + filePath + ": " + meta.status);
      const publishedAt = meta.published_at || meta.date;
      if (publishedAt && (!/^\\d{4}-\\d{2}-\\d{2}$/.test(publishedAt) || new Date(publishedAt + "T00:00:00Z").toISOString().slice(0, 10) !== publishedAt)) throw new Error("Invalid published_at date; use YYYY-MM-DD: " + filePath);
      if (parsed.body && typeof parsed.body !== "string") throw new Error("Invalid article body in " + filePath);
      if (meta.translations !== undefined && (!meta.translations || typeof meta.translations !== "object" || Array.isArray(meta.translations))) {
        throw new Error("Article translations must be a language-to-slug map: " + filePath);
      }
      for (const [targetLanguage, targetSlug] of Object.entries(meta.translations || {})) {
        if (!/^[a-z]{2}$/.test(targetLanguage) || typeof targetSlug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(targetSlug)) {
          throw new Error("Invalid translation entry in " + filePath + ": " + targetLanguage);
        }
      }
      articles.push({ ...meta, body: parsed.body, language, source: filePath });
    }
  }
  return articles;
}


function readAllPages() {
  const pages = [];
  for (const language of languageCodes) {
    const dir = path.join(root, "content", language, "pages");
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter((name) => name.endsWith(".md"))) {
      const filePath = path.join(dir, file);
      const parsed = readFrontMatter(fs.readFileSync(filePath, "utf8"), filePath);
      const meta = parsed.meta;
      if (meta.language !== language) throw new Error("Language mismatch: " + filePath);
      if (typeof meta.title !== "string" || !meta.title.trim()) throw new Error("Page requires a non-empty title: " + filePath);
      if (typeof meta.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.slug)) throw new Error("Invalid page slug in " + filePath + ": " + meta.slug);
      if (file !== meta.slug + ".md") throw new Error("Page filename must match its slug in " + filePath);
      if (typeof meta.translation_group !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.translation_group)) throw new Error("Page requires a valid translation_group: " + filePath);
      if (!["draft", "published"].includes(meta.status)) throw new Error("Invalid page status in " + filePath + ": " + meta.status);
      if (meta.translations !== undefined && (!meta.translations || typeof meta.translations !== "object" || Array.isArray(meta.translations))) throw new Error("Page translations must be a language-to-slug map: " + filePath);
      for (const [targetLanguage, targetSlug] of Object.entries(meta.translations || {})) {
        if (!/^[a-z]{2}$/.test(targetLanguage) || typeof targetSlug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(targetSlug)) throw new Error("Invalid translation entry in " + filePath + ": " + targetLanguage);
      }
      pages.push({ ...meta, body: parsed.body, language, source: filePath });
    }
  }
  return pages;
}

function validateTranslations(items, contentType) {
  const byLanguageAndSlug = new Map();
  for (const item of items) {
    const key = item.language + ":" + item.slug;
    if (byLanguageAndSlug.has(key)) throw new Error("Duplicate " + contentType + " slug: " + key);
    byLanguageAndSlug.set(key, item);
  }
  for (const item of items) {
    for (const [language, slug] of Object.entries(item.translations || {})) {
      if (!languageCodes.includes(language)) throw new Error("Unknown translation language '" + language + "' in " + item.source);
      if (language === item.language) throw new Error(contentType + " cannot translate to its own language: " + item.source);
      const target = byLanguageAndSlug.get(language + ":" + slug);
      if (!target) throw new Error("Missing translation target " + language + ":" + slug + " referenced by " + item.source);
      if (target.translation_group !== item.translation_group) throw new Error("Translation group mismatch between " + item.source + " and " + target.source);
      if (!target.translations || target.translations[item.language] !== item.slug) throw new Error("Translation link must be reciprocal between " + item.source + " and " + target.source);
    }
  }
}

function articleUrl(article) {
  const publishedAt = article.published_at || article.date;
  if (!publishedAt) return "/articles/" + encodeURIComponent(article.slug) + ".html";
  return "/" + publishedAt.slice(0, 4) + "/" + publishedAt.slice(5, 7) + "/" + encodeURIComponent(article.slug) + ".html";
}

function pageUrl(page) {
  return "/p/" + encodeURIComponent(page.slug) + ".html";
}

function switcher(currentLanguage, item, availableItems, contentType = "article") {
  return languageCodes.map((code) => {
    const language = config.languages[code];
    const slug = item && item.translations && item.translations[code];
    const target = slug && availableItems.get(code + ":" + slug);
    let href;
    if (preview) {
      if (contentType === "page") {
        href = code === currentLanguage ? encodeURIComponent(item.slug) + ".html"
          : (target ? "../../" + code + "/p/" + encodeURIComponent(target.slug) + ".html" : "../../" + code + "/index.html");
      } else {
        const from = path.posix.join(currentLanguage, item ? path.posix.dirname(articleUrl(item).slice(1)) : "");
        const targetPath = target ? path.posix.join(code, articleUrl(target).slice(1)) : path.posix.join(code, "index.html");
        href = code === currentLanguage && item ? path.posix.basename(articleUrl(item)) : path.posix.relative(from, targetPath);
        if (!href) href = "index.html";
      }
    } else {
      href = language.host + (target ? (contentType === "page" ? pageUrl(target) : articleUrl(target)) : "/");
    }
    return '<a href="' + escapeHtml(href) + '"' + (code === currentLanguage ? ' aria-current="page"' : "") + ' aria-label="' + escapeHtml(language.name) + '">' + language.flag + "</a>";
  }).join("");
}
function pageShell(languageCode, title, description, content, item, availableItems, contentType = "article") {
  const language = config.languages[languageCode], base = language.host;
  const hasItem = Boolean(item);
  const itemPath = item ? (contentType === "page" ? pageUrl(item) : articleUrl(item)).slice(1) : "";
  const assetPrefix = hasItem ? "../".repeat(path.posix.dirname(itemPath).split("/").filter(Boolean).length) : "";
  const css = assetPrefix + "assets/site.css";
  const js = assetPrefix + "assets/language-switcher.js";
  const itemUrl = item ? (contentType === "page" ? pageUrl(item) : articleUrl(item)) : "/";
  const canonical = preview ? "" : '<link rel="canonical" href="' + base + itemUrl + '">';
  const robots = preview ? '<meta name="robots" content="noindex,nofollow">' : "";
  const alternates = preview || !item ? "" : languageCodes.map((code) => {
    const slug = item.translations && item.translations[code];
    const target = slug && availableItems.get(code + ":" + slug);
    return target ? '<link rel="alternate" hreflang="' + config.languages[code].locale + '" href="' + config.languages[code].host + (contentType === "page" ? pageUrl(target) : articleUrl(target)) + '">' : "";
  }).join("");
  const homeHref = preview ? (hasItem ? assetPrefix + "index.html" : "index.html") : base + "/";
  const seoTitle = item ? title + " | " + language.siteTitle : language.siteTitle;
  const seoDescription = item ? description : language.siteDescription;
  return '<!doctype html>\n<html lang="' + language.locale + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + escapeHtml(seoTitle) + '</title><meta name="description" content="' + escapeHtml(seoDescription) + '"><meta property="og:type" content="website"><meta property="og:site_name" content="' + escapeHtml(language.siteTitle) + '"><meta property="og:title" content="' + escapeHtml(seoTitle) + '"><meta property="og:description" content="' + escapeHtml(seoDescription) + '"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="' + escapeHtml(seoTitle) + '"><meta name="twitter:description" content="' + escapeHtml(seoDescription) + '">' + robots + canonical + alternates + '<link rel="stylesheet" href="' + css + '"></head><body><div class="site-shell"><header class="site-header"><a class="brand" href="' + homeHref + '">' + escapeHtml(language.siteTitle) + '</a><nav class="language-switcher" data-language-switcher aria-label="Language">' + switcher(languageCode, item, availableItems, contentType) + '</nav></header>' + content + '<footer class="site-footer">© ' + new Date().getFullYear() + ' Pipheroes</footer></div><script src="' + js + '" defer></script></body></html>';
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content + "\n");
}

function build() {
  const allArticles = readAllArticles();
  const allPages = readAllPages();
  validateTranslations(allArticles, "article");
  validateTranslations(allPages, "page");
  const articles = allArticles.filter((article) => article.status === "published" || (includeDrafts && article.status === "draft"));
  const pages = allPages.filter((page) => page.status === "published" || (includeDrafts && page.status === "draft"));
  const availableArticles = new Map(articles.map((article) => [article.language + ":" + article.slug, article]));
  const availablePages = new Map(pages.map((page) => [page.language + ":" + page.slug, page]));
  for (const code of languageCodes) {
    const language = config.languages[code];
    const localArticles = articles.filter((article) => article.language === code);
    const siteDir = path.join(outputRoot, code);
    fs.rmSync(siteDir, { recursive: true, force: true });
    fs.mkdirSync(path.join(siteDir, "assets"), { recursive: true });
    fs.copyFileSync(path.join(root, "shared/css/site.css"), path.join(siteDir, "assets/site.css"));
    fs.copyFileSync(path.join(root, "shared/js/language-switcher.js"), path.join(siteDir, "assets/language-switcher.js"));
    const cards = localArticles.length
      ? localArticles.map((article) => '<a class="article-card" href="' + articleUrl(article).slice(1) + '"><h2>' + escapeHtml(article.title) + '</h2><p>' + escapeHtml(article.body.replace(/[#*\n]/g, " ").slice(0, 180)) + '</p></a>').join("")
      : '<p class="empty-state">' + escapeHtml(language.emptyMessage) + "</p>";
    const localPages = pages.filter((page) => page.language === code);
    const pageLinks = localPages.map((page) => '<a class="article-card" href="p/' + encodeURIComponent(page.slug) + '.html"><h2>' + escapeHtml(page.title) + '</h2></a>').join("");
    const home = '<main><section class="intro"><span class="eyebrow">' + escapeHtml(language.name) + '</span><h1>' + escapeHtml(language.siteTitle) + '</h1><p>' + escapeHtml(language.siteDescription) + '</p></section><section class="article-list" aria-label="' + escapeHtml(language.homeTitle) + '">' + pageLinks + cards + '</section></main>';
    writeFile(path.join(siteDir, "index.html"), pageShell(code, language.homeTitle, language.name + " articles and pages from Pipheroes.", home, null, availableArticles));
    for (const page of localPages) {
      const body = '<main class="article"><a class="back-link" href="../index.html">← ' + escapeHtml(language.homeTitle) + '</a><span class="eyebrow">' + escapeHtml(language.name) + '</span><h1>' + escapeHtml(page.title) + '</h1><div class="article-body">' + markdownToHtml(page.body, page.title) + '</div></main>';
      writeFile(path.join(siteDir, "p", page.slug + ".html"), pageShell(code, page.title, page.title + " — Pipheroes", body, page, availablePages, "page"));
    }
    for (const article of localArticles) {
      const backHref = "../".repeat(path.posix.dirname(articleUrl(article).slice(1)).split("/").filter(Boolean).length) + "index.html";
      const body = '<main class="article"><a class="back-link" href="' + backHref + '">← ' + escapeHtml(language.homeTitle) + '</a><span class="eyebrow">' + escapeHtml(language.name) + '</span><h1>' + escapeHtml(article.title) + '</h1><div class="article-body">' + markdownToHtml(article.body, article.title) + '</div></main>';
      writeFile(path.join(siteDir, articleUrl(article).slice(1)), pageShell(code, article.title, article.title + " — Pipheroes", body, article, availableArticles));
    }
  }
  console.log("Built " + languageCodes.length + " language sites in " + path.relative(root, outputRoot) + " (" + articles.length + " articles, " + pages.length + " pages).");
}
build();
