import type { HighScoreRecord } from '../types';
import { APP } from '../config';

/**
 * Keeps the leaderboard in localStorage.
 *
 * The storage object is injected, so the class can be tested with a fake
 * storage and does not assume the browser is there.
 */
export class HighScoreStore {
  public constructor(
    private readonly storage: Storage,
    private readonly key: string = APP.storage.highScoresKey,
    private readonly limit: number = APP.storage.maxEntries,
  ) {}

  /** Every saved score, best first. Corrupt or foreign data is ignored. */
  public all(): readonly HighScoreRecord[] {
    const raw = this.storage.getItem(this.key);
    if (!raw) return [];

    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(HighScoreStore.isRecord).sort((a, b) => b.percentage - a.percentage);
    } catch {
      return [];
    }
  }

  /** True when a percentage is good enough to enter the leaderboard. */
  public qualifies(percentage: number): boolean {
    const scores = this.all();
    if (scores.length < this.limit) return true;
    const last = scores[scores.length - 1];
    return last ? percentage > last.percentage : true;
  }

  /** Adds a score, keeps the board sorted, and returns the new board. */
  public add(record: HighScoreRecord): readonly HighScoreRecord[] {
    const next = [...this.all(), record]
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, this.limit);

    try {
      this.storage.setItem(this.key, JSON.stringify(next));
    } catch {
      // Private-mode browsers refuse writes; the game still works without saving.
    }
    return next;
  }

  public clear(): void {
    this.storage.removeItem(this.key);
  }

  private static isRecord(value: unknown): value is HighScoreRecord {
    if (typeof value !== 'object' || value === null) return false;
    const candidate = value as Partial<HighScoreRecord>;
    return (
      typeof candidate.name === 'string' &&
      typeof candidate.score === 'number' &&
      typeof candidate.total === 'number' &&
      typeof candidate.percentage === 'number'
    );
  }
}
