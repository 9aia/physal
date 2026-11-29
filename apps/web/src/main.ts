import plugins from "virtual:physal/plugins";
import composition from "virtual:physal/composition";
import physalConfig from "virtual:physal/config";

const app = document.querySelector<HTMLDivElement>("#app")!;
app.textContent = `physal harness — ${plugins.length} plugins, config keys: ${Object.keys(physalConfig).join(",") || "(none)"}`;
console.log("physal composition:", composition);
