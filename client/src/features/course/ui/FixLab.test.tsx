import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { FIXES } from "@/features/rust/borrow/data";
import FixLab from "./FixLab";

it("直し方を選び直すと、前の直し方の結果を消す", () => {
  const fix = FIXES.add;
  render(<FixLab fix={fix} />);
  const [first, second] = screen.getAllByRole("radio");
  const result = screen.getByRole("status");

  fireEvent.click(first);
  fireEvent.click(
    screen.getByRole("button", { name: "この直し方の結果を見る" }),
  );
  expect(result.textContent).toContain(fix.choices[0].why);

  fireEvent.click(second);
  expect(result.textContent).toBe("ボタンを押すと、ここに結果が出ます");
});
