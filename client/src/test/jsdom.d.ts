// jsdomは型を同梱していない。features/のテストの道具（testing/harness.ts）で使う分だけを書く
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
        beforeParse?: (window: Window & typeof globalThis) => void;
      },
    );
    readonly window: Window & typeof globalThis;
  }
}
