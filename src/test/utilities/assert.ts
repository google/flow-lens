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

/**
 * @fileoverview Thin wrappers over node:assert that keep the @std/assert
 * call shapes the tests were written against (substring error matching,
 * optional error class).
 */

import nodeAssert from "node:assert/strict";

type ErrorClass = new (...args: never[]) => Error;

export function assert(expr: unknown, msg?: string): asserts expr {
  nodeAssert.ok(expr, msg);
}

export function assertEquals(
  actual: unknown,
  expected: unknown,
  msg?: string,
): void {
  nodeAssert.deepStrictEqual(actual, expected, msg);
}

export function assertExists<T>(
  value: T,
  msg?: string,
): asserts value is NonNullable<T> {
  nodeAssert.ok(value !== null && value !== undefined, msg);
}

export function assertStringIncludes(
  actual: string,
  expected: string,
  msg?: string,
): void {
  nodeAssert.ok(
    actual.includes(expected),
    msg ?? `Expected "${actual}" to include "${expected}"`,
  );
}

function matches(errorClass?: ErrorClass, msgIncludes?: string) {
  return (error: unknown) =>
    (!errorClass || error instanceof errorClass) &&
    (!msgIncludes || (error as Error).message.includes(msgIncludes));
}

export function assertThrows(
  fn: () => unknown,
  errorClass?: ErrorClass,
  msgIncludes?: string,
): void {
  nodeAssert.throws(fn, matches(errorClass, msgIncludes));
}

export async function assertRejects(
  fn: () => Promise<unknown>,
  errorClass?: ErrorClass,
  msgIncludes?: string,
): Promise<void> {
  await nodeAssert.rejects(fn, matches(errorClass, msgIncludes));
}

/** Records every call's arguments, like @std/testing/mock's spy. */
export function spy<A extends unknown[], R>(fn: (...args: A) => R) {
  const calls: { args: A }[] = [];
  return Object.assign(
    (...args: A) => {
      calls.push({ args });
      return fn(...args);
    },
    { calls },
  );
}

export function assertSpyCalls(s: { calls: unknown[] }, count: number): void {
  nodeAssert.equal(s.calls.length, count);
}
