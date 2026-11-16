import assert from "node:assert/strict";
import test from "node:test";
import { absoluteUrl, serializeJsonLd } from "../src/lib/seo.ts";
import robots from "../src/app/robots.ts";

test("user-generated JSON-LD cannot close its script element", () => {
  const caption =
    '</script><script>alert("caption")</script><img src=x onerror=alert(1)>';
  const encoded = serializeJsonLd({ articleBody: caption });
  assert.ok(!encoded.includes("<"));
  assert.deepEqual(JSON.parse(encoded), { articleBody: caption });
});

test("canonical share links use the configured production origin", () => {
  const canonical = new URL(absoluteUrl("/p/0123456789abcdef01234567"));
  assert.equal(canonical.protocol, "https:");
  assert.equal(canonical.pathname, "/p/0123456789abcdef01234567");
  assert.ok(!canonical.search);
  assert.equal(robots().sitemap, absoluteUrl("/sitemap.xml"));
});
