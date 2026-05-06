# ADR 0001 — Persistent configuration lives in a content-type, not `strapi.store`

- Status: accepted
- Date: 2026-05-06
- Deciders: plugin maintainers

## Context

The plugin needs to persist Excel-export configurations (one per Strapi collection) somewhere durable. Each configuration carries arbitrary JSON (columns, relations, filters), an enabled flag, an `allowedRoles` whitelist, and audit metadata.

We considered four options:

1. **`config/plugins.js`** — the v1 approach. Edits require redeploy, no RBAC, no audit, no UI, no per-row gating.
2. **`strapi.store({ type: 'plugin', name: ... })`** — Strapi's built-in key-value store, used by `@strapi/plugin-documentation`. Simple but stores a single blob, no per-row permissions, no built-in audit, not queryable.
3. **A custom DB table accessed via raw SQL** — full control but bypasses Strapi's ORM, RBAC engine, and admin-panel infrastructure.
4. **A plugin-owned content-type, hidden from CTB and Content Manager** — uses Strapi's ORM, RBAC engine (per-action permissions register with the standard provider), gets `createdBy` / `updatedBy` / timestamps for free, and remains queryable.

## Decision

Use a plugin content-type called `excel-export-config`, declared in `server/src/content-types/excel-export-config/schema.js` and hidden from both Content Manager and Content Type Builder via `pluginOptions`. The plugin's own admin UI (`/admin/settings/excel-export`) is the only sanctioned path to read/write rows.

## Consequences

**Pros**

- RBAC granularity per HTTP verb maps naturally to Strapi's permission actions (`settings.{read,create,update,delete}`).
- Audit trail (`created_by_id`, `updated_by_id`, `updated_at`) is automatic.
- Per-row `allowedRoles` whitelist composes cleanly with route-level permissions (defense in depth).
- The schema lives in git (versioned with the plugin code) — no risk of an admin's tweak to the DB drifting from the codebase contract.

**Cons**

- Adds one table to the host database (`excel_export_configs`). Migration is automatic in dev (sqlite) and trivial in prod (one CREATE TABLE).
- Slightly heavier setup than a single `core_store` row. Worth it for the per-row capabilities.

**Migration**

- Bootstrap reads the legacy `config/plugins.js` block on first boot and seeds it into the new content-type. Subsequent edits via the admin UI are authoritative; the legacy block is treated as a fallback (to be removed in v3.0.0 — see ADR 0003).
