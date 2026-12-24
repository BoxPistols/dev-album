import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createImages } from "./images";

const ASSETS = { "/zoo.jpg": { width: 2400, height: 1600, kb: 1800, label: "夜の動物園" } };
const { setAttribute } = Element.prototype;

describe("画像の差し替え", () => {
  let images: ReturnType<typeof createImages>;
  beforeAll(() => {
    let count = 0;
    URL.createObjectURL = () => `blob:null/${++count}`;
    images = createImages(ASSETS);
  });
  afterAll(() => {
    HTMLLinkElement.prototype.setAttribute = setAttribute;
    HTMLImageElement.prototype.setAttribute = setAttribute;
  });

  it("タグの途中で区切られて届いても、画像のURLを替える", () => {
    const html = '<p>本</p><img src="/zoo.jpg" alt="a"/><i>b</i><img srcSet="/_next/image?url=%2Fzoo.jpg&amp;w=384&amp;q=75 384w, /_next/image?url=%2Fzoo.jpg&amp;w=640&amp;q=75 640w" src="/_next/image?url=%2Fzoo.jpg&amp;w=640&amp;q=75"/></main>';
    const whole = images.swapHtml(html);
    expect(whole).not.toMatch(/zoo\.jpg/);
    for (let at = 1; at < html.length; at++) expect(images.swapHtml(html.slice(0, at)) + images.swapHtml(html.slice(at))).toBe(whole);
  });

  it("用意の無い画像と、閉じていないほかのタグは、そのまま通す", () => {
    expect(images.swapHtml('<img src="/none.jpg"/><di')).toBe('<img src="/none.jpg"/><di');
    expect(images.swapHtml("v>")).toBe("v>");
  });

  it("写しでは、画像と先読みのURLを元に戻す", () => {
    const box = document.createElement("div");
    const image = document.createElement("img");
    image.src = "/zoo.jpg";
    const link = document.createElement("link");
    link.setAttribute("href", "/zoo.jpg");
    box.append(image, link);
    expect(box.innerHTML).toMatch(/^<img src="blob:[^"]+"><link href="blob:[^"]+">$/);
    images.restore(box);
    expect(box.innerHTML).toBe('<img src="/zoo.jpg"><link href="/zoo.jpg">');
  });

  it("絵の中身が同じ2つの画像でも、それぞれのURLに戻る。一部だけを書き換えた値も戻る", () => {
    const box = document.createElement("div");
    const urls = ["/zoo.jpg", "/_next/image?url=%2Fzoo.jpg&w=2400&q=75", "/_next/image?url=%2Fzoo.jpg&w=2400&q=90"];
    for (const url of urls) {
      const image = document.createElement("img");
      image.src = url;
      box.append(image);
    }
    const last = box.lastElementChild as HTMLImageElement;
    last.srcset = `${last.src} 2400w, /none.jpg 640w`;
    images.restore(box);
    expect([...box.children].map((image) => image.getAttribute("src"))).toEqual(urls);
    expect(last.getAttribute("srcset")).toBe(`${urls[2]} 2400w, /none.jpg 640w`);
  });
});
