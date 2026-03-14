export async function register() {
  // Firebase client SDK references `self` (browser global) at module load time.
  // Polyfill it for Node.js / SSR environments so the import doesn't throw.
  if (typeof globalThis.self === "undefined") {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).self = globalThis;
  }
}
