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
import { rmSync, writeFileSync } from "node:fs";
import { assertEquals, assertThrows } from "./utilities/assert.ts";
import * as path from "node:path";
import { ERROR_MESSAGES, XmlReader } from "../main/xml_reader.ts";

const TEST_UNDECLARED_OUTPUTS_DIR = "./";

const VALID_FILE_PATH = path.join(TEST_UNDECLARED_OUTPUTS_DIR, "test.xml");
const INVALID_FILE_PATH = "nonexistent.xml";
const INVALID_FILE_EXTENSION_PATH = path.join(
  TEST_UNDECLARED_OUTPUTS_DIR,
  "test.txt",
);
const XML_CONTENT = "<root></root>";

test("XmlReader", async (t) => {
  await t.test("getXmlFileBody", async (t) => {
    await t.test(
      "should read the XML file content when the file path is valid",
      async () => {
        writeFileSync(VALID_FILE_PATH, new TextEncoder().encode(XML_CONTENT));
        const xmlReader = new XmlReader(VALID_FILE_PATH);
        const xmlContent = xmlReader.getXmlFileBody();
        assertEquals(xmlContent, XML_CONTENT);
        rmSync(VALID_FILE_PATH);
      },
    );

    await t.test(
      "should read the XML regardless of the case of the file extension",
      async () => {
        const xmlFilePath = path.join(TEST_UNDECLARED_OUTPUTS_DIR, "test.XmL");
        writeFileSync(xmlFilePath, new TextEncoder().encode(XML_CONTENT));
        const xmlReader = new XmlReader(xmlFilePath);
        const xmlContent = xmlReader.getXmlFileBody();
        assertEquals(xmlContent, XML_CONTENT);
        rmSync(xmlFilePath);
      },
    );

    await t.test(
      "should throw an error when the file path does not exist",
      () => {
        const xmlReader = new XmlReader(INVALID_FILE_PATH);
        assertThrows(
          () => xmlReader.getXmlFileBody(),
          Error,
          ERROR_MESSAGES.invalidFilePath(INVALID_FILE_PATH),
        );
      },
    );

    await t.test(
      "should throw an error when the file extension is not XML",
      async () => {
        writeFileSync(
          INVALID_FILE_EXTENSION_PATH,
          new TextEncoder().encode(XML_CONTENT),
        );
        const xmlReader = new XmlReader(INVALID_FILE_EXTENSION_PATH);
        assertThrows(
          () => xmlReader.getXmlFileBody(),
          Error,
          ERROR_MESSAGES.invalidFileExtension(INVALID_FILE_EXTENSION_PATH),
        );
        rmSync(INVALID_FILE_EXTENSION_PATH);
      },
    );
  });
});
