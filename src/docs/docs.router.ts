import { join } from "node:path";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { readOpenApiFile } from "./openapi-file.ts";

// Read once, on import: a missing or invalid file stops the server at startup.
const openApiYaml = readOpenApiFile(
  join(import.meta.dirname, "../../docs/openapi.yaml"),
);

export const docsRouter = Router();

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.type("application/yaml").send(openApiYaml);
});
docsRouter.use(swaggerUi.serve);
docsRouter.get(
  "/",
  swaggerUi.setup(undefined, {
    swaggerUrl: "/docs/openapi.yaml",
    // Keep the page offline: no requests to the online Swagger validator.
    swaggerOptions: { validatorUrl: null },
  }),
);
