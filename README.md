# @sonatel/strapi-plugin-excel-export

A Strapi v5 plugin that lets administrators export any configured collection as an `.xlsx` file. Configuration is managed in the admin UI and gated by Strapi's native RBAC system — no `config/plugins.js` blocks required (though they remain supported as a one-shot seed source on first boot).

> **Status — v3.0.0-alpha.0.** The export pipeline, RBAC, persistent configuration content-type, settings UI, audit log, and tokenized file-name templates are all in place. The pre-v1 `excel.config` namespace and the deprecated `/get/*` routes have been removed.

---

## What it does

For each Strapi collection registered with the plugin, an admin can:

- Pick the collection from a dropdown filtered by their RBAC permissions.
- Preview the rows the workbook will contain (server-paginated).
- Download an `.xlsx` workbook with one sheet, formatted columns, and a frozen header row.

A configuration declares which scalar columns and which related-entity columns end up in the workbook. The plugin handles single-object relations, array relations (joined by space), and nested relations up to two levels deep. Validation runs at save time.

Three security layers protect the export endpoints:

1. **Route-level RBAC** — `admin::hasPermissions` policy on every route, gated by one of six action UIDs registered by the plugin.
2. **Row-level RBAC** — each configuration carries an `allowedRoles` whitelist; callers must intersect it (empty = open to anyone with the capability).
3. **Disabled flag** — configs can be soft-disabled without being deleted.

---

## Setup

**Prerequisites**

- Node ≥20 (Strapi 5 requirement)
- Yarn — the project uses Yarn workspaces conventions; do not introduce npm or pnpm.
- A host Strapi v5 application (`@strapi/strapi ^5.30.1`).

**Install**

```bash
yarn add @sonatel/strapi-plugin-excel-export
```

Enable in your host app's `config/plugins.js`:

```js
module.exports = () => ({
  'strapi-plugin-excel-export': { enabled: true },
});
```

That's it. On first boot the plugin:

- Registers six RBAC actions visible under **Settings → Administration Panel → Roles**.
- Registers a hidden content-type `excel-export-config` that backs the configuration store.
- Seeds any pre-existing `config/plugins.js` entries into the new content-type (a one-shot migration; subsequent edits via the admin UI are authoritative).

**Grant permissions**

In the admin panel, for each role that should use the plugin, enable some combination of:

| Section  | Action                | What it grants                                |
| -------- | --------------------- | --------------------------------------------- |
| Plugins  | Access                | See the plugin's menu link.                   |
| Plugins  | Run an Excel export   | Hit `/export/preview` and `/export/download`. |
| Settings | Read configurations   | Open the Settings → Excel Export page.        |
| Settings | Create configurations | `POST /configs`                               |
| Settings | Update configurations | `PUT /configs/:uid`                           |
| Settings | Delete configurations | `DELETE /configs/:uid`                        |

---

## Structure

```
strapi-plugin-excel-export/
├── server/
│   ├── src/
│   │   ├── bootstrap.js              # registers RBAC actions, seeds legacy configs
│   │   ├── constants.js              # PLUGIN_ID, RBAC actions, MIME types, defaults
│   │   ├── content-types/
│   │   │   └── excel-export-config/  # schema + lifecycle validation hooks
│   │   ├── controllers/              # thin orchestrators (export, config, meta)
│   │   ├── errors/                   # domain errors + http-errors-plus factories
│   │   ├── policies/
│   │   │   └── is-config-allowed.js  # row-level RBAC layered on hasPermissions
│   │   ├── routes/admin/             # type:'admin' route modules (export, config, meta)
│   │   ├── services/                 # one file per responsibility, ≤50-line functions
│   │   │   ├── relation-mapper.service.js
│   │   │   ├── query-builder.service.js
│   │   │   ├── data-shaper.service.js
│   │   │   ├── workbook.service.js
│   │   │   ├── config-validator.service.js
│   │   │   ├── config-resolver.service.js
│   │   │   ├── permissions.service.js
│   │   │   └── export.service.js
│   │   └── utils/                    # logger + deep-get helper
│   └── tests/                        # Jest unit + integration suites
├── admin/
│   ├── src/                          # React admin pages, hooks, services
│   └── tests/                        # @testing-library/react component tests
├── package.json
├── jest.config.cjs                   # two projects: server (node) + admin (jsdom)
└── ...                               # .eslintrc.cjs, .prettierrc, .husky/, etc.
```

