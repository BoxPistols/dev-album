import { withOutputs } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";

export const RUNS = withOutputs(SPECS, recorded);
