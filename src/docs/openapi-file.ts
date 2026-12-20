import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "zod";

// Only the base of an OpenAPI document, not the full OpenAPI schema.
const openApiBaseSchema = z.looseObject({
  openapi: z.string(),
  info: z.looseObject({}),
  paths: z.looseObject({}),
});

export function readOpenApiFile(path: string): string {
  try {
    const text = readFileSync(path, "utf8");
    openApiBaseSchema.parse(parse(text));
    return text;
  } catch (error) {
    const reason =
      error instanceof z.ZodError
        ? z.prettifyError(error)
        : error instanceof Error
          ? error.message
          : String(error);
    throw new Error(`Cannot load the OpenAPI file ${path}: ${reason}`, {
      cause: error,
    });
  }
}
