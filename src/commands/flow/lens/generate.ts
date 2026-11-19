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

import { Flags, SfCommand } from "@salesforce/sf-plugins-core";
import {
  ArgumentProcessor,
  DiagramTool,
  Mode,
} from "../../../main/argument_processor.ts";
import { Runner } from "../../../main/main.ts";

export type GenerateResult = Array<{
  path: string;
  difference: { old?: string; new: string };
}>;

export default class Generate extends SfCommand<GenerateResult> {
  static override readonly summary =
    "Generate UML diagrams from Salesforce Flow metadata files.";
  static override readonly description =
    "Pass Flow files with --file, or a git commit range with --from and --to to diagram only the Flows that changed (with changes highlighted).";
  static override readonly examples = [
    "<%= config.bin %> <%= command.id %> --file force-app/main/default/flows/MyFlow.flow-meta.xml --mode markdown --diagram-tool mermaid --output-dir docs",
    "<%= config.bin %> <%= command.id %> --from HEAD~1 --to HEAD --output-dir . --output-file diagrams",
  ];

  static override readonly flags = {
    "diagram-tool": Flags.option({
      char: "d",
      summary: "Diagram tool used to render the Flow.",
      options: Object.values(DiagramTool),
      default: DiagramTool.GRAPH_VIZ,
    })(),
    mode: Flags.option({
      char: "m",
      summary: "Output mode.",
      options: Object.values(Mode),
      default: Mode.JSON,
    })(),
    file: Flags.string({
      char: "f",
      summary: "Path to a .flow-meta.xml file. Repeat for multiple files.",
      multiple: true,
      exclusive: ["from", "to"],
    }),
    from: Flags.string({
      summary: "Starting git commit for the diff.",
      dependsOn: ["to"],
    }),
    to: Flags.string({
      summary: "Ending git commit for the diff.",
      dependsOn: ["from"],
    }),
    "git-repo": Flags.directory({
      char: "r",
      summary: "Path to the git repository, if not the current directory.",
    }),
    "output-dir": Flags.directory({
      char: "o",
      summary: "Directory to write output to (json and markdown modes).",
    }),
    "output-file": Flags.string({
      char: "n",
      summary: "Output file name without extension (json mode).",
    }),
  };

  public async run(): Promise<GenerateResult> {
    const { flags } = await this.parse(Generate);
    const config = new ArgumentProcessor({
      diagramTool: flags["diagram-tool"] as DiagramTool,
      mode: flags.mode as Mode,
      filePath: flags.file,
      gitDiffFromHash: flags.from,
      gitDiffToHash: flags.to,
      gitRepo: flags["git-repo"],
      outputDirectory: flags["output-dir"],
      outputFileName: flags["output-file"],
    }).getConfig();

    const runner = new Runner(config);
    await runner.execute();

    return [...runner.filePathToFlowDifference].map(([path, difference]) => ({
      path,
      difference,
    }));
  }
}
