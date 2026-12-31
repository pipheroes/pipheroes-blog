import test from "node:test";
import assert from "node:assert/strict";
import { getArticlePath } from "../scripts/article-url.js";

test("builds a Blogger-style URL from the publication date", () => {
  assert.equal(getArticlePath("2025-04-15", "halo-dunia"), "/2025/04/halo-dunia.html");
});

test("keeps the month zero-padded", () => {
  assert.equal(getArticlePath("2025-01-02", "hello-world"), "/2025/01/hello-world.html");
});

test("rejects invalid calendar dates", () => {
  assert.throws(() => getArticlePath("2025-02-30", "hello-world"), /valid calendar date/);
});

test("rejects non-language-neutral slug characters", () => {
  assert.throws(() => getArticlePath("2025-04-15", "Halo Dunia"), /slug/);
});
