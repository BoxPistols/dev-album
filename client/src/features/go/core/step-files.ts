import { collectSteps } from "@/features/course/core/step-files";

/** 読者が書くファイル */
const SOURCES = import.meta.glob<string>(
  ["@tutorials/go/{step-*,koshin}/**/*.{go,mod,txt,xml,html,css,js}"],
  { query: "?raw", import: "default", eager: true },
);

export const { folders: STEP_FOLDERS, filesOf } = collectSteps(
  SOURCES,
  "koshin",
);
