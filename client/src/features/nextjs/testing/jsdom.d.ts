// jsdomは型を同梱していない。テストの道具（harness.ts）で使う分だけを書く
declare module "jsdom" {
  export class VirtualConsole {}
  type DOMWindow = Window & typeof globalThis;
  export class JSDOM {
    constructor(
      html: string,
      options?: {
        runScripts?: "dangerously";
        pretendToBeVisual?: boolean;
        url?: string;
        virtualConsole?: VirtualConsole;
        beforeParse?: (window: DOMWindow) => void;
      },
    );
    readonly window: DOMWindow;
  }
}
