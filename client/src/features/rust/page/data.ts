import { stepFiles } from "../core/step-files";

// docs/pkgはwasm-packが作るので、全コードには並べない
export const FILES = stepFiles(
  import.meta.glob<string>(
    [
      "@tutorials/rust/step-14-page/**/*.{rs,toml,csv,html,css,js}",
      "!**/pkg/**",
    ],
    { query: "?raw", import: "default", eager: true },
  ),
  import.meta.glob<string>("@tutorials/rust/step-13-wasm/**/*.{rs,toml,csv}", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);
