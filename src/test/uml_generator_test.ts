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

import { assertEquals, assertStringIncludes } from "@std/assert";
import {
  FlowParser,
  type ParsedFlow,
  type Transition,
} from "../main/flow_parser.ts";
import * as flowTypes from "../main/flow_types.ts";
import { type DiagramNode, UmlGenerator } from "../main/uml_generator.ts";
import { generateMockFlow, NODE_NAMES } from "./utilities/mock_flow.ts";
import { EOL } from "../main/constants.ts";

const TRANSITION_ARROW = "-->";

const UML_REPRESENTATIONS = {
  flowStart: () =>
    `state Flow Start FLOW_START
  Flow Details
  No specific entry criteria defined`,
  apexPluginCall: (name: string) => `state Apex Plugin Call ${name}`,
  assignment: (name: string) =>
    `state Assignment ${name}
  var1 = Hello World
  var2 AddItem Test Value`,
  collectionProcessor: (name: string) => `state Collection Processor ${name}`,
  decision: (name: string) =>
    `state Decision ${name}
  Rule: myDecisionRule
  1. foo EqualTo true`,
  loop: (name: string) => `state Loop ${name}`,
  orchestratedStage: (name: string) =>
    `state Orchestrated Stage ${name}
  Step: 1. step1

  Step: 2. step2

  Step: 3. step3
`,
  recordCreate: (name: string) =>
    `state Record Create ${name}
  sObject: Account
  Store Output Automatically: false`,
  recordDelete: (name: string) => `state Record Delete ${name}`,
  recordLookup: (name: string) =>
    `state Record Lookup ${name}
  sObject: Account
  Fields Queried: all
  Filter Logic: None
  Limit: All Records`,
  recordRollback: (name: string) => `state Record Rollback ${name}`,
  recordUpdate: (name: string) =>
    `state Record Update ${name}
  Direct Update: sObject: Account
`,
  screen: (name: string) => `state Screen ${name}`,
  step: (name: string) => `state Step ${name}`,
  subflow: (name: string) => `state Subflow ${name}`,
  transform: (name: string) => `state Transform ${name}`,
  wait: (name: string) => `state Wait ${name}`,
  actionCall: (name: string) => `state Action Call ${name}`,
  transition: (from: string, to: string) => `${from} ${TRANSITION_ARROW} ${to}`,
};

class ConcreteUmlGenerator extends UmlGenerator {
  getHeader(label: string): string {
    return label;
  }
  toUmlString(node: DiagramNode): string {
    let result = `state ${node.type} ${node.id}`;
    if (node.innerNodes) {
      const innerContent = node.innerNodes
        .map((innerNode) => {
          const header = [innerNode.type, innerNode.label]
            .filter(Boolean)
            .join(": ");

          const content = innerNode.content
            .map((line) => `  ${line}`)
            .join(EOL);

          return header ? `  ${header}${EOL}${content}` : content;
        })
        .join(EOL);
      result += EOL + innerContent;
    }
    return result;
  }
  getTransition(transition: Transition): string {
    return UML_REPRESENTATIONS.transition(transition.from, transition.to);
  }
  getFooter(): string {
    return "";
  }
}

const mockParsedFlow = generateMockFlow();
const systemUnderTest = new ConcreteUmlGenerator(mockParsedFlow);

