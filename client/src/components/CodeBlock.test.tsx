import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CodeBlock from "./CodeBlock";

const lines = (count: number) => Array.from({ length: count }, (_, i) => `line${i + 1}`).join("\n");

describe("CodeBlock", () => {
  it("40行までのコードは、そのまま出す", () => {
    render(<CodeBlock code={lines(40)} title="短い" />);
    expect(screen.queryByRole("button", { name: /行を開く/ })).toBeNull();
    expect(screen.getByRole("region").style.maxHeight).toBe("");
  });

  it("40行を超えるコードは畳み、隠れた行もページ内の検索で見つかるように残す", () => {
    render(<CodeBlock code={lines(41)} title="長い" />);
    const body = screen.getByRole("region");
    expect(body.style.maxHeight).not.toBe("");
    expect(body.textContent).toContain("line41");

    fireEvent.click(screen.getByRole("button", { name: "全41行を開く" }));
    expect(body.style.maxHeight).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "コードを畳む" }));
    expect(body.style.maxHeight).not.toBe("");
  });
});
