import { afterAll, beforeAll, test } from "bun:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

const root = join(import.meta.dirname, "..");
const biome = join(root, "node_modules", ".bin", "biome");

// Load the package by name from an isolated consumer, including its plugins.
const consumer = mkdtempSync(join(tmpdir(), "biome-consumer-"));

beforeAll(() => {
  const name = "@manydreamstech/biome-styles";
  const installed = join(consumer, "node_modules", name);
  for (const entry of ["package.json", "biome.json", "plugins"]) {
    cpSync(join(root, entry), join(installed, entry), { recursive: true });
  }
  writeFileSync(
    join(consumer, "biome.json"),
    JSON.stringify({ extends: [name] }),
  );
});

afterAll(() => {
  rmSync(consumer, { recursive: true, force: true });
});

function assertObject(
  value: unknown,
): asserts value is Record<string, unknown> {
  assert.ok(
    typeof value === "object" && value !== null && !Array.isArray(value),
  );
}

function parseDiagnostics(output: string) {
  const report: unknown = JSON.parse(output);
  assertObject(report);
  assert.ok(Array.isArray(report.diagnostics));
  return report.diagnostics.map((diagnostic: unknown) => {
    assertObject(diagnostic);
    const { severity, category, message, location } = diagnostic;
    assert.ok(typeof severity === "string");
    assert.ok(typeof category === "string");
    assert.ok(typeof message === "string");
    assertObject(location);
    assertObject(location.start);
    const { line } = location.start;
    assert.ok(typeof line === "number" && Number.isFinite(line));
    return { severity, category, message, location: { start: { line } } };
  });
}

