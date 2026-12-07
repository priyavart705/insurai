/** Per-process demo guard. Not a distributed rate limit or provider billing cap. */
export class DemoLimits {
  private starts: number[] = [];
  private providerCalls = 0;
  private inFlight = false;
  constructor(private readonly now: () => number = Date.now, private readonly perMinute = 10, private readonly maxProviderCalls = 30) {
    if (!Number.isSafeInteger(perMinute) || perMinute < 1 || !Number.isSafeInteger(maxProviderCalls) || maxProviderCalls < 1) throw new Error("Invalid limits");
  }

  allowRequest(): boolean {
    const now = this.now();
    if (!Number.isFinite(now) || (this.starts.length && now < this.starts[this.starts.length - 1])) return false;
    this.starts = this.starts.filter((time) => now - time < 60_000);
    if (this.starts.length >= this.perMinute) return false;
    this.starts.push(now);
    return true;
  }

  /** Must be acquired immediately before provider invocation, and released in finally. */
  beginProviderCall(): (() => void) | null {
    if (this.inFlight || this.providerCalls >= this.maxProviderCalls) return null;
    this.inFlight = true;
    this.providerCalls++;
    let released = false;
    return () => { if (!released) { released = true; this.inFlight = false; } };
  }
}
