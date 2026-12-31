"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const outputArg = args.find((arg) => arg.startsWith("--output="));
const outputPath = path.resolve(root, outputArg ? outputArg.slice(9) : "data/latest-articles.json");
const config = JSON.parse(fs.readFileSync(path.join(root, "config/site-config.json"), "utf8"));
function readArticle(filePath, languageCode) {
  const source = fs.readFileSync(filePath, "utf8");
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error("Missing front matter: " + filePath);
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([a-z_]+):\s*(.*)$/);
    if (pair) meta[pair[1]] = pair[2].trim().replace(/^["']|["']$/g, "");
  }
  if (meta.language !== languageCode) throw new Error("Language mismatch: " + filePath);
  if (!["draft", "published"].includes(meta.status)) throw new Error("Invalid article status: " + filePath);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.slug || "")) throw new Error("Invalid article slug: " + filePath);
  if (path.basename(filePath) !== meta.slug + ".md") throw new Error("Article filename does not match slug: " + filePath);
  if (!meta.title) throw new Error("Article title is required: " + filePath);
  const publishedAt = meta.published_at || meta.date || "";
  if (publishedAt && (!/^\\d{4}-\\d{2}-\\d{2}$/.test(publishedAt) || new Date(publishedAt + "T00:00:00Z").toISOString().slice(0, 10) !== publishedAt)) throw new Error("published_at must use a valid YYYY-MM-DD date: " + filePath);
  if (meta.status === "published" && publishedAt && !/^\d{4}-\d{2}-\d{2}$/.test(publishedAt)) throw new Error("published_at must use YYYY-MM-DD: " + filePath);
  const excerpt = match[2].replace(/^---[\s\S]*?---\s*/, "").replace(/^#{1,6}\s+/gm, "").replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[\x60*_~>#]/g, "").replace(/\s+/g, " ").trim().slice(0, 180);
  const language = config.languages[languageCode];
  const host = new URL(language.host);
  if (host.protocol !== "https:") throw new Error("Language host must use HTTPS: " + languageCode);
  const articlePath = publishedAt ? "/" + publishedAt.slice(0, 4) + "/" + publishedAt.slice(5, 7) + "/" + encodeURIComponent(meta.slug) + ".html" : "/articles/" + encodeURIComponent(meta.slug) + ".html";
  return { title: meta.title, slug: meta.slug, language: languageCode, languageName: language.name, flag: language.flag, excerpt, publishedAt, status: meta.status, url: host.origin + articlePath };
}
function buildFeed() {
  const articles = [];
  for (const languageCode of Object.keys(config.languages)) {
    const directory = path.join(root, "content", languageCode, "articles");
    if (!fs.existsSync(directory)) continue;
    for (const file of fs.readdirSync(directory).filter((name) => name.endsWith(".md")).sort()) {
      const article = readArticle(path.join(directory, file), languageCode);
      if (article.status === "published") articles.push(article);
    }
  }
  articles.sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || "") || a.language.localeCompare(b.language) || a.slug.localeCompare(b.slug));
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify({ articles: articles.slice(0, 6) }, null, 2) + "\n");
  console.log("Generated homepage feed with " + Math.min(articles.length, 6) + " published articles.");
}
buildFeed();
