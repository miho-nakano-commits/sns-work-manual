import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("Apps Script supports shared drives and applies editable link sharing", async () => {
  const source = await readFile(new URL("../google-apps-script/Code.gs", import.meta.url), "utf8");

  assert.match(source, /Drive\.Files\.copy/);
  assert.match(source, /includeItemsFromAllDrives: true/);
  assert.match(source, /supportsAllDrives: true/);
  assert.match(source, /Drive\.Permissions\.create/);
  assert.match(source, /properties\.setProperty\("API_SECRET", receivedSecret\)/);
});
