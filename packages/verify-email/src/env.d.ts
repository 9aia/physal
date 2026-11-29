// import.meta.env is a Vite build-time transform; declare the slice we
// read (mirrors packages/ui/react/src/declarations.d.ts).
interface ImportMetaEnv {
  readonly VITE_TURNSTILE_SITE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
