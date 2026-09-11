import { config } from 'dotenv'
import { defineConfig } from 'prisma/config'

config({ path: '.env.local' })

/**
 * The direct (session-pooler, port 5432) connection, or undefined.
 *
 * ── Why this is read directly and not through prisma/config's `env()` ──
 * `env('DIRECT_URL')` resolves eagerly, while this file is being loaded,
 * and throws `PrismaConfigEnvError` when the variable is absent. That
 * happens *before* the CLI has looked at which command you ran — so a
 * missing DIRECT_URL broke every Prisma command equally, including the
 * ones that never open a connection.
 *
 * `prisma generate` is exactly such a command: it reads schema.prisma and
 * writes the client into src/generated. It needs no database at all. But
 * because it could not get past this config file, it failed anywhere the
 * variable was not set:
 *
 *   - CI. src/generated is gitignored, so the workflow must generate the
 *     client before it can typecheck, lint, test or build — and it has no
 *     DIRECT_URL secret, because it has no reason to reach the database.
 *     Every CI run in this repository's history failed on that step.
 *   - A fresh clone, before anyone has written .env.local.
 *   - A Codespace attaching before its secrets are injected.
 *
 * `datasource` is documented as optional and "required for migration /
 * introspection commands" only, so omitting it when the URL is absent is
 * the supported shape rather than a workaround. Commands that genuinely
 * need a connection still get one whenever the variable is set, and when
 * it is not they now fail with Prisma's own message naming the missing
 * datasource — which points at the real problem — instead of a config
 * module that would not load.
 *
 * ⚠️ Do not "simplify" this back to `env('DIRECT_URL')`. It reads more
 * neatly and it takes CI red again.
 */
const directUrl = process.env.DIRECT_URL

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // Lets `prisma migrate reset` / `prisma db seed` run the seed script.
    seed: 'tsx prisma/seed.ts',
  },
  ...(directUrl ? { datasource: { url: directUrl } } : {}),
})
