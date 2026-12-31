"use strict";

const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "pipheroes-build-"));

function build(projectRoot, output, includeDrafts) {
  const args = [path.join(projectRoot, "scripts/build.js"), "--output=" + output];
  if (includeDrafts) args.push("--include-drafts", "--preview");
  execFileSync(process.execPath, args, { cwd: projectRoot, stdio: "pipe" });
}

function read(relativePath) {
  return fs.readFileSync(path.join(tempRoot, relativePath), "utf8");
}

function assertHtmlDocument(html, label) {
  assert.ok(html.startsWith("<!doctype html>\n<html "), label + " must start with a valid HTML doctype and newline");
  assert.ok(!html.startsWith("<!doctype html>\\n"), label + " must not contain a literal \\n sequence");
}

function copyFixture(destination) {
  for (const name of ["config", "content", "scripts", "shared"]) {
    fs.cpSync(path.join(root, name), path.join(destination, name), { recursive: true });
  }
}

try {
  build(root, path.join(tempRoot, "production"), false);
  build(root, path.join(tempRoot, "preview"), true);

  const branding = {
    id: { title: "Pipheroes | Rebate Trading", description: "Dapatkan cashback dari aktivitas trading Anda melalui Program Rebate Pipheroes" },
    en: { title: "Pipheroes | Trading Rebates", description: "Earn cashback from your trading activity through the Pipheroes Rebate Program." },
    my: { title: "Pipheroes | Rebat Trading", description: "Dapatkan pulangan tunai daripada aktiviti trading anda melalui Program Rebat Pipheroes." }
  };

  const expected = {
    id: { slug: "halo-dunia", title: "Halo Dunia", forbidden: ["Hello World", "Helo Dunia"], links: ["../../en/articles/hello-world.html", "../../my/articles/helo-dunia.html"] },
    en: { slug: "hello-world", title: "Hello World", forbidden: ["Halo Dunia", "Helo Dunia"], links: ["../../id/articles/halo-dunia.html", "../../my/articles/helo-dunia.html"] },
    my: { slug: "helo-dunia", title: "Helo Dunia", forbidden: ["Halo Dunia", "Hello World"], links: ["../../id/articles/halo-dunia.html", "../../en/articles/hello-world.html"] }
  };

  for (const [language, article] of Object.entries(expected)) {
    const home = read("preview/" + language + "/index.html");
    const page = read("preview/" + language + "/articles/" + article.slug + ".html");
    assertHtmlDocument(home, language + " homepage");
    assertHtmlDocument(page, language + " article");
    assert.ok(home.includes("<title>" + branding[language].title + "</title>"), language + " homepage SEO title missing");
    assert.ok(home.includes('<meta name="description" content="' + branding[language].description + '">'), language + " meta description missing");
    assert.ok(home.includes('<meta property="og:description" content="' + branding[language].description + '">'), language + " Open Graph description missing");
    assert.ok(home.includes("<h1>" + branding[language].title + "</h1>"), language + " homepage brand title missing");
    assert.match(home, /noindex,nofollow/, language + " preview homepage must not be indexed");
    assert.match(page, /noindex,nofollow/, language + " preview article must not be indexed");
    assert.ok(page.includes("<h1>" + article.title + "</h1>"), language + " article title missing");
    const articleDescription = article.title + " — Pipheroes";
    assert.ok(page.includes('<meta name="description" content="' + articleDescription + '">'), language + " article meta description missing");
    assert.ok(page.includes('<meta property="og:description" content="' + articleDescription + '">'), language + " article Open Graph description missing");
    assert.ok(page.includes('<meta name="twitter:description" content="' + articleDescription + '">'), language + " article Twitter description missing");
    for (const foreignTitle of article.forbidden) {
      assert.ok(!home.includes(foreignTitle), language + " homepage contains " + foreignTitle);
      assert.ok(!page.includes(foreignTitle), language + " article contains " + foreignTitle);
    }
    for (const link of article.links) assert.ok(page.includes('href="' + link + '"'), language + " translation link missing: " + link);
    assert.ok(fs.existsSync(path.join(tempRoot, "production", language, "index.html")));
    const productionHome = read("production/" + language + "/index.html");
    const sourceArticle = fs.readFileSync(path.join(root, "content", language, "articles", article.slug + ".md"), "utf8");
    const isPublished = /^status:\s*["']published["']\s*$/m.test(sourceArticle);
    const productionArticlePath = path.join(tempRoot, "production", language, "articles", article.slug + ".html");
    if (isPublished) {
      assert.ok(productionHome.includes(article.title), language + " published article missing from production");
      assert.ok(fs.existsSync(productionArticlePath), language + " published article page missing from production");
    } else {
      assert.ok(!productionHome.includes(article.title), language + " draft leaked into production");
      assert.ok(!fs.existsSync(productionArticlePath), language + " draft article page leaked into production");
    }
  }

  const datedArticles = {
    id: { slug: "apa-itu-trading-forex", path: "2025/04/apa-itu-trading-forex.html", title: "Apa Itu Trading Forex", links: ["../../../../en/2025/04/what-is-forex-trading.html", "../../../../my/2025/04/apa-itu-trading-forex.html"] },
    en: { slug: "what-is-forex-trading", path: "2025/04/what-is-forex-trading.html", title: "What Is Forex Trading", links: ["../../../../id/2025/04/apa-itu-trading-forex.html", "../../../../my/2025/04/apa-itu-trading-forex.html"] },
    my: { slug: "apa-itu-trading-forex", path: "2025/04/apa-itu-trading-forex.html", title: "Apa Itu Trading Forex", links: ["../../../../id/2025/04/apa-itu-trading-forex.html", "../../../../en/2025/04/what-is-forex-trading.html"] }
  };
  for (const [language, article] of Object.entries(datedArticles)) {
    const productionPath = path.join(tempRoot, "production", language, article.path);
    const previewPath = path.join(tempRoot, "preview", language, article.path);
    assert.ok(fs.existsSync(productionPath), language + " dated article must be generated in production");
    assert.ok(fs.existsSync(previewPath), language + " dated article must be generated in preview");
    const html = fs.readFileSync(previewPath, "utf8");
    assert.ok(html.includes("<h1>" + article.title + "</h1>"), language + " dated article title missing");
    assert.ok(html.includes("../../assets/site.css"), language + " dated article stylesheet path missing");
    for (const link of article.links) assert.ok(html.includes('href="' + link + '"'), language + " dated article translation link missing: " + link);
    const host = ({ id: "idd", en: "enn", my: "myy" })[language];
    assert.ok(fs.readFileSync(productionPath, "utf8").includes('rel="canonical" href="https://' + host + '.pipheroes.com/2025/04/' + article.slug + '.html"'));
  }

  for (const language of ["id", "en", "my"]) {
    const slug = { id: "mulai-di-sini", en: "start-here", my: "mula-di-sini" }[language];
    const page = read("preview/" + language + "/p/" + slug + ".html");
    assertHtmlDocument(page, language + " static page");
    assert.ok(read("preview/" + language + "/index.html").includes('href="p/' + slug + '.html"'), language + " homepage must link to its static page");
    for (const targetLanguage of ["id", "en", "my"].filter((code) => code !== language)) {
      const targetSlug = { id: "mulai-di-sini", en: "start-here", my: "mula-di-sini" }[targetLanguage];
      assert.ok(page.includes('href="../../' + targetLanguage + '/p/' + targetSlug + '.html"'), language + " page translation link missing for " + targetLanguage);
    }
    assert.match(page, /noindex,nofollow/, language + " preview page must not be indexed");
    assert.ok(page.includes("<h1>" + ({ id: "Mulai di Sini", en: "Start Here", my: "Mula di Sini" })[language] + "</h1>"), language + " page title missing");
    assert.ok(page.includes("Pipheroes"), language + " page body missing");
    assert.ok(!fs.existsSync(path.join(tempRoot, "production", language, "p", slug + ".html")), language + " draft page leaked into production");
  }

  const invalidRoot = path.join(tempRoot, "invalid-fixture");
  fs.mkdirSync(invalidRoot, { recursive: true });
  copyFixture(invalidRoot);
  const idPath = path.join(invalidRoot, "content/id/articles/halo-dunia.md");
  fs.writeFileSync(idPath, fs.readFileSync(idPath, "utf8").replace('en: "hello-world"', 'en: "missing-translation"'));
  const invalidBuild = spawnSync(process.execPath, [path.join(invalidRoot, "scripts/build.js"), "--output=" + path.join(tempRoot, "invalid-output"), "--include-drafts", "--preview"], { cwd: invalidRoot, encoding: "utf8" });
  assert.notEqual(invalidBuild.status, 0, "build must reject missing translation targets");
  assert.match(invalidBuild.stderr, /Missing translation target/, "missing translation error should be clear");


  function expectBuildFailure(name, mutate, expectedMessage) {
    const fixture = path.join(tempRoot, name);
    fs.mkdirSync(fixture, { recursive: true });
    copyFixture(fixture);
    mutate(fixture);
    const result = spawnSync(process.execPath, [path.join(fixture, "scripts/build.js"), "--output=" + path.join(tempRoot, name + "-output"), "--include-drafts", "--preview"], { cwd: fixture, encoding: "utf8" });
    assert.notEqual(result.status, 0, name + " must fail validation");
    assert.match(result.stderr, expectedMessage, name + " should report a clear validation error");
  }

  expectBuildFailure("invalid-slug-fixture", (fixture) => {
    const article = path.join(fixture, "content/id/articles/halo-dunia.md");
    fs.writeFileSync(article, fs.readFileSync(article, "utf8").replace('slug: "halo-dunia"', 'slug: "../outside"'));
  }, /Invalid article slug/);

  expectBuildFailure("invalid-filename-fixture", (fixture) => {
    const article = path.join(fixture, "content/id/articles/halo-dunia.md");
    fs.renameSync(article, path.join(fixture, "content/id/articles/renamed.md"));
  }, /filename must match its slug/);

  expectBuildFailure("invalid-config-fixture", (fixture) => {
    const configPath = path.join(fixture, "config/site-config.json");
    const siteConfig = JSON.parse(fs.readFileSync(configPath, "utf8"));
    siteConfig.defaultLanguage = "fr";
    fs.writeFileSync(configPath, JSON.stringify(siteConfig, null, 2));
  }, /Default language is not defined/);

  expectBuildFailure("invalid-host-fixture", (fixture) => {
    const configPath = path.join(fixture, "config/site-config.json");
    const siteConfig = JSON.parse(fs.readFileSync(configPath, "utf8"));
    siteConfig.languages.id.host = "http://id.pipheroes.com";
    fs.writeFileSync(configPath, JSON.stringify(siteConfig, null, 2));
  }, /must be an HTTPS origin/);

  const markdownRoot = path.join(tempRoot, "markdown-fixture");
  fs.mkdirSync(markdownRoot, { recursive: true });
  copyFixture(markdownRoot);
  const markdownArticle = path.join(markdownRoot, "content/id/articles/halo-dunia.md");
  const originalArticle = fs.readFileSync(markdownArticle, "utf8");
  const frontMatterEnd = originalArticle.indexOf("\n---\n", 4) + 5;
  const richBody = [
    "# Halo Dunia",
    "",
    "A **bold** and *italic* sentence with `inline code` and ~~deleted~~ text.",
    "",
    "[Official site](https://example.com) and [unsafe](javascript:alert(1)).",
    "",
    "![Pipheroes logo](../images/logo.png \"Logo\")",
    "",
    "- First item",
    "- Second item",
    "",
    "1. First ordered item",
    "2. Second ordered item",
    "",
    "> A quoted sentence.",
    "",
    "```js",
    "const safe = \"<script>alert(1)</script>\";",
    "```",
    "",
    "---"
  ].join("\n");
  fs.writeFileSync(markdownArticle, originalArticle.slice(0, frontMatterEnd) + "\n" + richBody + "\n");
  build(markdownRoot, path.join(tempRoot, "markdown-output"), true);
  const rendered = fs.readFileSync(path.join(tempRoot, "markdown-output/id/articles/halo-dunia.html"), "utf8");
  for (const fragment of [
    "<strong>bold</strong>", "<em>italic</em>", "<code>inline code</code>", "<del>deleted</del>",
    '<a href="https://example.com" rel="noopener noreferrer">Official site</a>',
    'alt="Pipheroes logo" title="Logo" loading="lazy"',
    "<ul><li>First item</li><li>Second item</li></ul>",
    "<ol><li>First ordered item</li><li>Second ordered item</li></ol>",
    "<blockquote><p>A quoted sentence.</p></blockquote>",
    '<code class="language-js">', "&lt;script&gt;alert(1)&lt;/script&gt;", "<hr>"
  ]) assert.ok(rendered.includes(fragment), "Markdown output missing: " + fragment);
  assert.ok(!rendered.includes('href="javascript:'), "unsafe javascript link must not be rendered");
  assert.ok(!rendered.includes("<script>alert(1)</script>"), "fenced code must be HTML-escaped");
  assert.equal((rendered.match(/<h1>/g) || []).length, 1, "article title must not be duplicated");
  
  console.log("PASS: preview sites are language-isolated, noindex, and link to matching translations.");
  console.log("PASS: draft articles are excluded from production builds.");
  console.log("PASS: builds reject missing translation targets.");
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
