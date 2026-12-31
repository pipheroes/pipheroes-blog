"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "pipheroes-home-feed-"));
const output = path.join(temp, "latest-articles.json");
try {
  execFileSync(process.execPath, [path.join(root, "scripts/build-home-feed.js"), "--output=" + output], { cwd: root });
  let feed = JSON.parse(fs.readFileSync(output, "utf8"));
  assert.deepEqual(feed.articles.map((article) => article.url), [
    "https://enn.pipheroes.com/2025/04/what-is-forex-trading.html",
    "https://idd.pipheroes.com/2025/04/apa-itu-trading-forex.html",
    "https://myy.pipheroes.com/2025/04/apa-itu-trading-forex.html"
  ], "published articles must use dated language-specific URLs");
  const samples = [["id", "halo-dunia", "2026-12-30"], ["en", "hello-world", "2026-12-31"], ["my", "helo-dunia", "2026-12-29"]];
  for (const [language, slug, date] of samples) {
    const file = path.join(root, "content", language, "articles", slug + ".md");
    const source = fs.readFileSync(file, "utf8");
    const updated = source.replace('status: "draft"', 'status: "published"\npublished_at: "' + date + '"');
    assert.notEqual(updated, source, "sample article status must be updated in test fixture");
    const fixtureDir = path.join(temp, "content", language, "articles");
    fs.mkdirSync(fixtureDir, { recursive: true });
    fs.writeFileSync(path.join(fixtureDir, slug + ".md"), updated);
  }
  const fixtureRoot = path.join(temp, "fixture");
  fs.mkdirSync(fixtureRoot, { recursive: true });
  fs.cpSync(path.join(root, "config"), path.join(fixtureRoot, "config"), { recursive: true });
  fs.cpSync(path.join(temp, "content"), path.join(fixtureRoot, "content"), { recursive: true });
  fs.mkdirSync(path.join(fixtureRoot, "scripts"), { recursive: true });
  fs.copyFileSync(path.join(root, "scripts/build-home-feed.js"), path.join(fixtureRoot, "scripts/build-home-feed.js"));
  const fixtureOutput = path.join(temp, "fixture-feed.json");
  execFileSync(process.execPath, [path.join(fixtureRoot, "scripts/build-home-feed.js"), "--output=" + fixtureOutput], { cwd: fixtureRoot });
  feed = JSON.parse(fs.readFileSync(fixtureOutput, "utf8"));
  assert.equal(feed.articles.length, 6);
  assert.deepEqual(feed.articles.slice(0, 3).map((article) => article.language), ["en", "id", "my"]);
  assert.equal(feed.articles[0].url, "https://enn.pipheroes.com/2026/12/31/hello-world.html");
  assert.ok(feed.articles.every((article) => article.title && article.excerpt && article.flag));
  console.log("PASS: homepage feed excludes drafts and lists published articles across all languages.");
} finally { fs.rmSync(temp, { recursive: true, force: true }); }
