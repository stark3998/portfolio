/**
 * One instance per Node.js process, kept on globalThis.
 *
 * Next.js may bundle a module into more than one server chunk (pages, route handlers), and each
 * copy has its own module scope. Caches and clients must not be split that way: /_bw/revalidate
 * has to invalidate the same blog cache the pages read. A Symbol.for key is the same in every copy.
 */
export function processSingleton<T>(name: string, create: () => T): T {
  const key = Symbol.for(`portfolio.${name}`);
  const store = globalThis as unknown as Record<symbol, T | undefined>;
  let value = store[key];
  if (value === undefined) {
    value = create();
    store[key] = value;
  }
  return value;
}
