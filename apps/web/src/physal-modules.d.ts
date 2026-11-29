declare module "virtual:physal/plugins" {
  const plugins: readonly string[];
  export default plugins;
}

declare module "virtual:physal/composition" {
  const composition: {
    drivers?: string;
    theme?: string;
    localPlugins?: string;
  };
  export default composition;
}

declare module "virtual:physal/config" {
  import type { PhysalConfig } from "@physal/config";
  const config: PhysalConfig;
  export default config;
}
