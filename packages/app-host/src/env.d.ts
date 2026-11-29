// import.meta.env is declared the same way vite/client declares it —
// when vite/client types are also loaded the two ImportMetaEnv
// declarations merge (vite declares the same props), so this stays
// compatible in consuming apps. import.meta.glob is intentionally NOT
// declared: plugin discovery is the consumer's job, not this package's.
interface ImportMetaEnv {
  PROD: boolean;
  DEV: boolean;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
