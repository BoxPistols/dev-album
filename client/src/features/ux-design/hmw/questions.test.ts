import { expect, it } from "vitest";
import { CHALLENGES, summarize } from "./questions";

it.each(CHALLENGES)(
  "$label: 狭い問いは話題が1つ、広い問いは効く案が減る",
  ({ questions }) => {
    const [narrow, middle, wide] = questions.map(summarize);
    expect(narrow.topics).toBe(1);
    expect(middle).toEqual({ ideas: 4, topics: 4, helps: 4 });
    expect(wide.topics).toBe(4);
    expect(wide.helps).toBe(1);
  },
);