Deno.test("UmlGenerator", async (t) => {
  await t.step("should generate UML with all flow elements", () => {
    const uml = systemUnderTest.generateUml();

    const expectedUml = [
      NODE_NAMES.label,
      UML_REPRESENTATIONS.flowStart(),
      UML_REPRESENTATIONS.apexPluginCall(NODE_NAMES.apexPluginCall),
      UML_REPRESENTATIONS.assignment(NODE_NAMES.assignment),
      UML_REPRESENTATIONS.collectionProcessor(NODE_NAMES.collectionProcessor),
      UML_REPRESENTATIONS.decision(NODE_NAMES.decision),
      UML_REPRESENTATIONS.loop(NODE_NAMES.loop),
      UML_REPRESENTATIONS.orchestratedStage(NODE_NAMES.orchestratedStage),
      UML_REPRESENTATIONS.recordCreate(NODE_NAMES.recordCreate),
      UML_REPRESENTATIONS.recordDelete(NODE_NAMES.recordDelete),
      UML_REPRESENTATIONS.recordLookup(NODE_NAMES.recordLookup),
      UML_REPRESENTATIONS.recordRollback(NODE_NAMES.recordRollback),
      UML_REPRESENTATIONS.recordUpdate(NODE_NAMES.recordUpdate),
      UML_REPRESENTATIONS.screen(NODE_NAMES.screen),
      UML_REPRESENTATIONS.step(NODE_NAMES.step),
      UML_REPRESENTATIONS.subflow(NODE_NAMES.subflow),
      UML_REPRESENTATIONS.transform(NODE_NAMES.transform),
      UML_REPRESENTATIONS.wait(NODE_NAMES.wait),
      UML_REPRESENTATIONS.actionCall(NODE_NAMES.actionCall),
      UML_REPRESENTATIONS.transition(
        NODE_NAMES.start,
        NODE_NAMES.apexPluginCall,
      ),
      UML_REPRESENTATIONS.transition(
        NODE_NAMES.apexPluginCall,
        NODE_NAMES.assignment,
      ),
      UML_REPRESENTATIONS.transition(
        NODE_NAMES.assignment,
        NODE_NAMES.decision,
      ),
      UML_REPRESENTATIONS.transition(
        NODE_NAMES.assignment,
        NODE_NAMES.collectionProcessor,
      ),
    ].join(EOL);

    assertEquals(uml, expectedUml);
  });

  await t.step("should handle empty flow elements", () => {
    mockParsedFlow.screens = [];

    const uml = systemUnderTest.generateUml();

    assertEquals(
      uml.includes(UML_REPRESENTATIONS.screen(NODE_NAMES.screen)),
      false,
    );
  });

  await t.step("should handle undefined flow elements", () => {
    mockParsedFlow.screens = undefined;

    const uml = systemUnderTest.generateUml();

    assertEquals(
      uml.includes(UML_REPRESENTATIONS.screen(NODE_NAMES.screen)),
      false,
    );
  });

  await t.step("should handle empty transitions", () => {
    mockParsedFlow.transitions = [];
    const uml = systemUnderTest.generateUml();

    assertEquals(uml.includes(TRANSITION_ARROW), false);
  });

  await t.step("should handle undefined transitions", () => {
    mockParsedFlow.transitions = undefined;
    const uml = systemUnderTest.generateUml();

    assertEquals(uml.includes(TRANSITION_ARROW), false);
  });

  await t.step(
    "should generate proper inner node content for FlowRecordLookup",
    () => {
      // Setup test data
      const lookupNode: flowTypes.FlowRecordLookup = {
        name: "testLookup",
        label: "Test Lookup",
        object: "Account",
        queriedFields: ["Name", "Industry"],
        filters: [
          {
            field: "Name",
            operator: flowTypes.FlowRecordFilterOperator.EQUAL_TO,
            value: { stringValue: "Test Account" },
          },
          {
            field: "Industry",
            operator: flowTypes.FlowRecordFilterOperator.NOT_EQUAL_TO,
            value: { stringValue: "Technology" },
          },
        ],
        filterLogic: "1 AND 2",
        getFirstRecordOnly: true,
        elementSubtype: "RecordLookup",
        locationX: 0,
        locationY: 0,
        description: "Test lookup node",
      };

      mockParsedFlow.recordLookups = [lookupNode];
      const uml = systemUnderTest.generateUml();

      const expectedContent = [
        "Fields Queried:",
        "Name, Industry",
        "Filter Logic: 1 AND 2",
        "1. Name EqualTo Test Account",
        "2. Industry NotEqualTo Technology",
        "Limit: First Record Only",
      ];

      expectedContent.forEach((content) => {
        assertEquals(
          uml.includes(content),
          true,
          `Expected UML: ${uml} to contain: ${content}`,
        );
      });
    },
  );

  await t.step(
    "should handle FlowRecordLookup with minimal configuration",
    () => {
      const minimalLookupNode: flowTypes.FlowRecordLookup = {
        name: "minimalLookup",
        label: "Minimal Lookup",
        object: "Contact",
        queriedFields: [],
        filters: [],
        filterLogic: "",
        getFirstRecordOnly: false,
        elementSubtype: "RecordLookup",
        locationX: 0,
        locationY: 0,
        description: "",
      };

      mockParsedFlow.recordLookups = [minimalLookupNode];
      const uml = systemUnderTest.generateUml();

      const expectedContent = [
        "Fields Queried: all",
        "Filter Logic: None",
        "Limit: All Records",
      ];

      expectedContent.forEach((content) => {
        assertEquals(
          uml.includes(content),
          true,
          `Expected UML: ${uml} to contain: ${content}`,
        );
      });
    },
  );

  await t.step(
    "should generate proper inner node content for FlowRecordUpdate",
    () => {
      // Setup test data
      const updateNode: flowTypes.FlowRecordUpdate = {
        name: "testUpdate",
        label: "Test Update",
        object: "Account",
        filters: [
          {
            field: "Name",
            operator: flowTypes.FlowRecordFilterOperator.EQUAL_TO,
            value: { stringValue: "Test Account" },
          },
          {
            field: "Industry",
            operator: flowTypes.FlowRecordFilterOperator.NOT_EQUAL_TO,
            value: { stringValue: "Technology" },
          },
        ],
        inputReference: "AccountRecord",
        inputAssignments: [
          {
            field: "Description",
            value: { stringValue: "Updated via Flow" },
            processMetadataValues: [],
          },
          {
            field: "Rating",
            value: { stringValue: "Hot" },
            processMetadataValues: [],
          },
        ],
        elementSubtype: "RecordUpdate",
        locationX: 0,
        locationY: 0,
        description: "Test update node",
      };

      mockParsedFlow.recordUpdates = [updateNode];
      const uml = systemUnderTest.generateUml();

      const expectedContent = [
        "Filter Criteria:",
        "1. Name EqualTo Test Account",
        "2. Industry NotEqualTo Technology",
        "Reference Update: AccountRecord",
        "Field Updates:",
        "Description = Updated via Flow",
        "Rating = Hot",
      ];

      expectedContent.forEach((content) => {
        assertEquals(
          uml.includes(content),
          true,
          `Expected UML: ${uml} to contain: ${content}`,
        );
      });
    },
  );

  await t.step(
    "should handle FlowRecordUpdate with minimal configuration",
    () => {
      const minimalUpdateNode: flowTypes.FlowRecordUpdate = {
        name: "minimalUpdate",
        label: "Minimal Update",
        object: "Contact",
        filters: [],
        inputAssignments: [],
        inputReference: "toUpdate",
        elementSubtype: "RecordUpdate",
        locationX: 0,
        locationY: 0,
        description: "",
      };

      mockParsedFlow.recordUpdates = [minimalUpdateNode];
      const uml = systemUnderTest.generateUml();

      const expectedContent = ["toUpdate"];

      expectedContent.forEach((content) => {
        assertEquals(
          uml.includes(content),
          true,
          `Expected UML: ${uml} to contain: ${content}`,
        );
      });
    },
  );

  await t.step(
    "should generate proper inner node content for FlowCustomError",
    () => {
      // Setup test data
      const customErrorNode: flowTypes.FlowCustomError = {
        name: "testError",
        label: "Test Error",
        description: "Test custom error description",
        elementSubtype: "CustomError",
        locationX: 0,
        locationY: 0,
        connector: {
          targetReference: "nextNode",
          isGoTo: false,
        },
        customErrorMessages: [
          {
            name: "error1",
            errorMessage: "Invalid input",
            isFieldError: true,
            fieldSelection: "Name",
            description: "Invalid input",
          },
          {
            name: "error2",
            errorMessage: "Record not found",
            isFieldError: false,
            description: "Record not found",
          },
        ],
      };

      mockParsedFlow.customErrors = [customErrorNode];
      const uml = systemUnderTest.generateUml();

      const expectedContent = [
        "Custom Error testError",
        "Test custom error description: Error Messages:", // type: label format
        "1. Invalid input (Field: Name)",
        "2. Record not found",
      ];

      expectedContent.forEach((content) => {
        assertEquals(
          uml.includes(content),
          true,
          `Expected UML: ${uml} to contain: ${content}`,
        );
      });
    },
  );

  await t.step(
    "should generate proper inner node content for FlowAssignment",
    () => {
      // Setup test data
      const assignmentNode: flowTypes.FlowAssignment = {
        name: "testAssignment",
        label: "Test Assignment",
        description: "Test assignment description",
        elementSubtype: "Assignment",
        locationX: 0,
        locationY: 0,
        assignmentItems: [
          {
            assignToReference: "var1",
            operator: flowTypes.FlowAssignmentOperator.ASSIGN,
            value: { stringValue: "Hello World" },
            processMetadataValues: [],
          },
          {
            assignToReference: "var2",
            operator: flowTypes.FlowAssignmentOperator.ADD,
            value: { numberValue: "42" },
            processMetadataValues: [],
          },
          {
            assignToReference: "var3",
            operator: flowTypes.FlowAssignmentOperator.SUBTRACT,
            value: { elementReference: "someVariable" },
            processMetadataValues: [],
          },
          {
            assignToReference: "var4",
            operator: flowTypes.FlowAssignmentOperator.ADD_ITEM,
            value: { formulaExpression: "1 + 1" },
            processMetadataValues: [],
          },
        ],
      };

      mockParsedFlow.assignments = [assignmentNode];
      const uml = systemUnderTest.generateUml();

      const expectedContent = [
        "Assignment testAssignment",
        "var1 = Hello World",
        "var2 Add 42",
        "var3 Subtract someVariable",
        "var4 AddItem 1 + 1",
      ];

      expectedContent.forEach((content) => {
        assertEquals(
          uml.includes(content),
          true,
          `Expected UML: ${uml} to contain: ${content}`,
        );
      });
    },
  );

  await t.step(
    "should generate AutoLaunchedFlow start node with process type",
    () => {
      // Setup test data for AutoLaunchedFlow
      mockParsedFlow.processType = flowTypes.FlowProcessType.AUTOLAUNCHED_FLOW;
      mockParsedFlow.start = {
        name: "FLOW_START",
        label: "Flow Start",
        locationX: 0,
        locationY: 0,
        elementSubtype: "Start",
        description: "AutoLaunched flow start",
        connector: { targetReference: "nextNode", isGoTo: false },
      };

      const uml = systemUnderTest.generateUml();

      const expectedContent = [
        "Flow Start FLOW_START",
        "Flow Details",
        "Process Type: AutoLaunchedFlow",
      ];

      expectedContent.forEach((content) => {
        assertEquals(
          uml.includes(content),
          true,
          `Expected UML: ${uml} to contain: ${content}`,
        );
      });
    },
  );

  await t.step(
    "should generate record-triggered flow start node with filters",
    () => {
      // Setup test data for record-triggered flow
      mockParsedFlow.processType = flowTypes.FlowProcessType.FLOW;
      mockParsedFlow.start = {
        name: "FLOW_START",
        label: "Flow Start",
        locationX: 0,
        locationY: 0,
        elementSubtype: "Start",
        description: "Record-triggered flow start",
        connector: { targetReference: "nextNode", isGoTo: false },
        triggerType: flowTypes.FlowTriggerType.RECORD_AFTER_SAVE,
        object: "Account",
        recordTriggerType: flowTypes.RecordTriggerType.CREATE_AND_UPDATE,
        entryType: flowTypes.FlowEntryType.ALWAYS,
        filterLogic: "1 AND 2",
        filters: [
          {
            field: "Type",
            operator: flowTypes.FlowRecordFilterOperator.EQUAL_TO,
            value: { stringValue: "Customer" },
          },
          {
            field: "Status",
            operator: flowTypes.FlowRecordFilterOperator.NOT_EQUAL_TO,
            value: { stringValue: "Inactive" },
          },
        ],
        filterFormula:
          "{!$Record.Type} = 'Customer' && {!$Record.Status} != 'Inactive'",
      };

      const uml = systemUnderTest.generateUml();

      const expectedContent = [
        "Process Type: Flow",
        "Trigger Type: RecordAfterSave",
        "Object: Account",
        "Record Trigger: CreateAndUpdate",
        "Entry Type: Always",
        "Filter Logic: 1 AND 2",
        "1. Type EqualTo Customer",
        "2. Status NotEqualTo Inactive",
        "Filter Formula: {!$Record.Type} = 'Customer' && {!$Record.Status} != 'Inactive'",
      ];

      expectedContent.forEach((content) => {
        assertEquals(
          uml.includes(content),
          true,
          `Expected UML: ${uml} to contain: ${content}`,
        );
      });
    },
  );

  await t.step(
    "should generate scheduled flow start node with schedule information",
    () => {
      // Setup test data for scheduled flow
      mockParsedFlow.processType = flowTypes.FlowProcessType.AUTOLAUNCHED_FLOW;
      mockParsedFlow.start = {
        name: "FLOW_START",
        label: "Flow Start",
        locationX: 0,
        locationY: 0,
        elementSubtype: "Start",
        description: "Scheduled flow start",
        connector: { targetReference: "nextNode", isGoTo: false },
        triggerType: flowTypes.FlowTriggerType.SCHEDULED,
        schedule: {
          frequency: flowTypes.FlowStartFrequency.DAILY,
          startDate: "2024-01-01",
          startTime: "09:00:00",
        },
        scheduledPaths: [
          {
            name: "DailyPath",
            label: "Daily Processing",
            connector: { targetReference: "END", isGoTo: false },
            offsetNumber: "1",
            offsetUnit: flowTypes.FlowScheduledPathOffsetUnit.DAYS,
            timeSource:
              flowTypes.FlowScheduledPathTimeSource.RECORD_TRIGGER_EVENT,
            description: "Daily scheduled path",
          },
          {
            name: "WeeklyPath",
            label: "Weekly Report",
            connector: { targetReference: "END", isGoTo: false },
            offsetNumber: "7",
            offsetUnit: flowTypes.FlowScheduledPathOffsetUnit.DAYS,
            timeSource: flowTypes.FlowScheduledPathTimeSource.RECORD_FIELD,
            description: "Weekly scheduled path",
          },
        ],
      };

      const uml = systemUnderTest.generateUml();

      const expectedContent = [
        "Process Type: AutoLaunchedFlow",
        "Trigger Type: Scheduled",
        "Schedule: Daily starting 2024-01-01 at 09:00:00",
      ];

      expectedContent.forEach((content) => {
        assertEquals(
          uml.includes(content),
          true,
          `Expected UML: ${uml} to contain: ${content}`,
        );
      });
    },
  );

  await t.step(
    "should generate platform event triggered flow start node",
    () => {
      // Setup test data for platform event flow
      mockParsedFlow.processType = flowTypes.FlowProcessType.AUTOLAUNCHED_FLOW;
      mockParsedFlow.start = {
        name: "FLOW_START",
        label: "Flow Start",
        locationX: 0,
        locationY: 0,
        elementSubtype: "Start",
        description: "Platform event triggered flow start",
        connector: { targetReference: "nextNode", isGoTo: false },
        triggerType: flowTypes.FlowTriggerType.PLATFORM_EVENT,
        object: "Order_Event__e",
        segment: "High_Value_Orders",
        flowRunAsUser: "admin@example.com",
      };

      const uml = systemUnderTest.generateUml();

      const expectedContent = [
        "Process Type: AutoLaunchedFlow",
        "Trigger Type: PlatformEvent",
        "Object: Order_Event__e",
        "Segment: High_Value_Orders",
        "Run As: admin@example.com",
      ];

      expectedContent.forEach((content) => {
        assertEquals(
          uml.includes(content),
          true,
          `Expected UML: ${uml} to contain: ${content}`,
        );
      });
    },
  );

  await t.step(
    "should generate flow start node with capabilities and form",
    () => {
      // Setup test data for capability-based flow
      mockParsedFlow.processType = flowTypes.FlowProcessType.FLOW;
      mockParsedFlow.start = {
        name: "FLOW_START",
        label: "Flow Start",
        locationX: 0,
        locationY: 0,
        elementSubtype: "Start",
        description: "Capability-based flow start",
        connector: { targetReference: "nextNode", isGoTo: false },
        triggerType: flowTypes.FlowTriggerType.CAPABILITY,
        capabilityTypes: [
          {
            name: "DataProcessing",
            capabilityName: "Data Processing Capability",
            inputs: [
              {
                name: "InputData",
                capabilityInputName: "Data Input",
                dataType: "sObject",
                isCollection: true,
                description: "Input data collection",
              },
            ],
            description: "Data processing capability",
          },
          {
            name: "ValidationCapability",
            capabilityName: "Validation Rules",
            inputs: [
              {
                name: "RecordToValidate",
                capabilityInputName: "Record Input",
                dataType: "sObject",
                isCollection: false,
                description: "Record to validate",
              },
            ],
            description: "Validation capability",
          },
        ],
        form: "Custom_Lead_Form",
        segment: "Enterprise_Customers",
      };

      const uml = systemUnderTest.generateUml();

      const expectedContent = [
        "Process Type: Flow",
        "Trigger Type: Capability",
        "Capability 1: Data Processing Capability",
        "Capability 2: Validation Rules",
        "Form: Custom_Lead_Form",
        "Segment: Enterprise_Customers",
      ];

      expectedContent.forEach((content) => {
        assertEquals(
          uml.includes(content),
          true,
          `Expected UML: ${uml} to contain: ${content}`,
        );
      });
    },
  );

  await t.step("should handle minimal start node configuration", () => {
    // Create a minimal mock flow with just the start node
    const minimalMockFlow: ParsedFlow = {
      label: "Minimal Test",
      processType: undefined,
      start: {
        name: "FLOW_START",
        label: "Flow Start",
        locationX: 0,
        locationY: 0,
        elementSubtype: "Start",
        description: "Minimal flow start",
        connector: { targetReference: "nextNode", isGoTo: false },
      },
      transitions: [],
    };

    // Create a fresh generator with the minimal mock flow
    const minimalGenerator = new ConcreteUmlGenerator(minimalMockFlow);
    const uml = minimalGenerator.generateUml();

    const expectedContent = [
      "Flow Start FLOW_START",
      "Flow Details",
      "No specific entry criteria defined",
    ];

    expectedContent.forEach((content) => {
      assertEquals(
        uml.includes(content),
        true,
        `Expected UML: ${uml} to contain: ${content}`,
      );
    });

    // Should not contain any specific trigger information
    const unexpectedContent = [
      "Process Type:",
      "Trigger Type:",
      "Filter Logic:",
    ];

    unexpectedContent.forEach((content) => {
      assertEquals(
        uml.includes(content),
        false,
        `Expected UML: ${uml} to NOT contain: ${content}`,
      );
    });
  });

  await t.step("should handle start node with record change criteria", () => {
    // Create a record change mock flow with just the start node
    const recordChangeMockFlow: ParsedFlow = {
      label: "Record Change Test",
      processType: flowTypes.FlowProcessType.FLOW,
      start: {
        name: "FLOW_START",
        label: "Flow Start",
        locationX: 0,
        locationY: 0,
        elementSubtype: "Start",
        description: "Record change flow start",
        connector: { targetReference: "nextNode", isGoTo: false },
        triggerType: flowTypes.FlowTriggerType.RECORD_BEFORE_SAVE,
        object: "Opportunity",
        recordTriggerType: flowTypes.RecordTriggerType.UPDATE,
        entryType: flowTypes.FlowEntryType.ALWAYS,
        doesRequireRecordChangedToMeetCriteria: true,
        filterLogic: "1 OR 2",
        filters: [
          {
            field: "StageName",
            operator: flowTypes.FlowRecordFilterOperator.EQUAL_TO,
            value: { stringValue: "Closed Won" },
          },
          {
            field: "Amount",
            operator: flowTypes.FlowRecordFilterOperator.GREATER_THAN,
            value: { numberValue: "100000" },
          },
        ],
      },
      transitions: [],
    };

    // Create a fresh generator with the record change mock flow
    const recordChangeGenerator = new ConcreteUmlGenerator(
      recordChangeMockFlow,
    );
    const uml = recordChangeGenerator.generateUml();

    const expectedContent = [
      "Process Type: Flow",
      "Trigger Type: RecordBeforeSave",
      "Object: Opportunity",
      "Record Trigger: Update",
      "Entry Type: Always",
      "Filter Logic: 1 OR 2",
      "1. StageName EqualTo Closed Won",
      "2. Amount GreaterThan 100000",
    ];

    expectedContent.forEach((content) => {
      assertEquals(
        uml.includes(content),
        true,
        `Expected UML: ${uml} to contain: ${content}`,
      );
    });
  });

  await t.step("should handle empty start node gracefully", () => {
    // Create an empty mock flow with no start node
    const emptyMockFlow: ParsedFlow = {
      label: "Empty Test",
      processType: undefined,
      start: undefined,
      transitions: [],
    };

    // Create a fresh generator with the empty mock flow
    const emptyGenerator = new ConcreteUmlGenerator(emptyMockFlow);
    const uml = emptyGenerator.generateUml();

    // Should not contain flow start node when undefined
    assertEquals(
      uml.includes("Flow Start FLOW_START"),
      false,
      "Should not contain flow start node when undefined",
    );
  });
});

