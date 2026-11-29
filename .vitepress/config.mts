import { defineConfig } from "vitepress";
import llmstxt from "vitepress-plugin-llms";

export default defineConfig({
  vite: {
    plugins: [llmstxt()],
  },
  title: "physal",
  description:
    "plugin-driven application framework — Effect-TS services on Vite",
  base: "/physal/",
  srcExclude: ["README.md"],
  themeConfig: {
    search: { provider: "local" },
    nav: [
      { text: "9aia", link: "https://9aia.com", target: "_blank" },
      { text: "Getting Started", link: "/tutorials/getting-started" },
      { text: "Explanation", link: "/explanation/architecture" },
      { text: "Reference", link: "/reference/packages" },
      {
        text: "LLMs",
        items: [
          { text: "llms.txt", link: "https://9aia.com/physal/llms.txt", target: "_blank" },
          { text: "llms-full.txt", link: "https://9aia.com/physal/llms-full.txt", target: "_blank" },
        ],
      },
    ],
    sidebar: [
      {
        text: "Tutorials",
        items: [{ text: "Your first physal app", link: "/tutorials/getting-started" }],
      },
      {
        text: "How-to",
        items: [
          { text: "Compose plugins in physal.config.ts", link: "/how-to/compose-plugins" },
          { text: "Run codegen with physal gen", link: "/how-to/run-codegen" },
          { text: "Add a local plugin", link: "/how-to/add-local-plugin" },
          { text: "Extend arch-lint for your repo", link: "/how-to/extend-arch-lint" },
        ],
      },
      {
        text: "Explanation",
        items: [
          { text: "Architecture", link: "/explanation/architecture" },
          { text: "Concepts", link: "/explanation/concepts" },
          { text: "Boundaries", link: "/explanation/boundaries" },
          { text: "Decisions", link: "/explanation/decisions" },
        ],
      },
      {
        text: "Reference",
        items: [{ text: "Packages", link: "/reference/packages" }],
      },
    ],
    socialLinks: [{ icon: "github", link: "https://github.com/9aia/physal" }],
  },
});
