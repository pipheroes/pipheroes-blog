"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "pipheroes-language-switcher-"));
const languages = {
  id: { host: "https://idd.pipheroes.com", slug: "halo-dunia", page: "mulai-di-sini" },
  en: { host: "https://enn.pipheroes.com", slug: "hello-world", page: "start-here" },
  my: { host: "https://myy.pipheroes.com", slug: "helo-dunia", page: "mula-di-sini" }
};
const codes = Object.keys(languages);

function build(output, preview) {
  const args = [path.join(root, "scripts/build.js"), "--output=" + output];
  if (preview) args.push("--include-drafts", "--preview");
  execFileSync(process.execPath, args, { cwd: root, stdio: "pipe" });
}
function read(relative) {
  return fs.readFileSync(path.join(temp, relative), "utf8");
}
function assertSwitcher(html, current, expectedTargets, label) {
  const links = [...html.matchAll(/<a href="([^"]+)"([^>]*)>([^<]*)<\/a>/g)]
    .filter((match) => /aria-label="(?:Bahasa Indonesia|English|Bahasa Melayu)"/.test(match[2]));
  assert.equal(links.length, 3, label + " must render exactly three language flags");
  for (const code of codes) {
    const target = links.find((match) => match[2].includes('aria-label="' + ({ id: "Bahasa Indonesia", en: "English", my: "Bahasa Melayu" })[code] + '"'));
    assert.ok(target, label + " is missing " + code + " flag");
    assert.equal(target[1], expectedTargets[code], label + " has an incorrect " + code + " destination");
    if (code === current) assert.match(target[2], /aria-current="page"/, label + " must identify the active language");
    else assert.doesNotMatch(target[2], /aria-current="page"/, label + " must not mark another language as active");
  }
}

try {
  const production = path.join(temp, "production");
  const preview = path.join(temp, "preview");
  build(production, false);
  build(preview, true);

  for (const code of codes) {
    const item = languages[code];
    const otherHomes = Object.fromEntries(codes.map((target) => [target, languages[target].host + "/"]));
    assertSwitcher(read("production/" + code + "/index.html"), code, otherHomes, code + " production homepage");

    const previewHomes = Object.fromEntries(codes.map((target) => [target, target === code ? "../index.html" : "../" + target + "/index.html"]));
    assertSwitcher(read("preview/" + code + "/index.html"), code, previewHomes, code + " preview homepage");

    const articleTargets = Object.fromEntries(codes.map((target) => [
      target,
      target === code ? item.slug + ".html" : "../../" + target + "/articles/" + languages[target].slug + ".html"
    ]));
    assertSwitcher(read("preview/" + code + "/articles/" + item.slug + ".html"), code, articleTargets, code + " article");

    const pageTargets = Object.fromEntries(codes.map((target) => [
      target,
      target === code ? item.page + ".html" : "../../" + target + "/p/" + languages[target].page + ".html"
    ]));
    assertSwitcher(read("preview/" + code + "/p/" + item.page + ".html"), code, pageTargets, code + " static page");
  }

  console.log("PASS: all three language flags appear on every homepage, article, and static page.");
  console.log("PASS: production flags use idd/enn/myy hosts and matching translations when available.");
  console.log("PASS: the active language is accessible through aria-current.");
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
