/**
 * Cryptographically unbiased uniform integer from 0 up to maxExclusive - 1.
 * Uses Web Crypto API (`crypto.getRandomValues`) with rejection sampling to avoid
 * any modulo bias, with a safe fallback to `Math.random()` in non-crypto environments.
 */
export function secureRandomInt(maxExclusive: number): number {
  const bound = Math.floor(maxExclusive);
  if (bound <= 1) return 0;

  const cryptoObj =
    typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;

  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    const maxUint32PlusOne = 0x100000000;
    const limit = maxUint32PlusOne - (maxUint32PlusOne % bound);
    let val = 0;
    do {
      cryptoObj.getRandomValues(buf);
      val = buf[0];
    } while (val >= limit);
    return val % bound;
  }

  return Math.floor(Math.random() * bound);
}

/**
 * True unbiased Fisher-Yates shuffle powered by `secureRandomInt`.
 * Every one of the n! permutations is equally likely.
 */
export function secureShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}
