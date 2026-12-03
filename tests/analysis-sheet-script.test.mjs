import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("Apps Script uses DriveApp and applies editable link sharing", async () => {
  const source = await readFile(new URL("../google-apps-script/Code.gs", import.meta.url), "utf8");

  assert.match(source, /template\.makeCopy\(fileName, destination\)/);
  assert.match(source, /file\.setSharing\(DriveApp\.Access\.ANYONE_WITH_LINK, DriveApp\.Permission\.EDIT\)/);
  assert.match(source, /properties\.setProperty\("API_SECRET", receivedSecret\)/);
  assert.doesNotMatch(source, /Drive\.Permissions\.(create|update)/);
});
