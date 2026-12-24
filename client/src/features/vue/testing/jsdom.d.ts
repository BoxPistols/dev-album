// jsdomは型を同梱していない。テストの道具（harness.ts）で使う分だけを書く
declare module "jsdom" {
  export class VirtualConsole {}
  export class JSDOM {
    constructor(
      html: string,
      options?: {
        runScripts?: "dangerously";
        pretendToBeVisual?: boolean;
        url?: string;
        virtualConsole?: VirtualConsole;
        beforeParse?: (window: Window & { eval(code: string): void }) => void;
      },
    );
    readonly window: Window;
  }
}
