import { describe, expect, it } from "vitest";
import { INITIAL_NAMES, isInvalid, siteOf } from "./site";

describe("公開するURLとコマンド", () => {
  it("入れた名前から、URLと送り先を作る", () => {
    const site = siteOf({ owner: "Taro-Y", repo: "my.meisai_1", via: "ssh" });
    expect(site.url).toBe("https://taro-y.github.io/my.meisai_1/");
    expect(site.push).toBe(
      [
        "git remote add origin git@github.com:Taro-Y/my.meisai_1.git",
        "git branch -M main",
        "git push -u origin main",
      ].join("\n"),
    );
    expect(site.create).toBe(
      "https://github.com/new?name=my.meisai_1&visibility=public",
    );
  });

  it("HTTPSを選ぶと、送り先がHTTPSの形になる", () => {
    const site = siteOf({ owner: "taro", repo: "meisai", via: "https" });
    expect(site.push).toContain("origin https://github.com/taro/meisai.git\n");
  });

  it("「ユーザー名.github.io」という名前のリポジトリは、URLに名前が付かない", () => {
    const names = { owner: "Taro-Y", repo: "taro-y.github.io" };
    const site = siteOf({ ...names, via: "ssh" });
    expect(site.url).toBe("https://taro-y.github.io/");
    expect(site.push).toContain("Taro-Y/taro-y.github.io.git");
  });

  it("前後の空白は、無いものとして扱う", () => {
    const pasted = { ...INITIAL_NAMES, owner: "taro-y ", repo: " meisai\t" };
    expect(isInvalid(pasted, "owner")).toBe(false);
    expect(isInvalid(pasted, "repo")).toBe(false);
    expect(siteOf(pasted).url).toBe("https://taro-y.github.io/meisai/");
    expect(siteOf(pasted).push).toContain("git@github.com:taro-y/meisai.git\n");
    expect(isInvalid({ ...INITIAL_NAMES, owner: "  " }, "owner")).toBe(false);
  });

  it("空と、使えない文字のときは、代わりの名前にする", () => {
    expect(siteOf(INITIAL_NAMES).url).toBe(
      "https://your-name.github.io/meisai/",
    );
    expect(isInvalid(INITIAL_NAMES, "owner")).toBe(false);

    const broken = { ...INITIAL_NAMES, owner: "@taro_y", repo: "明細; ls" };
    expect(isInvalid(broken, "owner")).toBe(true);
    expect(isInvalid(broken, "repo")).toBe(true);
    expect(siteOf(broken)).toEqual(siteOf(INITIAL_NAMES));
  });
});
