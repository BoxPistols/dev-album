import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { LOADING } from "../core/meisai";
import MeisaiApp from "./MeisaiApp";

// 読み込みが終わらないままにする
vi.mock("@tutorials/rust/meisai/docs/pkg/meisai.js", () => ({
  default: () => new Promise(() => {}),
}));

it("読み込んでいる間も、サンプルの結果を出しておく", () => {
  render(<MeisaiApp />);
  expect(screen.getByRole("status").textContent).toContain(LOADING);
  // 毎月続いている支払いの、1年分の合計
  screen.getByText("110,880円");
});
