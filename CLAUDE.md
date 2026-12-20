# mediateka-api

REST API for personal media lists. It runs only locally.

## Docs

- `PRD.md`: product features, business rules and open questions. Read it before you add or change a feature, an endpoint, validation, or the behavior of status, rating or completion date.
- `ROADMAP.md`: read it when you pick, start or finish a planned task.
- `docs/openapi.yaml`: OpenAPI description of the API. When you add, change or remove an endpoint, update it in the same change.
- `specs/`: feature specifications, one file per feature. Read the feature's file before you plan, implement, test or review that feature.

## Checks

Run all three after every change:

- `npm run typecheck`
- `npm run lint`
- `npm run format:check` (also covers Markdown)

## Reuse these

Each module in `src/` goes router → controller → service. Extend the existing helper or schema when it almost fits.

| Need                           | Use                                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Validate body, query or params | `validate({ body, query, params })` in `src/middleware/validate.ts`                                    |
| Require a logged-in user       | `authenticate` in `src/middleware/authenticate.ts`; `mediaRouter` already applies it to all its routes |
| Get the current user           | `getAuthUser(res)` in `src/middleware/authenticate.ts`                                                 |
| Read, set or clear the session | `readSessionToken`, `setSessionCookie`, `clearSessionCookie` in `src/middleware/authenticate.ts`       |
| Hash a session token           | `hashToken` in `src/helpers/hash-token.ts`                                                             |
| Set status, rating, completion | `applyCompletionRule` in `src/media/completion-rule.ts`                                                |
| Return a media item            | `mediaSelect` in `src/media/media.service.ts`; it keeps `userId` out of responses                      |
| Return an HTTP error           | `throw createError(status, message)` from `http-errors`; `errorHandler` formats it                     |
| Return a 400 for a field       | Throw a `ZodError` with `path`, as `applyCompletionRule` does; the response then has `errors.<field>`  |
| Query the database             | `prisma` in `src/db/prisma.ts`                                                                         |
| Read an environment variable   | `env` in `src/config/env.ts`; add new variables to its schema and to `.env.example`                    |

Zod schemas:

- `src/media/media.schema.ts`: `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema`. Input types are inferred there too.
- `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema`.

## Pitfalls

- **Validated input:** `validate` writes the parsed body to `req.body`, but the parsed query and params to `res.locals.query` and `res.locals.params`. `req.query` and `req.params` stay raw strings.
- **Ownership:** put `userId` in the `where` of every media query. Another user's item returns 404, the same as a missing one.
- **Rating and completion date:** the database has no CHECK constraints, so only the app enforces these rules. Send every write of `status`, `rating` or `completedAt` through `applyCompletionRule`.
- **Unknown fields:** body schemas are strict and return 400. `listMediaQuerySchema` is not strict, so an unknown query parameter is silently ignored.
- **Prisma imports:** import the client from `generated/prisma/client.ts` and enums from `generated/prisma/enums.ts`, not from `@prisma/client`. `generated/` is gitignored build output: change `prisma/schema.prisma` and regenerate.
- **Data loss:** `npm run db:reset` deletes all data in the database from `.env`. Prisma CLI commands load the same `.env`. Ask the user before you run one that changes the database.
- **Login timing:** `login` compares against `DUMMY_PASSWORD_HASH` when the email is unknown, so that response time does not reveal which emails exist. Keep that comparison.