The plugin follows strict layer discipline: **routes → controllers → services → ORM**. Controllers contain no business logic — only request validation, dependency resolution, and response shaping. Services are pure functions wherever possible (only `config-resolver`, `permissions`, and `export` need a Strapi instance).

---

## Test

```bash
yarn install
yarn test                  # full suite
yarn test:watch            # TDD-friendly
yarn test:coverage         # generates coverage/ report
```

Coverage thresholds (enforced in CI):

- `server/src/services/**` — 80% lines/statements, 75% branches
- `server/src/utils/**` — 80% lines/statements, 75% branches
- Global — 60% lines/statements, 50% branches

Lint and format checks:

```bash
yarn lint                  # ESLint
yarn lint:fix              # auto-fix
yarn format:check          # Prettier verification
yarn format                # auto-format
yarn verify                # lint + format-check + test + build (everything)
```

Pre-commit hooks (via Husky + lint-staged) run lint and format on every staged file. To install them after a fresh clone:

```bash
yarn install               # `prepare` script wires Husky automatically
```

---

## Deploy

The plugin is published to npm under the `@sonatel` scope. CI/CD runs through the Sonatel Jenkins pipeline (`Jenkinsfile`).

To publish a new version:

1. Cut a feature branch from `develop`. Commit using conventional commits (`feat:`, `fix:`, `chore:`, etc.). Keep commits scoped — no AI-generated co-author trailers, no AI tooling files in the repo.
2. Open a PR against `develop`. CI will run `yarn lint`, `yarn test`, and `yarn build`.
3. Merge to `develop`, then to `master`. Jenkins auto-bumps the `package.json` version on `master` and publishes to the npm registry.
4. Bump the dependency in any consumer (e.g. `ccms`) with `yarn add @sonatel/strapi-plugin-excel-export@^x.y.z`.

For a host application using this plugin:

- Production: regular Strapi build/start (`yarn build && yarn start`). The plugin's bootstrap step is idempotent — already-seeded configs are not re-seeded on subsequent boots.
- Database: the plugin adds two tables (`excel_export_configs`, `excel_export_audit`). Both auto-migrate via Strapi's schema sync.

---

## Migration paths

### From v1.x → v3.x (skipping v2)

1. While still on v1.x, upgrade ccms (or your host app) **once** to a v2.x release. This lets the bootstrap seeder copy any `config/plugins.js` entries into the new `excel_export_configs` content-type.
2. Verify configurations look right in **Settings → Excel Export**.
3. Bump to `3.0.0-alpha.0` (or later).

### From v2.x → v3.x

- The pre-v1 `excel.config` namespace is removed. Anyone still on it (extremely unlikely — it predates the npm package) needs to migrate to the standard `plugin::strapi-plugin-excel-export` namespace.
- The `/get/dropdown/values`, `/get/table/data`, and `/download/excel` routes are removed. The new admin UI uses `/export/configs`, `/export/preview`, `/export/download`. External callers must update their URLs.
- `config/plugins.js` blocks are still honoured **as a one-shot seed source** on a fresh database. Once a config is present in the DB it becomes authoritative and edits should go through the admin UI.

---

## File-name templates

Each configuration can declare a `fileNameTemplate` that's expanded at download time. Tokens:

| Token         | Expands to                                 |
| ------------- | ------------------------------------------ |
| `{uid}`       | Sanitised content-type uid                 |
| `{date}`      | `DD-MM-YYYY` (host timezone)               |
| `{time}`      | `HH-mm-ss`                                 |
| `{datetime}`  | `DD-MM-YYYY-HH-mm-ss`                      |
| `{rowCount}`  | Number of rows in the export               |
| `{requestor}` | Sanitised local-part of the caller's email |

Example: `orders-{date}-{rowCount}rows` → `orders-06-05-2026-128rows.xlsx`. Unknown tokens are kept verbatim. The `.xlsx` extension is appended if absent.

---

## Audit log

Every download attempt — success or failure — appends a row to `excel_export_audit` with `uid`, `requestor`, `rowCount`, `durationMs`, `correlationId`, `success`, and `errorCode` (when applicable). No request bodies, no PII beyond the email already captured in admin logs. The log is exposed at `GET /strapi-plugin-excel-export/audit?limit=&offset=&uid=` and gated by the `audit.read` permission.

---

## License

MIT.
