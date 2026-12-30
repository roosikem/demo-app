// Copied from demo-web-konva/src/testing by ci/faceframe/to-jasmine.py (Karma + Jasmine); edit the source spec.
// Replaces a global (fetch, Image, FontFace) for a test and puts the original back; works with any test runner.

const saved: [string, PropertyDescriptor | undefined][] = [];

export function stubGlobal(name: string, value: unknown): void {
  saved.push([name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  Object.defineProperty(globalThis, name, {configurable: true, writable: true, value});
}

export function unstubAllGlobals(): void {
  for (let entry = saved.pop(); entry; entry = saved.pop()) {
    const [name, descriptor] = entry;
    if (descriptor) {
      Object.defineProperty(globalThis, name, descriptor);
    } else {
      delete (globalThis as Record<string, unknown>)[name];
    }
  }
}
