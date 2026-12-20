import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readOpenApiFile } from "./openapi-file.ts";

let dir: string;
let path: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "openapi-file-"));
  path = join(dir, "openapi.yaml");
});

afterEach(() => {
  rmSync(dir, { recursive: true });
});

describe("readOpenApiFile", () => {
  it("returns the text of a valid file", () => {
    const text = "openapi: 3.1.0\ninfo: {}\npaths: {}\n";
    writeFileSync(path, text);

    expect(readOpenApiFile(path)).toBe(text);
  });

  it("names the file when it is missing", () => {
    expect(() => readOpenApiFile(path)).toThrow(path);
  });

  it("names the file when the YAML is malformed", () => {
    writeFileSync(path, "openapi: [3.1.0\n");

    expect(() => readOpenApiFile(path)).toThrow(path);
  });

  it.each([
    ["openapi", "info: {}\npaths: {}\n"],
    ["info", "openapi: 3.1.0\npaths: {}\n"],
    ["paths", "openapi: 3.1.0\ninfo: {}\n"],
  ])("names the file and the field when %s is missing", (field, text) => {
    writeFileSync(path, text);

    expect(() => readOpenApiFile(path)).toThrow(path);
    expect(() => readOpenApiFile(path)).toThrow(`at ${field}`);
  });
});
