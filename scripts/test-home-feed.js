"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "pipheroes-home-feed-"));

function buildFeed(projectRoot, outputPath) {
  execFileSync(
    process.execPath,
    [path.join(projectRoot, "scripts/build-home-feed.js"), "--output=" + outputPath],
    { cwd: projectRoot }
  );
  return JSON.parse(fs.readFileSync(outputPath, "utf8"));
}

try {
  const publishedOutput = path.join(temp, "published-feed.json");
  const publishedFeed = buildFeed(root, publishedOutput);
  assert.deepEqual(
    publishedFeed.articles.map((article) => article.language),
    ["en", "id", "my"],
    "published sample articles must appear in the homepage feed"
  );
  assert.ok(
    publishedFeed.articles.every((article) => article.status === "published"),
    "the homepage feed must contain published articles only"
  );
  assert.equal(
    publishedFeed.articles[0].url,
    "https://enn.pipheroes.com/articles/hello-world.html"
  );
  assert.ok(
    publishedFeed.articles.every((article) => article.title && article.excerpt && article.flag)
  );

  const fixtureRoot = path.join(temp, "draft-fixture");
  fs.mkdirSync(path.join(fixtureRoot, "scripts"), { recursive: true });
  fs.cpSync(path.join(root, "config"), path.join(fixtureRoot, "config"), { recursive: true });
  fs.mkdirSync(path.join(fixtureRoot, "content"), { recursive: true });

  const samples = [
    ["id", "halo-dunia"],
    ["en", "hello-world"],
    ["my", "helo-dunia"]
  ];
  for (const [language, slug] of samples) {
    const sourcePath = path.join(root, "content", language, "articles", slug + ".md");
    const source = fs.readFileSync(sourcePath, "utf8");
    const draft = source.replace('status: "published"', 'status: "draft"');
    assert.notEqual(draft, source, "published sample must be converted to draft in the test fixture");
    const fixtureDirectory = path.join(fixtureRoot, "content", language, "articles");
    fs.mkdirSync(fixtureDirectory, { recursive: true });
    fs.writeFileSync(path.join(fixtureDirectory, slug + ".md"), draft);
  }

  fs.copyFileSync(
    path.join(root, "scripts/build-home-feed.js"),
    path.join(fixtureRoot, "scripts/build-home-feed.js")
  );
  const draftOutput = path.join(temp, "draft-feed.json");
  const draftFeed = buildFeed(fixtureRoot, draftOutput);
  assert.deepEqual(draftFeed.articles, [], "draft articles must not appear in the public homepage feed");

  console.log("PASS: homepage feed includes published articles across all languages and excludes drafts.");
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
