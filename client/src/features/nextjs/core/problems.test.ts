import { describe, expect, it } from "vitest";
import { explainMessage } from "./problems";

describe("explainMessage", () => {
  it("途中で切れたJSONの文を、Tailwindの間違いと取り違えない", () => {
    expect(explainMessage("Unterminated string in JSON at position 3 (line 1 column 4)", "server").code).toBe("unknown");
    expect(explainMessage('Unterminated string: "teal;"', "server").code).toBe("tailwind-css");
  });
});
