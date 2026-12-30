// Copied from demo-web-konva/src/testing by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
/** One recorded call on the fake 2D context, with the state that matters for drawing at that moment. */
export interface DrawCall {
  readonly method: string;
  readonly args: readonly unknown[];
  readonly lineDash: readonly number[];
}

export interface RecordingContext {
  readonly ctx: CanvasRenderingContext2D;
  readonly calls: DrawCall[];
  /** calls of one method, e.g. 'fillText'; property assignments are recorded as 'set:<name>' */
  of(method: string): DrawCall[];
}

const GRADIENT = {addColorStop: () => undefined};

/**
 * A CanvasRenderingContext2D stand-in for jsdom (which has no canvas): every method call is recorded, text is
 * measured as 10 px per character, gradients and patterns are inert. Property assignments are recorded too and
 * can be read back.
 */
export function recordingContext(): RecordingContext {
  const calls: DrawCall[] = [];
  const props: Record<string | symbol, unknown> = {};
  let lineDash: readonly number[] = [];
  const special: Record<string, (...args: unknown[]) => unknown> = {
    measureText: text => ({width: String(text).length * 10}),
    createLinearGradient: () => GRADIENT,
    createRadialGradient: () => GRADIENT,
    createConicGradient: () => GRADIENT,
    // Konva reads one pixel when it creates a shape (hit colors)
    getImageData: () => ({data: new Uint8ClampedArray(4)}),
    createPattern: () => null,
    setLineDash: segments => {
      lineDash = [...(segments as number[])];
    },
    getLineDash: () => lineDash,
  };
  const ctx = new Proxy(props, {
    get: (target, key) => {
      if (key in target) {
        return target[key];
      }
      if (typeof key !== 'string') {
        return undefined;
      }
      return (...args: unknown[]) => {
        calls.push({method: key, args, lineDash});
        return special[key]?.(...args);
      };
    },
    set: (target, key, value) => {
      target[key] = value;
      calls.push({method: `set:${String(key)}`, args: [value], lineDash});
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return {ctx, calls, of: method => calls.filter(c => c.method === method)};
}
