import { collectSteps } from "@/features/course/core/step-files";

/** 読者が書くファイル。cargoとwasm-packが作るフォルダは除く */
const SOURCES = import.meta.glob<string>(
  ["@tutorials/rust/*/**/*.{rs,toml,csv,html,css,js}", "!**/{target,pkg}/**"],
  { query: "?raw", import: "default", eager: true },
);

export const { folders: STEP_FOLDERS, filesOf } = collectSteps(
  SOURCES,
  "meisai",
);
