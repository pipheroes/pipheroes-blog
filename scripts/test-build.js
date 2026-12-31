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

function copyFixture(destination) {
  for (const name of ["config", "content", "scripts", "shared"]) {
    fs.cpSync(path.join(root, name), path.join(destination, name), { recursive: true });
  }
}

try {
  build(root, path.join(tempRoot, "production"), false);
  build(root, path.join(tempRoot, "preview"), true);

  const expected = {
    id: { slug: "halo-dunia", title: "Halo Dunia", forbidden: ["Hello World", "Helo Dunia"], links: ["../../en/articles/hello-world.html", "../../my/articles/helo-dunia.html"] },
    en: { slug: "hello-world", title: "Hello World", forbidden: ["Halo Dunia", "Helo Dunia"], links: ["../../id/articles/halo-dunia.html", "../../my/articles/helo-dunia.html"] },
    my: { slug: "helo-dunia", title: "Helo Dunia", forbidden: ["Halo Dunia", "Hello World"], links: ["../../id/articles/halo-dunia.html", "../../en/articles/hello-world.html"] }
  };

  for (const [language, article] of Object.entries(expected)) {
    const home = read("preview/" + language + "/index.html");
    const page = read("preview/" + language + "/articles/" + article.slug + ".html");
    assert.match(home, /noindex,nofollow/, language + " preview homepage must not be indexed");
    assert.match(page, /noindex,nofollow/, language + " preview article must not be indexed");
    assert.ok(page.includes("<h1>" + article.title + "</h1>"), language + " article title missing");
    for (const foreignTitle of article.forbidden) {
      assert.ok(!home.includes(foreignTitle), language + " homepage contains " + foreignTitle);
      assert.ok(!page.includes(foreignTitle), language + " article contains " + foreignTitle);
    }
    for (const link of article.links) assert.ok(page.includes('href="' + link + '"'), language + " translation link missing: " + link);
    assert.ok(fs.existsSync(path.join(tempRoot, "production", language, "index.html")));
    const productionHome = read("production/" + language + "/index.html");
    assert.ok(!productionHome.includes(article.title), language + " draft leaked into production");
  }

  const invalidRoot = path.join(tempRoot, "invalid-fixture");
  fs.mkdirSync(invalidRoot, { recursive: true });
  copyFixture(invalidRoot);
  const idPath = path.join(invalidRoot, "content/id/articles/halo-dunia.md");
  fs.writeFileSync(idPath, fs.readFileSync(idPath, "utf8").replace('en: "hello-world"', 'en: "missing-translation"'));
  const invalidBuild = spawnSync(process.execPath, [path.join(invalidRoot, "scripts/build.js"), "--output=" + path.join(tempRoot, "invalid-output"), "--include-drafts", "--preview"], { cwd: invalidRoot, encoding: "utf8" });
  assert.notEqual(invalidBuild.status, 0, "build must reject missing translation targets");
  assert.match(invalidBuild.stderr, /Missing translation target/, "missing translation error should be clear");

  console.log("PASS: preview sites are language-isolated, noindex, and link to matching translations.");
  console.log("PASS: draft articles are excluded from production builds.");
  console.log("PASS: builds reject missing translation targets.");
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}
