<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/daygleve-logo-dark.svg">
    <img alt="DaygleVE" src="assets/brand/daygleve-logo.svg" width="320" height="77">
  </picture>
</p>

<h1 align="center">DaygleVE-schema</h1>

<p align="center">
Shared API type definitions for the <a href="https://github.com/daygle">DaygleVE</a>
single-node virtualization platform - the <strong>single source of truth</strong> for
every request/response body, enum and error shape that crosses the API boundary
between the backend and the frontend.
</p>

```
┌────────────────────┐         imports Rust crate          ┌────────────────────┐
│  DaygleVE-backend  │  ◀───────────────────────────────   │  DaygleVE-schema   │
│      (Rust)        │                                      │  (types only)      │
└────────────────────┘         imports @daygleve/schema     └────────────────────┘
┌────────────────────┐  ◀───────────────────────────────         ▲
│  DaygleVE-frontend │      (TypeScript bindings)                 │
│    (SvelteKit)     │────────────────────────────────────────────┘
└────────────────────┘
```

## Rules

- **Types only.** No business logic, no I/O, no framework or UI code.
- Every public type derives `Serialize` + `Deserialize` and is annotated with
  `#[typeshare]`.
- Backend and frontend both import from here and never redefine these shapes.

## Layout

| Path                          | Purpose                                         |
| ----------------------------- | ----------------------------------------------- |
| `src/`                        | Canonical Rust type definitions.                |
| `generated/typescript/`       | TS bindings for the `@daygleve/schema` pkg.     |
| `openapi/daygleve.v1.yaml`    | REST endpoint surface (paths, methods, auth).   |
| `scripts/check-bindings.py`   | Checks the TS bindings match the Rust types.    |
| `docs/VERSIONING.md`          | API/SemVer versioning and compatibility rules.  |

## Consuming from the backend (Rust)

```toml
# DaygleVE-backend/Cargo.toml
[dependencies]
daygleve-schema = { git = "https://github.com/daygle/DaygleVE-schema", branch = "main" }
```

## Consuming from the frontend (TypeScript)

```jsonc
// DaygleVE-frontend/package.json
"dependencies": {
  "@daygleve/schema": "github:daygle/DaygleVE-schema#main"
}
```

```ts
import type { Vm, CreateVmRequest, ApiError } from "@daygleve/schema";
```

## Modules

`common` · `auth` · `vm` · `lxc` · `storage` · `network` · `gpu` · `metrics`

## Updating the TypeScript bindings

`generated/typescript/index.ts` is maintained by hand, despite the folder name.
When you change a Rust type, make the same change there, then run:

```sh
cargo build                 # type-check the Rust definitions
./scripts/check-bindings.py # list any differences from the Rust types
```

Commit both changes together. CI runs the same check.

## License

[MIT](LICENSE)
