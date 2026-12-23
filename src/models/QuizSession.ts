import type { QuizSettings } from '../types';
import { Question } from './Question';

/**
 * The state of one playthrough: which round we are on, the score, the streak.
 *
 * Views read from it and the app tells it what happened; it never touches the
 * DOM itself, which keeps the rules testable on their own.
 */
export class QuizSession {
  private cursor = 0;
  private points = 0;
  private currentStreak = 0;
  private longestStreak = 0;
  private correctCount = 0;

  public constructor(
    private readonly config: QuizSettings,
    private readonly bank: readonly Question[],
  ) {}

  public get settings(): QuizSettings {
    return this.config;
  }

  public get totalRounds(): number {
    return this.bank.length;
  }

  public get roundNumber(): number {
    return Math.min(this.cursor + 1, this.bank.length);
  }

  public get score(): number {
    return this.points;
  }

  public get streak(): number {
    return this.currentStreak;
  }

  public get bestStreak(): number {
    return this.longestStreak;
  }

  public get correctAnswers(): number {
    return this.correctCount;
  }

  public get percentage(): number {
    if (this.bank.length === 0) return 0;
    return Math.round((this.correctCount / this.bank.length) * 100);
  }

  /** How far through the quiz we are, as 0-100. */
  public get progress(): number {
    if (this.bank.length === 0) return 0;
    return Math.round((this.roundNumber / this.bank.length) * 100);
  }

  /** The question being played right now, or null once the quiz is over. */
  public get current(): Question | null {
    return this.bank[this.cursor] ?? null;
  }

  public get isFinished(): boolean {
    return this.cursor >= this.bank.length;
  }

  /** Records the outcome of the current round and updates the streak. */
  public recordOutcome(wasCorrect: boolean): void {
    if (wasCorrect) {
      this.points += 1;
      this.correctCount += 1;
      this.currentStreak += 1;
      this.longestStreak = Math.max(this.longestStreak, this.currentStreak);
    } else {
      this.currentStreak = 0;
    }
  }

  /** Moves to the next round. Returns false when the quiz has ended. */
  public advance(): boolean {
    this.cursor += 1;
    return !this.isFinished;
  }
}
