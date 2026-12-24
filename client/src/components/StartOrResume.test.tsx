import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { getManualPages } from "@/lib/navigation";
import StartOrResume from "./StartOrResume";

const [, first, second] = getManualPages("react");

describe("StartOrResume", () => {
  beforeEach(() => localStorage.clear());

  it("記録が無い人には、最初の行き先を出す", () => {
    render(<StartOrResume />);
    expect(screen.getByRole("heading", { name: "はじめてならここから" })).toBeTruthy();
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/react/react-basics/hello-react",
      "/training",
      "/learning",
    ]);
  });

  it("前に開いたページを完了していれば、次のページへの「続きから」と記録を出す", () => {
    localStorage.setItem("last-page", JSON.stringify(first.path));
    localStorage.setItem("completed-pages", JSON.stringify([first.path]));
    localStorage.setItem("solved-challenges", JSON.stringify(["/training#A", "/training#B"]));
    render(<StartOrResume />);
    expect(screen.getByRole("heading", { name: "続きから" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "続きを開く" }).getAttribute("href")).toBe(second.path);
    expect(screen.getByText("解いたコード問題").nextElementSibling?.textContent ?? "").toBe("2問");
  });
});
