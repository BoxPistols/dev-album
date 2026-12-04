import { describe, expect, it, vi } from "vitest";
import { handleVitePreloadError } from "./vite-preload-error";

describe("handleVitePreloadError", () => {
  it("prevents the preload error and reloads the page", () => {
    const event = new Event("vite:preloadError", { cancelable: true });
    const reload = vi.fn();

    handleVitePreloadError(event, reload);

    expect(event.defaultPrevented).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
  });
});
