// Same-tab hint for the single seeded incident, also used by the setup page.
const storageKey = "insurai-historical-claim-key";
type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;
const valid = (value: string) => /^[A-Za-z0-9._~-]{1,128}$/.test(value);
const unavailable = () => new Error("Claim recovery is unavailable. Keep the original key and investigate before retrying.");

export function reserveHistoricalClaimKey(storage: Storage, generate: () => string, original?: string): string {
  try {
    let key = storage.getItem(storageKey);
    if (original !== undefined && (!valid(original) || key !== original)) throw unavailable();
    if (key === null) {
      key = generate();
      if (!valid(key)) throw unavailable();
      storage.setItem(storageKey, key);
    }
    if (!valid(key) || storage.getItem(storageKey) !== key) throw unavailable();
    return key;
  } catch { throw unavailable(); }
}

export function requireHistoricalClaimKey(storage: Storage, key: string): void {
  try { if (!valid(key) || storage.getItem(storageKey) !== key) throw unavailable(); }
  catch { throw unavailable(); }
}
