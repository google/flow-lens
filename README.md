# Flow Lens

<img src="docs/img/Flow_Lens.png">

This project helps decode Salesforce Flows by translating their raw XML
definition files into human-understandable UML diagrams. These visualizations
clarify the flow's structure and logic, making documentation and code review
significantly easier. It supports generating diagrams using PlantUML, Graphviz,
and Mermaid, and can even highlight changes between different versions of a flow
by processing Git diffs.

Flow Lens is a [Salesforce CLI](https://developer.salesforce.com/tools/salesforcecli)
plugin, published on npm as
[`@mitchspano/flow-lens`](https://www.npmjs.com/package/@mitchspano/flow-lens).

This is not an officially supported Google product. This project is not eligible
for the
[Google Open Source Software Vulnerability Rewards Program](https://bughunters.google.com/open-source-security).

## Features

- **Supports multiple diagram tools:** Generates diagrams using PlantUML,
  Graphviz, and Mermaid.
- **Handles Git diffs:** Can process changes between two Git commits,
  highlighting added, modified, and deleted elements in the resulting diagram.
- **GitHub Action integration:** Automatically posts flow diagrams as comments
  on pull requests.

## Installation

```shell
sf plugins install @mitchspano/flow-lens
```

The plugin is not signed, so `sf` asks you to confirm the install. To skip the
prompt (for example in CI), pipe in the answer (`echo y | sf plugins install
@mitchspano/flow-lens`) or add `@mitchspano/flow-lens` to
[`unsignedPluginAllowList.json`](https://developer.salesforce.com/docs/atlas.en-us.sfdx_setup.meta/sfdx_setup/sfdx_setup_allowlist.htm).

## Usage

```shell
sf flow lens generate [flags]
```

| Flag                 | Description                                                            | Default    |
| -------------------- | ---------------------------------------------------------------------- | ---------- |
| `-m, --mode`         | Output mode: `json`, `markdown`, or `github_action`.                   | `json`     |
| `-d, --diagram-tool` | Diagram tool: `plantuml`, `graphviz`, or `mermaid`.                    | `graphviz` |
| `-f, --file`         | Path to a Flow file. Repeat the flag for multiple files.               |            |
| `--from`             | Starting git commit for a diff. Requires `--to`.                       |            |
| `--to`               | Ending git commit for a diff. Requires `--from`.                       |            |
| `-r, --git-repo`     | Path to the git repository, if not the current directory.              |            |
| `-o, --output-dir`   | Directory to write output to. Required in `json` and `markdown` modes. |            |
| `-n, --output-file`  | Output file name without extension. Required in `json` mode.           |            |
| `--json`             | Also print the generated diagrams to stdout as JSON.                   |            |

Pass either `--file` or `--from`/`--to`, not both.

**Example using file paths (json mode):**

```shell
sf flow lens generate \
  --diagram-tool graphviz \
  --file force-app/main/default/flows/ArticleSubmissionStatus.flow-meta.xml \
  --file force-app/main/default/flows/LeadConversionScreen.flow-meta.xml \
  --file force-app/main/default/flows/OpportunityClosure.flow-meta.xml \
  --output-dir . \
  --output-file test
```

**Example using Git diff (json mode):**

```shell
sf flow lens generate \
  --diagram-tool graphviz \
  --from HEAD~1 \
  --to HEAD \
  --git-repo /some/path/ \
  --output-dir . \
  --output-file test
```

## Output

Flow Lens supports three output modes:

1. **json mode (default):** Generates a JSON file containing the UML diagram(s)
   that can be used for further processing.
2. **markdown mode:** Generates individual `.md` files for each flow in the
   specified output directory. Each markdown file contains Mermaid diagrams
   wrapped in code blocks.
3. **github_action mode:** Automatically posts comments with flow diagrams on
   pull requests when used in a GitHub Actions workflow. When using this mode,
   you must pass `--diagram-tool mermaid`.

### JSON Mode (default)

When using the `json` mode, the output is a JSON file containing the generated
UML diagram(s). The structure will contain the file paths and their associated
old (if applicable) and new UML strings.

```json
[
  {
    "path": "force-app/main/default/flows/ArticleSubmissionStatus.flow-meta.xml",
    "difference": {
      "old": "UML_STRING_HERE",
      "new": "UML_STRING_HERE"
    }
  },
  {
    "path": "force-app/main/default/flows/LeadConversionScreen.flow-meta.xml",
    "difference": {
      "old": "UML_STRING_HERE",
      "new": "UML_STRING_HERE"
    }
  }
]
```

### Markdown Mode

When using the `markdown` mode, Flow Lens generates individual `.md` files for
each flow in the specified output directory. Each markdown file is named after
the flow's API name and contains the UML diagram wrapped in Mermaid code blocks.

**File Structure:**

```
<output-dir>/
├── FlowName1.md
├── FlowName2.md
└── FlowName3.md
```

**Markdown Content Format:**

- If there's only a new version (no diff), the file contains a single Mermaid
  diagram
- If there are both old and new versions (diff mode), the file contains:
  - `## Old Version` section with the previous diagram
  - `## New Version` section with the current diagram
- Each diagram is wrapped in triple backticks with the `mermaid` language
  identifier

**Note:** Markdown mode only works with the `mermaid` diagram tool and requires `--output-dir` to be specified.

### GitHub Action Mode

When using the `github_action` mode, Flow Lens automatically posts flow diagrams
as comments on pull requests. This mode is designed for use in GitHub Actions
workflows and requires the `mermaid` diagram tool.

**Requirements:**

- Must be run in a GitHub Actions workflow
- Requires `mermaid` as the diagram tool
- Needs appropriate GitHub permissions to post comments
- Requires `GITHUB_TOKEN` environment variable

**Example GitHub Actions Workflow:**

```yaml
name: Generate Flow Preview

on:
  pull_request:
    types: [opened, reopened, synchronize]

jobs:
  generate_preview:
    permissions: write-all
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 2

      - uses: actions/setup-node@v5
        with:
          node-version: 22

      - name: Install Salesforce CLI and Flow Lens
        run: |
          npm install --global @salesforce/cli
          echo y | sf plugins install @mitchspano/flow-lens

      - name: Generate flow diagrams
        run: |
          sf flow lens generate \
            --mode github_action \
            --diagram-tool mermaid \
            --from HEAD^1 \
            --to HEAD
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

**What Happens:**

- Flow Lens detects the pull request context automatically
- Generates Mermaid diagrams for changed flows
- Posts a comment with both old and new versions (if applicable)
- Updates existing comments when the PR is modified
- Requires no manual file management or output directory setup

## Development

```shell
npm install
npm run build          # compile src/ to lib/
npm test               # type-check and run the test suite
sf plugins link .      # run your local build as `sf flow lens generate`
sf plugins unlink @mitchspano/flow-lens
```

`sf` runs the compiled `lib/` output of a linked plugin, so re-run
`npm run build` after each change.

## Example

<table>
  <tr>
    <td> Old </td> <td> New </td>
  </tr>
  <tr>
    <td>
      <img src="docs/img/Demo_Flow.png">
    </td>
    <td>
      <img src="docs/img/Updated_Flow.png">
    </td>
  </tr>
</table>

```diff
<?xml version="1.0" encoding="UTF-8"?>
<Flow xmlns="http://soap.sforce.com/2006/04/metadata">
+  <actionCalls>
+    <name>Log_Error</name>
+    <label>Log Error</label>
+    <locationX>704</locationX>
+    <locationY>242</locationY>
+    <actionName>Demo</actionName>
+    <actionType>apex</actionType>
+    <flowTransactionModel>CurrentTransaction</flowTransactionModel>
+    <nameSegment>Demo</nameSegment>
+    <offset>0</offset>
+    <versionSegment>1</versionSegment>
+  </actionCalls>
+  <actionCalls>
+    <name>Log_Error2</name>
+    <label>Log Error</label>
+    <locationX>440</locationX>
+    <locationY>458</locationY>
+    <actionName>Demo</actionName>
+    <actionType>apex</actionType>
+    <flowTransactionModel>CurrentTransaction</flowTransactionModel>
+    <nameSegment>Demo</nameSegment>
+    <offset>0</offset>
+    <versionSegment>1</versionSegment>
+  </actionCalls>
  <apiVersion>62.0</apiVersion>
  <assignments>
-    <name>Set_the_Description</name>
-    <label>Set the Description</label>
+    <name>Set_the_Type</name>
+    <label>Set the Type</label>
    <locationX>176</locationX>
    <locationY>242</locationY>
    <assignmentItems>
-      <assignToReference>Get_the_Acme_Account.Description</assignToReference>
+      <assignToReference>Get_the_Acme_Account.Type</assignToReference>
      <operator>Assign</operator>
      <value>
-        <stringValue>This is a Demonstration!</stringValue>
+        <stringValue>Other</stringValue>
      </value>
    </assignmentItems>
    <connector>
      <targetReference>Update_the_Acme_Account</targetReference>
    </connector>
  </assignments>
  <constants>
    <name>Acme</name>
    <dataType>String</dataType>
    <value>
      <stringValue>Acme</stringValue>
    </value>
  </constants>
  <environments>Default</environments>
  <interviewLabel>Demo {!$Flow.CurrentDateTime}</interviewLabel>
  <label>Demo</label>
  <processMetadataValues>
    <name>BuilderType</name>
    <value>
      <stringValue>LightningFlowBuilder</stringValue>
    </value>
  </processMetadataValues>
  <processMetadataValues>
    <name>CanvasMode</name>
    <value>
      <stringValue>AUTO_LAYOUT_CANVAS</stringValue>
    </value>
  </processMetadataValues>
  <processMetadataValues>
    <name>OriginBuilderType</name>
    <value>
      <stringValue>LightningFlowBuilder</stringValue>
    </value>
  </processMetadataValues>
  <processType>AutoLaunchedFlow</processType>
  <recordLookups>
    <name>Get_the_Acme_Account</name>
    <label>Get the &quot;Acme&quot; Account</label>
    <locationX>176</locationX>
    <locationY>134</locationY>
    <assignNullValuesIfNoRecordsFound>false</assignNullValuesIfNoRecordsFound>
    <connector>
-      <targetReference>Set_the_Description</targetReference>
+      <targetReference>Set_the_Type</targetReference>
    </connector>
+    <faultConnector>
+      <targetReference>Log_Error</targetReference>
+    </faultConnector>
    <filterLogic>and</filterLogic>
    <filters>
      <field>Name</field>
      <operator>EqualTo</operator>
      <value>
        <elementReference>Acme</elementReference>
      </value>
    </filters>
    <getFirstRecordOnly>true</getFirstRecordOnly>
    <object>Account</object>
    <storeOutputAutomatically>true</storeOutputAutomatically>
  </recordLookups>
  <recordUpdates>
    <name>Update_the_Acme_Account</name>
    <label>Update the &quot;Acme&quot; Account</label>
    <locationX>176</locationX>
    <locationY>350</locationY>
+    <faultConnector>
+      <targetReference>Log_Error2</targetReference>
+    </faultConnector>
    <inputReference>Get_the_Acme_Account</inputReference>
  </recordUpdates>
  <start>
    <locationX>50</locationX>
    <locationY>0</locationY>
    <connector>
      <targetReference>Get_the_Acme_Account</targetReference>
    </connector>
  </start>
  <status>Active</status>
</Flow>
```

```sh
sf flow lens generate \
  --mode markdown \
  --diagram-tool mermaid \
  --git-repo /path/to/salesforce_project/ \
  --from HEAD~1 \
  --to HEAD \
  --output-dir .
```

# `./Demo.md`

## Old Version

```mermaid
---
title: "Demo"
---
stateDiagram-v2

  classDef pink fill:#F9548A, color:white
  classDef orange fill:#DD7A00, color:white
  classDef navy fill:#344568, color:white
  classDef blue fill:#1B96FF, color:white
  classDef modified stroke-width: 5px, stroke: orange
  classDef added stroke-width: 5px, stroke: green
  classDef deleted stroke-width: 5px, stroke: red

  state "<b>Flow Start</b> <br> <u>Flow Start</u><hr><b>Flow Details</b><br>Process Type: AutoLaunchedFlow" as FLOW_START
  state "<span style='padding:6px;margin:6px;background-color:#FFFFFF;'><font color="red"><b>-</b></font></span><b>Assignment</b> 📝<br> <u>Set the Description</u><hr>Get_the_Acme_Account.Description = This is a Demonstration!" as Set_the_Description
  class Set_the_Description orange deleted
  state "<span style='padding:6px;margin:6px;background-color:#FFFFFF;'><font color="#DD7A00"><b>Δ</b></font></span><b>Record Lookup</b> 🔍<br> <u>Get the 'Acme' Account</u><hr><b>sObject: Account</b><br>Fields Queried: all<br>Filter Logic: and<br>1. Name EqualTo Acme<br>Limit: First Record Only" as Get_the_Acme_Account
  class Get_the_Acme_Account pink modified
  state "<span style='padding:6px;margin:6px;background-color:#FFFFFF;'><font color="#DD7A00"><b>Δ</b></font></span><b>Record Update</b> ✏️<br> <u>Update the 'Acme' Account</u><hr><b>Reference Update</b><br><u>Get_the_Acme_Account</u><br>" as Update_the_Acme_Account
  class Update_the_Acme_Account pink modified
  FLOW_START --> Get_the_Acme_Account
  Get_the_Acme_Account --> Set_the_Description
  Set_the_Description --> Update_the_Acme_Account
```

## New Version

```mermaid
---
title: "Demo"
---
stateDiagram-v2

  classDef pink fill:#F9548A, color:white
  classDef orange fill:#DD7A00, color:white
  classDef navy fill:#344568, color:white
  classDef blue fill:#1B96FF, color:white
  classDef modified stroke-width: 5px, stroke: orange
  classDef added stroke-width: 5px, stroke: green
  classDef deleted stroke-width: 5px, stroke: red

  state "<b>Flow Start</b> <br> <u>Flow Start</u><hr><b>Flow Details</b><br>Process Type: AutoLaunchedFlow" as FLOW_START
  state "<span style='padding:6px;margin:6px;background-color:#FFFFFF;'><font color="green"><b>+</b></font></span><b>Assignment</b> 📝<br> <u>Set the Type</u><hr>Get_the_Acme_Account.Type = Other" as Set_the_Type
  class Set_the_Type orange added
  state "<span style='padding:6px;margin:6px;background-color:#FFFFFF;'><font color="#DD7A00"><b>Δ</b></font></span><b>Record Lookup</b> 🔍<br> <u>Get the 'Acme' Account</u><hr><b>sObject: Account</b><br>Fields Queried: all<br>Filter Logic: and<br>1. Name EqualTo Acme<br>Limit: First Record Only" as Get_the_Acme_Account
  class Get_the_Acme_Account pink modified
  state "<span style='padding:6px;margin:6px;background-color:#FFFFFF;'><font color="#DD7A00"><b>Δ</b></font></span><b>Record Update</b> ✏️<br> <u>Update the 'Acme' Account</u><hr><b>Reference Update</b><br><u>Get_the_Acme_Account</u><br>" as Update_the_Acme_Account
  class Update_the_Acme_Account pink modified
  state "<span style='padding:6px;margin:6px;background-color:#FFFFFF;'><font color="green"><b>+</b></font></span><b>Action Call</b> ⚡<br> <u>Log Error</u>" as Log_Error
  class Log_Error navy added
  state "<span style='padding:6px;margin:6px;background-color:#FFFFFF;'><font color="green"><b>+</b></font></span><b>Action Call</b> ⚡<br> <u>Log Error</u>" as Log_Error2
  class Log_Error2 navy added
  FLOW_START --> Get_the_Acme_Account
  Get_the_Acme_Account --> Set_the_Type
  Get_the_Acme_Account --> Log_Error : ❌ Fault ❌
  Set_the_Type --> Update_the_Acme_Account
  Update_the_Acme_Account --> Log_Error2 : ❌ Fault ❌
```
