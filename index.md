# physal

A plugin-driven application framework for Effect-TS on Vite.

Physal is a **framework**, not a library: it ships the kernel, the
plugin runtime, generic infrastructure ports and adapters, a UI kit,
codegen, and the `physal()` Vite plugin that composes a consumer app
from an explicit plugin list in `physal.config.ts` — tree-shakeable
by construction.

> **Status: scaffold.** The workspace, config contract, codegen
> emitters, and `physal()` plugin skeleton are in place; plugin
> packages land with the migration from `ktbhealth/product`.

## Where to start

- New here? → [Your first physal app](/tutorials/getting-started)
- Want a task done? → [How-to guides](/how-to/compose-plugins)
- Understanding the design? → [Architecture](/explanation/architecture)
- Looking something up? → [Reference](/reference/packages)
