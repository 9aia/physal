#!/usr/bin/env bun
import { emitAll } from "../../../packages/codegen/src/index.ts";
import { loadPhysalConfig } from "../../../packages/config/src/index.ts";

/**
 * physal — framework CLI.
 *
 *   physal gen [--root <dir>]   emit .physal/*.gen.ts (same emitters
 *                               the @physal/vite plugin runs)
 */
async function main(argv: string[]): Promise<number> {
  const [cmd, ...rest] = argv;
  switch (cmd) {
    case "gen": {
      const rootFlag = rest.indexOf("--root");
      const root = rootFlag >= 0 ? rest[rootFlag + 1]! : process.cwd();
      const config = await loadPhysalConfig(root);
      const { files } = emitAll(config, root);
      for (const f of files) console.log(`generated ${f}`);
      return 0;
    }
    default:
      console.error("usage: physal gen [--root <dir>]");
      return cmd ? 1 : 0;
  }
}

process.exit(await main(process.argv.slice(2)));