Deno.test("Record Create details include the assigned fields and output settings", async () => {
  const xml = await Deno.readTextFile(
    "./src/test/goldens/record_create_without_input_reference.flow-meta.xml",
  );
  const flow = await new FlowParser(xml).generateFlowDefinition();
  const uml = new ConcreteUmlGenerator(flow).generateUml();
  assertStringIncludes(uml, "sObject: Property__c");
  assertStringIncludes(uml, "Fields: Name, Status__c");
  assertStringIncludes(uml, "Store Output Automatically: true");

  const single = xml.replace(
    /<inputAssignments>[\s\S]*?<\/inputAssignments>/,
    "",
  ).replace(
    "<storeOutputAutomatically>true</storeOutputAutomatically>",
    "<assignRecordIdToReference>propertyId</assignRecordIdToReference>",
  );
  const parsed = await new FlowParser(single).generateFlowDefinition();
  const result = new ConcreteUmlGenerator(parsed).generateUml();
  assertStringIncludes(result, "Fields: Status__c");
  assertStringIncludes(result, "Record ID: propertyId");
  assertStringIncludes(result, "Store Output Automatically: false");
});

Deno.test("Record Create from a reference omits absent object and fields", async () => {
  const xml = `<Flow>
    <label>Reference flow</label>
    <start><connector><targetReference>create</targetReference></connector></start>
    <recordCreates><name>create</name><label>Create</label>
      <inputReference>newContact</inputReference>
      <storeOutputAutomatically>false</storeOutputAutomatically>
    </recordCreates>
  </Flow>`;
  const flow = await new FlowParser(xml).generateFlowDefinition();
  const result = new ConcreteUmlGenerator(flow).generateUml();
  assertStringIncludes(result, "Input: newContact");
  assertStringIncludes(result, "Store Output Automatically: false");
  assertEquals(result.includes("sObject: undefined"), false);
  assertEquals(result.includes("Fields:"), false);
});
