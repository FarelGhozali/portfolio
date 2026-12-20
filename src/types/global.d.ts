interface GsapTweenLike {
  kill(): void;
}

interface GsapTimelineLike {
  kill(): void;
  to(targets: unknown, vars: Record<string, unknown>, position?: number | string): GsapTimelineLike;
  fromTo(
    targets: unknown,
    fromVars: Record<string, unknown>,
    toVars: Record<string, unknown>,
    position?: number | string
  ): GsapTimelineLike;
  call(callback: () => void, params?: unknown[], position?: number | string): GsapTimelineLike;
}

interface GsapLike {
  timeline(vars?: Record<string, unknown>): GsapTimelineLike;
  set(targets: unknown, vars: Record<string, unknown>): void;
  to(targets: unknown, vars: Record<string, unknown>): GsapTweenLike;
  fromTo(
    targets: unknown,
    fromVars: Record<string, unknown>,
    toVars: Record<string, unknown>
  ): GsapTweenLike;
}

declare global {
  interface Window {
    __contourGridBound?: boolean;
    __lenis?: {
      on?: (event: string, cb: () => void) => void;
      off?: (event: string, cb: () => void) => void;
    };
    gsap?: GsapLike;
  }
}

export {};
