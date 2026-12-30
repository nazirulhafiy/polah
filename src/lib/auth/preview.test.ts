import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  previewClientId,
  previewClientSecret,
  requirePreviewClientCredentials,
} from "./preview.ts";

const previewSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "preview.ts"),
  "utf8",
);

const savedId = process.env.GROK_PREVIEW_CLIENT_ID;
const savedSecret = process.env.GROK_PREVIEW_CLIENT_SECRET;

function restoreEnv(): void {
  if (savedId === undefined) delete process.env.GROK_PREVIEW_CLIENT_ID;
  else process.env.GROK_PREVIEW_CLIENT_ID = savedId;
  if (savedSecret === undefined) delete process.env.GROK_PREVIEW_CLIENT_SECRET;
  else process.env.GROK_PREVIEW_CLIENT_SECRET = savedSecret;
}

describe("preview OAuth credentials", () => {
  beforeEach(() => {
    delete process.env.GROK_PREVIEW_CLIENT_ID;
    delete process.env.GROK_PREVIEW_CLIENT_SECRET;
  });

  afterEach(restoreEnv);

  it("reads id and secret from the server environment", () => {
    process.env.GROK_PREVIEW_CLIENT_ID = "preview-id-from-env";
    process.env.GROK_PREVIEW_CLIENT_SECRET = "preview-secret-from-env";
    assert.equal(previewClientId(), "preview-id-from-env");
    assert.equal(previewClientSecret(), "preview-secret-from-env");
    assert.deepEqual(requirePreviewClientCredentials(), {
      id: "preview-id-from-env",
      secret: "preview-secret-from-env",
    });
  });

  it("treats blank values as unset", () => {
    process.env.GROK_PREVIEW_CLIENT_ID = "  ";
    process.env.GROK_PREVIEW_CLIENT_SECRET = "\t";
    assert.equal(previewClientId(), undefined);
    assert.equal(previewClientSecret(), undefined);
  });

  it("fails closed with a clear error when credentials are missing", () => {
    assert.throws(
      () => requirePreviewClientCredentials(),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.match(err.message, /GROK_PREVIEW_CLIENT_ID/);
        assert.match(err.message, /GROK_PREVIEW_CLIENT_SECRET/);
        assert.match(err.message, /no hardcoded fallback/i);
        return true;
      },
    );
  });

  it("fails closed when only one of the two variables is set", () => {
    process.env.GROK_PREVIEW_CLIENT_ID = "preview-id-from-env";
    assert.throws(() => requirePreviewClientCredentials(), /GROK_PREVIEW_CLIENT_SECRET/);
    delete process.env.GROK_PREVIEW_CLIENT_ID;
    process.env.GROK_PREVIEW_CLIENT_SECRET = "preview-secret-from-env";
    assert.throws(() => requirePreviewClientCredentials(), /GROK_PREVIEW_CLIENT_ID/);
  });

  it("does not bake a client secret into preview.ts", () => {
    assert.doesNotMatch(previewSource, /export const PREVIEW_CLIENT_(ID|SECRET)\s*=/);
    assert.doesNotMatch(previewSource, /["'][0-9a-f]{32,}["']/i);
  });
});
