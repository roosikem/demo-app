// Jasmine only (hand-written). spyOnMethod: like spyOn, but a method that is already a spy in this test is reused, so a
// test can change what an earlier beforeEach set up (Jasmine refuses a second spyOn of the same method).
export function spyOnMethod<T extends object>(object: T, method: keyof T & string): jasmine.Spy {
  const current = (object as Record<string, unknown>)[method];
  return jasmine.isSpy(current as jasmine.Func) ? (current as jasmine.Spy) : spyOn(object, method as never);
}
