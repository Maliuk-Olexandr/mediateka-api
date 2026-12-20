import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

describe("GET /docs", () => {
  it("shows the Swagger UI page without a session", async () => {
    const res = await request(app).get("/docs").redirects(1);

    expect(res.status).toBe(200);
    expect(res.type).toBe("text/html");
    expect(res.text).toContain('id="swagger-ui"');
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("returns the OpenAPI description without a session", async () => {
    const res = await request(app).get("/docs/openapi.yaml").buffer(true);

    expect(res.status).toBe(200);
    expect(res.type).toBe("application/yaml");
  });
});
