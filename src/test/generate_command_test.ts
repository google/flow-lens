/**
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { test } from "node:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import Generate from "../commands/flow/lens/generate.ts";
import {
  assertEquals,
  assertRejects,
  assertStringIncludes,
} from "./utilities/assert.ts";

const SAMPLE_FLOW_FILE_PATH = "./src/test/goldens/sample.flow-meta.xml";

test("sf flow lens generate", async (t) => {
  const outputDir = mkdtempSync(join(tmpdir(), "flow-lens-"));
  t.after(() => rmSync(outputDir, { recursive: true, force: true }));

  await t.test("writes a mermaid markdown file per flow", async () => {
    const result = await Generate.run(
      [
        "--file",
        SAMPLE_FLOW_FILE_PATH,
        "--mode",
        "markdown",
        "--diagram-tool",
        "mermaid",
        "--output-dir",
        outputDir,
      ],
      process.cwd(),
    );

    assertEquals(result.length, 1);
    assertEquals(result[0].path, SAMPLE_FLOW_FILE_PATH);
    assertStringIncludes(
      readFileSync(join(outputDir, "sample.md"), "utf8"),
      "```mermaid",
    );
  });

  await t.test("rejects --file combined with --from", async () => {
    await assertRejects(
      () =>
        Generate.run(
          ["--file", SAMPLE_FLOW_FILE_PATH, "--from", "HEAD~1", "--to", "HEAD"],
          process.cwd(),
        ),
      Error,
      "cannot also be provided",
    );
    // SfCommand sets a failing exit code on error; clear it so the runner
    // doesn't treat this expected failure as a failed test file.
    process.exitCode = 0;
  });
});
