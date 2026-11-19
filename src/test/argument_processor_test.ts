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
import {
  ArgumentProcessor,
  DiagramTool,
  ERROR_MESSAGES,
  Mode,
  type RuntimeConfig,
} from "../main/argument_processor.ts";
import { assertEquals, assertThrows } from "./utilities/assert.ts";
import { getTestConfig } from "./utilities/mock_config.ts";

const INVALID_DIAGRAM_TOOL = "unsupported";
const INVALID_FILE_PATH = "invalid/file/path/which/does/not/exist";
const INVALID_OUTPUT_FILE_NAME = "unsupported.file.name";
const INVALID_OUTPUT_DIRECTORY = "invalid/directory/path";
const INVALID_MODE = "unsupported";

function setupTest(
  configModifications: (config: RuntimeConfig) => void = () => {},
) {
  const testConfiguration = getTestConfig();
  configModifications(testConfiguration);
  return {
    argumentProcessor: new ArgumentProcessor(testConfiguration),
    config: testConfiguration,
  };
}

test("ArgumentProcessor", async (t) => {
  await t.test("should validate when it has the proper configuration", () => {
    const { argumentProcessor, config } = setupTest();
    const result = argumentProcessor.getConfig();
    assertEquals(result, config);
  });

  await t.test(
    "should throw an exception when the diagram tool is not supported",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest(
            (config) =>
              (config.diagramTool = INVALID_DIAGRAM_TOOL as DiagramTool),
          );
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.unsupportedDiagramTool(INVALID_DIAGRAM_TOOL),
      );
    },
  );

  await t.test(
    "should throw an exception when the mode is not supported",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest(
            (config) => (config.mode = INVALID_MODE as Mode),
          );
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.unsupportedMode(INVALID_MODE),
      );
    },
  );

  await t.test(
    "should validate when mode is GITHUB_ACTION and outputDirectory/outputFileName are not provided",
    () => {
      const { argumentProcessor, config } = setupTest((config) => {
        config.mode = Mode.GITHUB_ACTION;
        config.diagramTool = DiagramTool.MERMAID;
        config.gitDiffFromHash = "HEAD^1";
        config.gitDiffToHash = "HEAD";
        config.outputDirectory = undefined;
        config.outputFileName = undefined;
      });
      const result = argumentProcessor.getConfig();
      assertEquals(result, config);
    },
  );

  await t.test(
    "should validate when mode is MARKDOWN and outputDirectory is provided",
    () => {
      const { argumentProcessor, config } = setupTest((config) => {
        config.mode = Mode.MARKDOWN;
        config.diagramTool = DiagramTool.MERMAID;
        config.outputDirectory = ".";
        config.outputFileName = undefined;
      });
      const result = argumentProcessor.getConfig();
      assertEquals(result, config);
    },
  );

  await t.test(
    "should reject markdown mode with non-mermaid diagram tool",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest((config) => {
            config.mode = Mode.MARKDOWN;
            config.diagramTool = DiagramTool.GRAPH_VIZ;
            config.outputDirectory = "test/output";
          });
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.markdownRequiresMermaid,
      );
    },
  );

  await t.test("should reject markdown mode without outputDirectory", () => {
    assertThrows(
      () => {
        const { argumentProcessor } = setupTest((config) => {
          config.mode = Mode.MARKDOWN;
          config.diagramTool = DiagramTool.MERMAID;
          config.outputDirectory = undefined;
        });
        argumentProcessor.getConfig();
      },
      Error,
      ERROR_MESSAGES.outputDirectoryRequired,
    );
  });

  await t.test(
    "should reject markdown mode with non-existent outputDirectory",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest((config) => {
            config.mode = Mode.MARKDOWN;
            config.diagramTool = DiagramTool.MERMAID;
            config.outputDirectory = "non/existent/directory";
          });
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.invalidOutputDirectory("non/existent/directory"),
      );
    },
  );

  await t.test(
    "should throw an exception when outputDirectory is not provided in JSON mode",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest((config) => {
            config.mode = Mode.JSON;
            config.outputDirectory = undefined;
          });
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.outputDirectoryRequired,
      );
    },
  );

  await t.test(
    "should throw an exception when outputFileName is not provided in JSON mode",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest((config) => {
            config.mode = Mode.JSON;
            config.outputFileName = undefined;
          });
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.outputFileNameRequired,
      );
    },
  );

  await t.test(
    "should throw an exception when the file path is not valid",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest((config) => {
            config.filePath = [INVALID_FILE_PATH];
            config.gitDiffFromHash = undefined;
            config.gitDiffToHash = undefined;
          });
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.filePathDoesNotExist(INVALID_FILE_PATH),
      );
    },
  );

  await t.test(
    "should throw an exception when the output file name is not populated in JSON mode",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest(
            (config) => (config.outputFileName = ""),
          );
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.outputFileNameRequired,
      );
    },
  );

  await t.test(
    "should throw an exception when the output file name is not supported in JSON mode",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest(
            (config) => (config.outputFileName = INVALID_OUTPUT_FILE_NAME),
          );
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.invalidOutputFileName(INVALID_OUTPUT_FILE_NAME),
      );
    },
  );

  await t.test(
    "should throw an exception when the output directory is not valid in JSON mode",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest(
            (config) => (config.outputDirectory = INVALID_OUTPUT_DIRECTORY),
          );
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.invalidOutputDirectory(INVALID_OUTPUT_DIRECTORY),
      );
    },
  );

  await t.test(
    "should throw an exception when the output directory is not specified in JSON mode",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest(
            (config) => (config.outputDirectory = ""),
          );
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.outputDirectoryRequired,
      );
    },
  );

  await t.test(
    "should throw an exception when either the filePath or (gitDiffFromHash and gitDiffToHash) are not specified",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest((config) => {
            config.gitDiffToHash = undefined;
            config.gitDiffFromHash = undefined;
          });
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.filePathOrGitDiffFromAndToHashRequired,
      );
    },
  );

  await t.test(
    "should throw an exception when either the filePath and gitDiffFromHash and gitDiffToHash are specified",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest(
            (config) => (config.filePath = [INVALID_FILE_PATH]),
          );
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.filePathAndGitDiffFromAndToHashMutuallyExclusive,
      );
    },
  );

  await t.test(
    "should throw an exception when the `gitDiffFromHash` is specified but `gitDiffToHash` is not",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest(
            (config) => (config.gitDiffToHash = undefined),
          );
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.gitDiffFromAndToHashMustBeSpecifiedTogether,
      );
    },
  );

  await t.test(
    "should throw an exception when the `gitDiffToHash` is specified but `gitDiffFromHash` is not",
    () => {
      assertThrows(
        () => {
          const { argumentProcessor } = setupTest(
            (config) => (config.gitDiffFromHash = undefined),
          );
          argumentProcessor.getConfig();
        },
        Error,
        ERROR_MESSAGES.gitDiffFromAndToHashMustBeSpecifiedTogether,
      );
    },
  );

  await t.test(
    "should validate GitHub Action mode with valid configuration",
    () => {
      const validConfig = setupTest((config) => {
        config.mode = Mode.GITHUB_ACTION;
        config.diagramTool = DiagramTool.MERMAID;
        config.gitDiffFromHash = "HEAD^1";
        config.gitDiffToHash = "HEAD";
      });
      validConfig.argumentProcessor.getConfig();
      assertEquals(validConfig.argumentProcessor.getErrors(), []);
    },
  );

  await t.test(
    "should reject GitHub Action mode with invalid diagram tool",
    () => {
      const invalidDiagramTool = setupTest((config) => {
        config.mode = Mode.GITHUB_ACTION;
        config.diagramTool = DiagramTool.PLANTUML;
        config.gitDiffFromHash = "HEAD^1";
        config.gitDiffToHash = "HEAD";
      });
      try {
        invalidDiagramTool.argumentProcessor.getConfig();
      } catch {
        // Error is expected; we check errors via getErrors() instead
      }
      assertEquals(invalidDiagramTool.argumentProcessor.getErrors(), [
        ERROR_MESSAGES.githubActionRequiresMermaid,
      ]);
    },
  );

  await t.test(
    "should reject GitHub Action mode with invalid git diff to hash",
    () => {
      const invalidToHash = setupTest((config) => {
        config.mode = Mode.GITHUB_ACTION;
        config.diagramTool = DiagramTool.MERMAID;
        config.gitDiffFromHash = "HEAD^1";
        config.gitDiffToHash = "HEAD~1";
      });
      try {
        invalidToHash.argumentProcessor.getConfig();
      } catch {
        // Error is expected; we check errors via getErrors() instead
      }
      assertEquals(invalidToHash.argumentProcessor.getErrors(), [
        ERROR_MESSAGES.githubActionRequiresHeadHash,
      ]);
    },
  );

  await t.test(
    "should reject GitHub Action mode with invalid git diff from hash",
    () => {
      const invalidFromHash = setupTest((config) => {
        config.mode = Mode.GITHUB_ACTION;
        config.diagramTool = DiagramTool.MERMAID;
        config.gitDiffFromHash = "HEAD~2";
        config.gitDiffToHash = "HEAD";
      });
      try {
        invalidFromHash.argumentProcessor.getConfig();
      } catch {
        // Error is expected; we check errors via getErrors() instead
      }
      assertEquals(invalidFromHash.argumentProcessor.getErrors(), [
        ERROR_MESSAGES.githubActionRequiresHeadMinusOne,
      ]);
    },
  );

  await t.test(
    "should reject GitHub Action mode with multiple invalid configurations",
    () => {
      const multipleInvalid = setupTest((config) => {
        config.mode = Mode.GITHUB_ACTION;
        config.diagramTool = DiagramTool.PLANTUML;
        config.gitDiffFromHash = "HEAD~2";
        config.gitDiffToHash = "HEAD~1";
      });
      try {
        multipleInvalid.argumentProcessor.getConfig();
      } catch {
        // Error is expected; we check errors via getErrors() instead
      }
      assertEquals(multipleInvalid.argumentProcessor.getErrors(), [
        ERROR_MESSAGES.githubActionRequiresMermaid,
        ERROR_MESSAGES.githubActionRequiresHeadHash,
        ERROR_MESSAGES.githubActionRequiresHeadMinusOne,
      ]);
    },
  );
});
