/**
 * 🧩 02/12 (audit TAZ) : les PDF (leçons Nourania, Vocabulaire du Coran) utilisent `Promise.withResolvers`, absent avant
 * Safari / iOS 17.4 et Chrome 119 → « le PDF ne s'ouvre pas » chez un élève sur un ancien Mac. On l'ajoute s'il manque.
 */
type AvecResolvers = PromiseConstructor & { withResolvers?: <T>() => { promise: Promise<T>; resolve: (v: T | PromiseLike<T>) => void; reject: (r?: unknown) => void } };
const P = Promise as AvecResolvers;
if (typeof P.withResolvers !== 'function') {
  P.withResolvers = function <T>() {
    let resolve!: (v: T | PromiseLike<T>) => void;
    let reject!: (r?: unknown) => void;
    const promise = new Promise<T>((ok, ko) => { resolve = ok; reject = ko; });
    return { promise, resolve, reject };
  };
}
export {};
