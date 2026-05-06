# ADR 0002 — RBAC via `admin::hasPermissions` + row-level policy

- Status: accepted
- Date: 2026-05-06
- Deciders: plugin maintainers

## Context

The v1 plugin shipped routes with `auth: false` and no policies — anyone with network access to the Strapi host could pull data via `GET /strapi-plugin-excel-export/download/excel?uid=...`. This was a real exfiltration risk in production deployments.

We needed a security model that:

- Authenticates every request as an admin session (no public surface).
- Authorises each capability (read configs, edit configs, run an export) independently so admins can grant fine-grained access.
- Optionally restricts a specific export configuration to specific roles, beyond the capability check.

## Decision

Two layers, both standard Strapi 5 primitives:

1. **Capability-level RBAC** — every route is `type: 'admin'` and gated by `admin::hasPermissions` with one of six action UIDs registered by the plugin in its `bootstrap` hook:
   - `plugin::strapi-plugin-excel-export.access` — see the menu link
   - `plugin::strapi-plugin-excel-export.export.run` — run/preview/download
   - `plugin::strapi-plugin-excel-export.settings.{read,create,update,delete}` — settings UI CRUD
     This mirrors the pattern used by `@strapi/plugin-documentation` and `@sonatel/strapi-plugin-state-workflows`.

2. **Row-level RBAC** — export routes additionally chain a custom policy `plugin::strapi-plugin-excel-export.is-config-allowed` that loads the requested config and checks its `allowedRoles` whitelist against the caller's role codes. Empty whitelist means "any caller with `export.run` may run this export".

## Consequences

**Pros**

- Aligns with Strapi's own conventions — admins manage permissions in the same UI they use for every other plugin.
- Defense in depth: even an admin with `export.run` can't pull a config they're not whitelisted on.
- All routes auto-require an admin session — the v1 data-leak is closed.

**Cons**

- The row-level policy adds one DB read per export request. Negligible at expected scale; can be cached if it ever isn't.
- A `403 Forbidden` becomes ambiguous (capability missing vs row-level whitelist miss). The error responses include a `code` discriminator (`ROLE_NOT_ALLOWED` for row-level) so clients can disambiguate.
