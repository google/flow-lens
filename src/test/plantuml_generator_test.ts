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
import { assertEquals, assertStringIncludes } from "./utilities/assert.ts";
import * as flowTypes from "../main/flow_types.ts";
import { PlantUmlGenerator } from "../main/plantuml_generator.ts";
import {
  type DiagramNode,
  Icon as UmlIcon,
  SkinColor as UmlSkinColor,
} from "../main/uml_generator.ts";
import { generateMockFlow } from "./utilities/mock_flow.ts";

test("PlantUmlGenerator", async (t) => {
  const mockedFlow = generateMockFlow();
  const systemUnderTest = new PlantUmlGenerator(mockedFlow);
  let result: string;

  await t.test("should generate header", () => {
    const label = "foo";
    result = systemUnderTest.getHeader(label);

    assertStringIncludes(result, "skinparam State");
    assertStringIncludes(result, "BackgroundColor<<Pink>> #F9548A");
    assertStringIncludes(result, "FontColor<<Pink>> white");
    assertStringIncludes(result, "BackgroundColor<<Orange>> #DD7A00");
    assertStringIncludes(result, "FontColor<<Orange>> white");
    assertStringIncludes(result, "BackgroundColor<<Navy>> #344568");
    assertStringIncludes(result, "FontColor<<Navy>> white");
    assertStringIncludes(result, label);
  });

  await t.test("should generate apex plugin call node", () => {
    const node: DiagramNode = {
      id: "myApexPluginCall",
      label: "myApexPluginCall",
      type: "Apex Plugin Call",
      icon: UmlIcon.CODE,
      color: UmlSkinColor.NONE,
    };
    result = systemUnderTest.toUmlString(node);
    assertEquals(
      result,
      'state "**Apex Plugin Call** <&code> \\n myApexPluginCall" as myApexPluginCall',
    );
  });

  await t.test("should generate assignment node", () => {
    const node: DiagramNode = {
      id: "myAssignment",
      label: "myAssignment",
      type: "Assignment",
      icon: UmlIcon.ASSIGNMENT,
      color: UmlSkinColor.ORANGE,
    };
    result = systemUnderTest.toUmlString(node);
    assertEquals(
      result,
      'state "**Assignment** <&menu> \\n myAssignment" as myAssignment <<Orange>>',
    );
  });

  await t.test("should generate decision node", () => {
    const node: DiagramNode = {
      id: "myDecision",
      label: "myDecision",
      type: "Decision",
      icon: UmlIcon.DECISION,
      color: UmlSkinColor.ORANGE,
    };
    result = systemUnderTest.toUmlString(node);
    assertEquals(
      result,
      'state "**Decision** <&fork> \\n myDecision" as myDecision <<Orange>>',
    );
  });

  await t.test("should generate orchestrated stage with inner nodes", () => {
    const node: DiagramNode = {
      id: "myOrchestratedStage",
      label: "myOrchestratedStage",
      type: "Orchestrated Stage",
      icon: UmlIcon.RIGHT,
      color: UmlSkinColor.NONE,
      innerNodes: [
        {
          id: "myOrchestratedStage_step1Action",
          label: "step1",
          type: "Stage Step",
          content: [],
        },
        {
          id: "myOrchestratedStage_step2Action",
          label: "step2",
          type: "Stage Step",
          content: [],
        },
      ],
    };
    result = systemUnderTest.toUmlString(node);
    assertEquals(
      result,
      'state "**Orchestrated Stage** <&chevron-right> \\n myOrchestratedStage" as myOrchestratedStage\n' +
        "myOrchestratedStage: **Stage Step**\n" +
        "myOrchestratedStage: __step1__\n" +
        "myOrchestratedStage: ---\n" +
        "myOrchestratedStage: **Stage Step**\n" +
        "myOrchestratedStage: __step2__",
    );
  });

  await t.test("should generate node with diff status", () => {
    const node: DiagramNode = {
      id: "myNode",
      label: "myNode",
      type: "Record Create",
      icon: UmlIcon.CREATE_RECORD,
      color: UmlSkinColor.PINK,
      diffStatus: flowTypes.DiffStatus.ADDED,
    };
    result = systemUnderTest.toUmlString(node);
    assertEquals(
      result,
      'state "**<&plus{scale=2}>** **Record Create** <&medical-cross> \\n myNode" as myNode <<Pink>> <<Added>>',
    );
  });

  await t.test("should generate transition", () => {
    result = systemUnderTest.getTransition(mockedFlow.transitions![0]);
    assertEquals(result, "[*] --> myApexPluginCall");
  });
});
