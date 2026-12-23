import { resolve } from "node:path";
import { expect, it } from "vitest";
import { readProject } from "../core/record-input";
import { PROJECT_FILES } from "./folder";

const STEP = resolve(
  import.meta.dirname,
  "../../../../../tutorials/rust/step-04-setup",
);

it("図に並べたファイルは、このページを終えたときのフォルダにあるものと同じ", () => {
  const shown = PROJECT_FILES.map((file) => file.name).filter(
    (name) => !name.endsWith("/"),
  );
  expect(shown.sort()).toEqual(readProject(STEP).map(([name]) => name));
});
