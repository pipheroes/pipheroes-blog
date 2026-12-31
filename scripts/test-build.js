"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "pipheroes-build-"));

function build(output, includeDrafts) {
  const args = [path.join(root, "scripts/build.js"), "--output=" + output];
  if (includeDrafts) args.push("--include-drafts", "--preview");
  execFileSync(process.execPath, args, { cwd: root, stdio: "inherit" });
}

function read(relativePath) {
  return fs.readFileSync(path.join(tempRoot, relativePath), "utf8");
}

try {
  build(path.join(tempRoot, "production"), false);
  build(path.join(tempRoot, "preview"), true);

  const expected = {
    id: { slug: "halo-dunia", title: "Halo Dunia", forbidden: ["Hello World", "Helo Dunia"] },
    en: { slug: "hello-world", title: "Hello World", forbidden: ["Halo Dunia", "Helo Dunia"] },
    my: { slug: "helo-dunia", title: "Helo Dunia", forbidden: ["Halo Dunia", "Hello World"] }
  };

  for (const [language, article] of Object.entries(expected)) {
    const home = read("preview/" + language + "/index.html");
    const page = read("preview/" + language + "/articles/" + article.slug + ".html");

    assert.match(home, /noindex,nofollow/, language + " preview homepage must not be indexed");
    assert.match(page, /noindex,nofollow/, language + " preview article must not be indexed");
    assert.match(home, new RegExp(article.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(page, new RegExp("<h1>" + article.title + "</h1>"));

    for (const foreignTitle of article.forbidden) {
      assert.ok(!home.includes(foreignTitle), language + " homepage contains " + foreignTitle);
      assert.ok(!page.includes(foreignTitle), language + " article contains " + foreignTitle);
    }

    assert.ok(fs.existsSync(path.join(tempRoot, "production", language, "index.html")));
    const productionHome = read("production/" + language + "/index.html");
    assert.ok(!productionHome.includes(article.title), language + " draft leaked into production");
  }

  console.log("PASS: all three preview sites are isolated, linked to their article pages, and noindex.");
  console.log("PASS: draft Hello World articles are excluded from production builds.");
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
