# API documentation

## Goal

A person who runs mediateka-api locally can read how every endpoint behaves and try it from the browser, without `curl`.

## Behavior

The feature is ready when:

### Access

- `http://localhost:3000/docs` shows a Swagger UI page, and `http://localhost:3000/docs/openapi.yaml` returns the OpenAPI description.
- Both open without a session.
- Both work without an internet connection.
- `README.md` links to the page.

### Try it out

- "Try it out" sends real requests for every endpoint, including those that change or delete data.
- After a login or registration on the page, requests to `/media` from the page work with no extra step.
- The login example uses the demo user from `README.md`, so it succeeds right after `npm run db:reset`.
- The registration example uses a made-up email that is not in the demo data, such as `new.user@example.com`.
- The `/media/{id}` examples use a valid id that matches no demo item, so an accidental "Execute" on `DELETE` returns 404 and the demo data stays intact.

### Description

- It covers all 9 endpoints: 4 under `/auth` and 5 under `/media`.
- Each endpoint has examples of its requests, responses and errors.
- It states what the API does today, including behavior that `PRD.md` lists as unconfirmed, with no special marking: limits, defaults and every error status match the running API.
- It is in English.
- The Docs section of `CLAUDE.md` says to update `docs/openapi.yaml` when an endpoint changes.

## Edge cases

- **Different `PORT`:** the page sends requests to the port that the server runs on, with no edit to the description.
- **No session:** the page still opens; a "Try it out" request to `/media` or `/auth/me` gets the API's normal 401.
- **Delete from the page:** the item is deleted permanently, with no extra confirmation.
- **Description file missing or invalid:** the server does not start, and the error names the file. Invalid means that the YAML does not parse or that `openapi`, `info` or `paths` is missing. Other mistakes in the description do not stop the server.
- **Description file changed while the server runs:** the page and `/docs/openapi.yaml` show the change after a restart.
- **Unknown list parameter:** the description of `GET /media` says that unknown parameters, such as `?type=movie`, are ignored and the full list is returned.
- **Rating of a completed item:** the description says that it can be replaced but not removed.

## Out of scope

- Changes to existing endpoints, validation or error format.
- Changes to `PRD.md`. Its open questions stay open.
- Sorting by rating and filtering by type. Each is a separate task in `ROADMAP.md` and updates the description itself.
- An automated check that the code and the description match.
- Generating the description from code, or a client from the description.
- API versioning, such as `/v1`.
- Translations of the description.
- A custom page design: the page keeps the standard Swagger UI look.

## Open questions

None.
