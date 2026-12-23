/**
 * A one-second countdown for a single round.
 *
 * The timer owns its interval and reports through callbacks, so no other class
 * has to remember to clear one.
 */
export class CountdownTimer {
  private handle: number | null = null;
  private remaining: number;

  public constructor(
    private readonly durationSeconds: number,
    private readonly onTick: (secondsLeft: number) => void,
    private readonly onExpire: () => void,
  ) {
    this.remaining = durationSeconds;
  }

  /** The length of one round, in seconds. */
  public get totalSeconds(): number {
    return this.durationSeconds;
  }

  public get secondsLeft(): number {
    return this.remaining;
  }

  public get isRunning(): boolean {
    return this.handle !== null;
  }

  public start(): void {
    if (this.handle !== null) return;
    this.onTick(this.remaining);

    this.handle = window.setInterval(() => {
      this.remaining -= 1;
      this.onTick(this.remaining);

      if (this.remaining <= 0) {
        this.stop();
        this.onExpire();
      }
    }, 1000);
  }

  public stop(): void {
    if (this.handle === null) return;
    window.clearInterval(this.handle);
    this.handle = null;
  }
}
