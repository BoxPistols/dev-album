import { describe, expect, it, vi } from "vitest";
import { inspect } from "./inspect";

describe("値の種類の名前", () => {
  class Book {
    title = "花";
  }
  class Novel extends Book {}

  it("classから作った物には、いちばん近いclassの名前を付ける", () => {
    expect(inspect(new Book())).toBe("Book { title: '花' }");
    expect(inspect(new Novel())).toBe("Novel { title: '花' }");
    expect(inspect(Object.create(new Novel()))).toBe("Novel {}");
    expect(inspect({ a: { b: { c: new Book() } } })).toBe("{ a: { b: { c: [Book] } } }");
  });

  it("ふつうのオブジェクトと、プロトタイプの無い物には、名前を付けない", () => {
    expect(inspect(Object.create({ a: 1 }))).toBe("{}");
    expect(inspect(Object.assign(Object.create(null), { a: 1 }))).toBe("{ a: 1 }");
    expect(inspect(Object.create(Object.create(null)))).toBe("{}");
    expect(inspect({ a: { b: { c: Object.create(null) } } })).toBe("{ a: { b: { c: [Object] } } }");
    expect(inspect({ constructor: "x" })).toBe("{ constructor: 'x' }");
    expect(inspect(Object.create({ constructor: null }))).toBe("{}");
    expect(inspect(new (class {})())).toBe("{}");
  });

  it("constructorやnameのgetterを動かさない", () => {
    const run = vi.fn(() => Book);
    const near = Object.create(Object.defineProperty({}, "constructor", { get: run }), { a: { value: 1, enumerable: true } });
    expect(inspect(near)).toBe("{ a: 1 }");
    expect(inspect(Object.create(near))).toBe("{}");
    class Named {
      static get name() {
        run();
        return "Named";
      }
    }
    expect(inspect(new Named())).toBe("{}");
    expect(inspect(Named)).toBe("[Function (anonymous)]");
    expect(run).not.toHaveBeenCalled();
  });

  it("文字ではないnameは使わない", () => {
    class Tag {
      static name() {
        return "a";
      }
    }
    expect(inspect(new Tag())).toBe("{}");
    expect(inspect(Tag)).toBe("[Function (anonymous)]");
  });

  it("プロトタイプを調べると失敗するProxyでも、例外を投げない", () => {
    const fail = () => {
      throw new Error("調べられません");
    };
    const proxy = new Proxy({}, { getPrototypeOf: fail });
    expect(inspect(proxy)).toBe("[object]");
    expect(inspect(Object.create(proxy))).toBe("[object]");
  });

  it("自分をプロトタイプだと答え続けるProxyでも、終わる", () => {
    let read = false;
    const proto: object = new Proxy(
      {},
      {
        getOwnPropertyDescriptor: () => {
          read = true;
          return undefined;
        },
        getPrototypeOf: () => (read ? proto : null),
      },
    );
    expect(inspect(Object.create(proto))).toBe("[object]");
  });
});
