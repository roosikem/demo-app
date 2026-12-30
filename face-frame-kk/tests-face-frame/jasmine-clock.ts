// Jasmine only (hand-written). tickAsync: moves the mocked clock (jasmine.clock().install()) on by ms, with the
// promise callbacks that wait in between, like Vitest's advanceTimersByTimeAsync.
export async function tickAsync(ms: number): Promise<void> {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
  jasmine.clock().tick(ms);
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
}
