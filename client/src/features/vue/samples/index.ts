import type { VueExercise, VueSample } from "../core/types";
import * as components from "./components";
import * as composables from "./composables";
import * as computedWatch from "./computed-watch";
import * as home from "./home";
import * as latestFeatures from "./latest-features";
import * as lifecycle from "./lifecycle";
import * as nuxt from "./nuxt";
import * as pinia from "./pinia";
import * as propsEmits from "./props-emits";
import * as provideInject from "./provide-inject";
import * as reactivity from "./reactivity";
import * as router from "./router";
import * as scriptSetup from "./script-setup";
import * as setup from "./setup";
import * as sfcStyling from "./sfc-styling";
import * as templateSyntax from "./template-syntax";

const modules: Record<string, VueSample | VueExercise>[] = [
  home,
  setup,
  templateSyntax,
  reactivity,
  components,
  propsEmits,
  scriptSetup,
  computedWatch,
  lifecycle,
  composables,
  provideInject,
  router,
  pinia,
  sfcStyling,
  latestFeatures,
  nuxt,
];
const all = modules.flatMap((module) => Object.values(module));

/** テスト用。教材で使うすべての見本と問題。ページは、使うものだけを直に読み込む */
export const ALL_SAMPLES = all.filter(
  (item): item is VueSample => "missions" in item,
);
export const ALL_EXERCISES = all.filter(
  (item): item is VueExercise => "checks" in item,
);
