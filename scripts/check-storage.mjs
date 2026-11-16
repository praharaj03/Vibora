import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import http from "node:http";
import sharp from "sharp";
import { head, del, issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned, uploadPresigned } from "@vercel/blob/client";
const run = randomBytes(10).toString("hex"),
  prefix = "verification/" + run + "/";
let allowedPath = "",
  expectedSize = 0;
const server = http.createServer(async (req, res) => {
  try {
    let data = "";
    for await (const chunk of req) data += chunk;
    const body = JSON.parse(data);
    const output = await handleUploadPresigned({
      request: new Request("http://localhost/upload", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: data,
      }),
      body,
      getSignedToken: async (pathname) => {
        assert.equal(pathname, allowedPath);
        return {
          token: await issueSignedToken({
            pathname,
            operations: ["put"],
            allowedContentTypes: ["image/png"],
            maximumSizeInBytes: expectedSize,
            validUntil: Date.now() + 60000,
          }),
          urlOptions: {
            access: "public",
            contentType: "image/png",
            addRandomSuffix: false,
            allowOverwrite: false,
          },
        };
      },
    });
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(output));
  } catch (error) {
    console.error(
      "Storage authorization:",
      error instanceof Error
        ? error.message.replace(/eyJ[A-Za-z0-9_.-]+/g, "[redacted]")
        : "Unknown"
    );
    res.writeHead(500, { "content-type": "application/json" });
    res.end(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Storage test failed",
      })
    );
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port,
  files = [];
try {
  for (const multipart of [false, true]) {
    const size = multipart ? 1500 : 2;
    const pixels = multipart
      ? randomBytes(size * size * 3)
      : Buffer.alloc(12, 120);
    const png = await sharp(pixels, {
      raw: { width: size, height: size, channels: 3 },
    })
      .png()
      .toBuffer();
    allowedPath = prefix + (multipart ? "multipart" : "small") + ".png";
    expectedSize = png.length;
    files.push(allowedPath);
    const uploaded = await uploadPresigned(
      allowedPath,
      new Blob([png], { type: "image/png" }),
      {
        access: "public",
        contentType: "image/png",
        handleUploadUrl: "http://127.0.0.1:" + port + "/upload",
        multipart,
      }
    );
    const record = await head(allowedPath);
    assert.equal(record.size, png.length);
    assert.equal(record.contentType, "image/png");
    const response = await fetch(uploaded.url);
    assert.ok(response.ok);
    assert.ok(Buffer.from(await response.arrayBuffer()).equals(png));
    console.log(
      JSON.stringify({
        flow: multipart ? "presigned multipart upload" : "presigned upload",
        bytes: png.length,
        roundTrip: "passed",
      })
    );
  }
} finally {
  for (const file of files) {
    try {
      await del(file);
    } catch {
      console.error("Test file cleanup needs retry:", file);
    }
  }
  server.close();
}
