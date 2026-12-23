import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { getSourcesForPage } from "@/data/sources";
import PageLayout from "./PageLayout";

function renderAt(path: string) {
  const { hook } = memoryLocation({ path });
  render(
    <Router hook={hook}>
      <PageLayout>
        <p>本文</p>
      </PageLayout>
    </Router>,
  );
}

describe("3Dのページの枠", () => {
  // 出典は、登録するだけでは画面に出ない。枠が出典欄を描いていることを確かめる
  it.each(["/threejs/ocean/gerstner", "/threejs/game-dev/terrain"])("%sに、登録した出典へのリンクが出る", async (path) => {
    renderAt(path);
    expect(await screen.findByText("このページの出典")).toBeTruthy();
    const links = [...document.querySelectorAll("a[href^='http']")].map((link) => link.getAttribute("href"));
    for (const { url } of getSourcesForPage(path)) if (url) expect(links).toContain(url);
  });
});
