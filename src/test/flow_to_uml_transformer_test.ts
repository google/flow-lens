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
import { readFileSync } from "node:fs";
import {
  assert,
  assertEquals,
  assertExists,
  assertStringIncludes,
} from "./utilities/assert.ts";
import { DiagramTool } from "../main/argument_processor.ts";
import { getTestConfig } from "./utilities/mock_config.ts";
import { FlowFileChangeDetector } from "../main/flow_file_change_detector.ts";
import {
  ERROR_MESSAGES,
  type FlowDifference,
  FlowToUmlTransformer,
} from "../main/flow_to_uml_transformer.ts";
import { UmlGeneratorContext } from "../main/uml_generator_context.ts";
import { ERROR_MESSAGES as XML_READER_ERROR_MESSAGES } from "../main/xml_reader.ts";

type TestableFlowFileChangeDetector = Omit<
  FlowFileChangeDetector,
  "executeGitCommand"
> & {
  executeGitCommand: (args: string[]) => Uint8Array;
};

function asTestable(
  detector: FlowFileChangeDetector,
): TestableFlowFileChangeDetector {
  return detector as unknown as TestableFlowFileChangeDetector;
}

const SAMPLE_FLOW_FILE_PATH = `./src/test/goldens/sample.flow-meta.xml`;
const PLANT_UML_SIGNATURE = "skinparam State";
const GENERATOR_CONTEXT = new UmlGeneratorContext(DiagramTool.PLANTUML);

function createMockedDetector(): FlowFileChangeDetector {
  const detector = new FlowFileChangeDetector(getTestConfig());
  const testableDetector = asTestable(detector);
  testableDetector.executeGitCommand = () => {
    return new TextEncoder().encode(
      readFileSync(SAMPLE_FLOW_FILE_PATH, "utf8"),
    );
  };
  return detector;
}

let transformer: FlowToUmlTransformer | undefined;
let result: Map<string, FlowDifference> | undefined;
const changeDetector = createMockedDetector();

test("FlowToUmlTransformer", async (t) => {
  await t.test("should transform a flow file to a UML diagram", async () => {
    transformer = new FlowToUmlTransformer(
      [SAMPLE_FLOW_FILE_PATH],
      GENERATOR_CONTEXT,
      changeDetector,
      getTestConfig(),
    );

    result = await transformer.transformToUmlDiagrams();

    assert(
      result.has(SAMPLE_FLOW_FILE_PATH),
      "result should have the sample file path as a key",
    );

    const flowDifference = result.get(SAMPLE_FLOW_FILE_PATH);
    assertExists(flowDifference, "flowDifference should exist");
    const newUml = flowDifference?.new;
    assertExists(newUml, "newUml should exist");
    assertStringIncludes(
      newUml,
      PLANT_UML_SIGNATURE,
      "newUml should contain PLANT_UML_SIGNATURE",
    );
  });

  await t.test(
    "should log to std error if an error occurs in the pipeline",
    async () => {
      const config = getTestConfig();
      config.gitDiffFromHash = undefined;
      config.gitDiffToHash = undefined;

      const fakeFilePath = "fake-file-path";
      let consoleErrorCall: string | undefined;
      const originalConsoleError = console.error;
      console.error = (message: string) => {
        consoleErrorCall = message;
      };

      transformer = new FlowToUmlTransformer(
        [fakeFilePath],
        GENERATOR_CONTEXT,
        changeDetector,
        config,
      );

      result = await transformer.transformToUmlDiagrams();

      assertEquals(result.size, 0, "result size should be 0");
      assertExists(consoleErrorCall, "console.error should have been called");

      const expectedErrorMessage = ERROR_MESSAGES.unableToProcessFile(
        fakeFilePath,
        new Error(XML_READER_ERROR_MESSAGES.invalidFilePath(fakeFilePath)),
      );
      assertEquals(
        consoleErrorCall,
        expectedErrorMessage,
        "console.error call should have the expected message",
      );

      console.error = originalConsoleError; // Restore the original console.error
    },
  );
});