function lint(source: string, name = "fixture.ts") {
  const directory = mkdtempSync(join(consumer, "biome-styles-"));
  try {
    const file = join(directory, name);
    writeFileSync(file, source);
    const result = spawnSync(
      biome,
      [
        "lint",
        "--reporter=json",
        "--max-diagnostics=none",
        relative(consumer, file),
      ],
      { cwd: consumer, encoding: "utf8" },
    );
    assert.ifError(result.error);
    assert.ok(result.stdout, result.stderr);
    const diagnostics = parseDiagnostics(result.stdout);
    assert.equal(
      result.status,
      diagnostics.some((d) => d.severity === "error") ? 1 : 0,
      result.stderr,
    );
    assert.deepEqual(
      diagnostics.filter(
        (d) => d.category !== "plugin" && !d.category.startsWith("lint/"),
      ),
      [],
    );
    return diagnostics;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

// One invocation per group. Match the precise line so unrelated errors cannot pass a case.
function checkLines(cases: Array<[string, string]>) {
  const diagnostics = lint(cases.map(([code]) => code).join("\n"));
  let line = 1;
  for (const [code, expected] of cases) {
    const matches = diagnostics.filter((d) => d.location.start.line === line);
    assert.ok(
      matches.some(
        (d) =>
          d.category.endsWith(`/${expected}`) ||
          (d.category === "plugin" && d.message.includes(expected)),
      ),
      JSON.stringify({ code, expected, matches }),
    );
    line += code.split("\n").length;
  }
}

test("the shared rules opt in from none, even through extends", () => {
  const config: unknown = JSON.parse(
    readFileSync(join(root, "biome.json"), "utf8"),
  );
  assert.partialDeepStrictEqual(config, {
    linter: { rules: { preset: "none" } },
  });
  // Both of these trigger unrelated recommended rules.
  assert.deepEqual(lint("const unused = 1;\nif (true) {}\n"), []);
});

test("identifiers, documentation and classes", () => {
  checkLines([
    ["export const answer = 42;", "Document the exported API"],
    ["const bad_name = 0;", "useNamingConvention"],
    ["const 数量 = 1;", "useNamingConvention"],
    ["enum Color { DarkBlue }", "useNamingConvention"],
    ["function NormalFunction() {}", "lowerCamelCase for functions"],
    ["function local() { const LOCAL_NAME = 1; }", "local constants"],
    ["const alias = ORIGINAL_NAME;", "constant's naming"],
    ["function run(_unused: string) {}", "leading or trailing underscore"],
    ["interface CustomerInterface {}", "Name the interface"],
    ["interface Lookup { [key: string]: number; }", "descriptive name"],
    ['const infinity = "\\u221e";', "Unicode character"],
    ["class Secret { #key = 1; }", "TypeScript private"],
    ["class Explicit { public method() {} }", "default public"],
    [
      "class Field { constructor(public readonly name: string) {} }",
      "Omit public",
    ],
    ["class Empty { constructor() {} }", "noUselessConstructor"],
    ["class Values { title = 0; }", "useReadonlyClassProperties"],
    [
      "class Init { constructor(value: number) { this.value = value; } }",
      "parameter property",
    ],
    [
      "class Initial { constructor() { this.flag = false; } }",
      "initializing this field",
    ],
    [
      "class Impure { get index() { return this.next++; } }",
      "Keep getters pure",
    ],
    ["class Trivial { get user() { return this.internal; } }", "pass-through"],
    ["const instance = new Example;", "Include parentheses"],
    ["@Component()\n\nclass View {}", "decorator adjacent"],
    [
      "function decorate(): ClassDecorator { return decorator; }",
      "framework decorators",
    ],
  ]);
  assert.ok(
    lint(
      'import { app } from "./app";\n/** @override */\nexport function render() {}',
    ).some((d) => d.message.includes("Remove @override")),
  );
});

test("conversions, variables, iteration and control flow", () => {
  checkLines([
    ["new Boolean(false);", "primitive conversion"],
    ["Array(5);", "Array.from"],
    ["new Array<string>(5);", "noNewArray"],
    ["Array(1, 2);", "useArrayLiterals"],
    ["parseInt(input, 10);", "Parse decimal"],
    ["Number.parseInt(input);", "Parse decimal"],
    ["Number.parseFloat(input);", "Parse decimal"],
    ["const amount = Number(text);", "Check for NaN"],
    ["const cast = +input;", "noImplicitCoercions"],
    ["if (!!input) run();", "noExtraBooleanCast"],
    ["var old = 1;", "noVar"],
    ["let neverChanges = 1;", "useConst"],
    ["use(later); const later = 1;", "noInvalidUseBeforeDeclaration"],
    ['function fail() { throw Error("bad"); }', "Instantiate exceptions"],
    ["for (const key in obj) { log(key); }", "useGuardForIn"],
    ["for (const i in [1]) { if (i) log(i); }", "index loop"],
    ["list.forEach((value, index) => log(value, index));", "for...of"],
    ["new Map().forEach(fn);", "for...of"],
    ['new Set()["forEach"](fn);', "for...of"],
    ["const invalid = {...null};", "primitive value"],
    ['const chars = [..."hello"];', "noMisusedSpread"],
    ["if (ready)\n  run();", "multiline if"],
    ["while (ready) run();", "loop body"],
    ["switch (value) { case 0: break; }", "useDefaultSwitchClause"],
    [
      "switch (value) { case 0: run(); default: break; }",
      "noFallthroughSwitchClause",
    ],
    ["if (value == 1) run();", "noDoubleEquals"],
    ["const enum Flag { ON }", "noConstEnum"],
    ["debugger;", "noDebugger"],
    ["// @ts-ignore\nrun();", "noTsIgnore"],
  ]);
});

test("function declarations, callbacks and event handlers", () => {
  checkLines([
    ["const top = () => true;", "useConsistentFunctionStyle"],
    [
      "function outer() { const inner = () => true; return inner; }",
      "useConsistentFunctionStyle",
    ],
    ["items.map(function(value) { return value; });", "useArrowFunction"],
    [
      'target.addEventListener("load", handler.bind(target));',
      "stable reference",
    ],
    ["class Handler { readonly callback = () => true; }", "Prefer a method"],
    [
      "class Controller { run() { const handler = this.run; } }",
      "Wrap the instance method",
    ],
    ["class Panel { show() { schedule(this.show); } }", "Pass an arrow"],
    ["const notify: Callback = (): void => update();", "block body"],
  ]);
});

test("ES modules and property access", () => {
  checkLines([
    ['import legacy = require("legacy");', "ES module import"],
    ['import type { Foo } from "./foo";', "regular import"],
    ['import type * as lib from "lib";', "regular import"],
    ['import { type Bar as Other } from "./bar";', "inline type"],
    ['export type { Baz } from "./baz";', "regular import"],
    ['export type * from "./quux";', "regular import"],
    ['export { type Entry } from "./entry";', "inline type"],
    ['import local from "./local";', "named or namespace"],
    ['import { far } from "../../../far";', "shorter path"],
    ['const old = require("lib");', "noCommonJs"],
    ["namespace Utils {}", "noNamespace"],
    ["export default foo;", "noDefaultExport"],
    ["export = legacy;", "named ES module exports"],
    ['export { default } from "./foo";', "forwarding the default"],
    ["export let count = 0;", "noMutableExports"],
    ["class Group { static method() {} }", "noStaticOnlyClass"],
    ['log(user.name, user["name"]);', "quoted and dotted"],
    ['import * as utils from "./utils"; pass(utils);', "imported namespace"],
  ]);
});

test("types, assertions, optional members and inference", () => {
  checkLines([
    ["const value = <Foo>input;", "angle brackets"],
    ["const literal = {} as Foo;", "asserting an object literal"],
    ["const cast = data as Row;", "noUnsafeTypeAssertion"],
    ["const nonNull = user!;", "noNonNullAssertion"],
    ["const anything: any = source;", "noExplicitAny"],
    ["const expression: RegExp = /x/;", "infer the type"],
    ["const instance: Foo = new Foo();", "infer the type"],
    ["const count: number = 1;", "infer the type"],
    ["type Options = { value: string };", "useConsistentTypeDefinitions"],
    ["type Nullable = null | Foo;", "use site"],
    ["type Missing = Bar | undefined;", "use site"],
    ["type Maybe = (Foo | null);", "use site"],
    ["function send(input: string | undefined) {}", "optional field"],
    ["interface User { name: string | undefined; }", "optional field"],
    ["class Model { value: number | undefined; }", "optional field"],
    ["type Names = Array<string>;", "simple element"],
    ["type Read = ReadonlyArray<ns.Entry>;", "simple element"],
    ["type Grid = readonly (string | number)[];", "complex element"],
    ["type Rows = { name: string }[];", "complex element"],
    ["type Wrapped = String;", "noRestrictedTypes"],
    ["type Broad = Object;", "noRestrictedTypes"],
    ["interface Pair { first: string; second: string; }", "tuple"],
    [
      "function getValue<T>(): Promise<T> { return call(); }",
      "only in the return type",
    ],
    ["getValue();", "Specify the type argument"],
    [
      "function update(value: { id: string; name: string }) {}",
      "prefers commas",
    ],
  ]);
});

test("permitted exceptions produce no warnings or errors", () => {
  assert.deepEqual(
    lint(`import * as THREE from "three";
import * as $ from "jquery";
import typescript from "typescript";
import { type as typeAlias } from "other";
import { Foo } from "./foo";
import "./effects";
/** Identifier assigned by the service. */
export type Id = string;
export type { Foo };
const CAPACITY = 3;
enum Mode { FULL_SIZE }
type Values = readonly ns.Item[];
type Nested = ReadonlyArray<string | number>;
type Group = Array<Promise<number>>;
type Either = { name: string } | { name: null };
type NonNull = {};
interface Options { value?: string; }
const opts = { value: "ok" } as const;
const a = Number(input);
if (Number.isNaN(a)) fail();
if (input != null) process(input);
if (input == null) skip();
const bool = !!input;
const hex = Number.parseInt(verified, 16);
const typed: Callback = () => true;
function outer() {
  function inner(value: string) { return value; }
  return ["ok"].map((item) => inner(item));
}
function identity<T>(value: T): T { return value; }
class Controller {
  static readonly MAX_LOAD = 1;
  readonly CAPACITY = CAPACITY;
  constructor(public count: number, readonly name: string) {}
  readonly onClick = () => { this.count++; };
  start() {
    const read = () => this.count;
    el.addEventListener("click", this.onClick);
    el.removeEventListener("click", this.onClick);
    return read();
  }
}
for (const key in obj) { if (Object.hasOwn(obj, key)) { use(key); } }
for (let index = 0; index < items.length; index++) { use(items[index]); }
switch (mode) { case 1: case 2: run(); break; default: break; }
`),
    [],
  );
});

test("components and aliases retain the names required by their context", () => {
  assert.deepEqual(
    lint(
      `const GLOBAL_LIMIT = 4;
function Panel() {
  const LOCAL_LIMIT = GLOBAL_LIMIT;
  return <div>{LOCAL_LIMIT}</div>;
}
export { default as View } from "./view";
`,
      "user_panel.tsx",
    ),
    [],
  );
  assert.ok(
    lint("const value = 1;", "user-panel.ts").some((d) =>
      d.category.endsWith("/useFilenamingConvention"),
    ),
  );
});

test("formatting uses double quotes and explicit semicolons", () => {
  const result = spawnSync(biome, ["format", "--stdin-file-path=fixture.tsx"], {
    cwd: consumer,
    encoding: "utf8",
    input: "const text = 'ok'\nconst el = <View name='ok' />\n",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.stdout,
    'const text = "ok";\nconst el = <View name="ok" />;\n',
  );
});
