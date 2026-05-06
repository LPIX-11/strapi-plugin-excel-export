# ADR 0003 — Two-tier config resolution with DB winning

- Status: accepted
- Date: 2026-05-06
- Deciders: plugin maintainers

## Context

The v1 plugin read configs from one place: `config/plugins.js`. v2 introduces a content-type-backed configuration store (ADR 0001) but consumers — most notably ccms — already declare configs in `config/plugins.js` for two e-shop content-types. We need a migration story that keeps those configs working through the upgrade without forcing a flag day.

## Decision

`config-resolver.service.js` looks up configs across two tiers, in order, and returns the first match:

1. **DB rows** in the `excel_export_configs` content-type (canonical from v2 onwards).
2. **`strapi.config.get('plugin::strapi-plugin-excel-export')`** — the modern `config/plugins.js` block, used as a one-shot seed source on a fresh database.

On bootstrap, configs found in tier 2 but missing from tier 1 are seeded into the DB, and a deprecation warning is logged. Subsequent edits via the admin UI mutate tier 1 only; tier 2 remains frozen unless the host edits its `config/plugins.js`.

The pre-v1 `excel` namespace (tier 3 in early v2.x drafts) was removed in v3.0.0 — see migration plan below.

## Consequences

**Pros**

- ccms upgrades from v1 to v2 with no config changes required; the seeder makes the migration transparent.
- Editors can switch a config's source from `plugins.js` to the admin UI on their own schedule (the DB row, once written, takes precedence).
- The fallback chain is explicit and documented in one place.

**Cons**

- Two sources of truth for the duration of v2.x. Consumers must remember that an admin-UI edit overrides their `plugins.js`.
- Deprecation must be enforced eventually — see migration plan below.

**Migration plan**

- v2.0.0–v2.x — three tiers active; bootstrap warns on every legacy entry found.
- v3.0.0 (current) — pre-v1 `excel` namespace removed; deprecated `/get/*` routes removed. The `config/plugins.js` block remains as a one-shot seed source on a fresh DB.
- v4.0.0 (future, no fixed date) — `config/plugins.js` block removed entirely; only the DB content-type remains. The roadmap will reassess once consumer telemetry shows nobody uses the seed path anymore.
