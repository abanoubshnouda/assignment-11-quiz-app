import type { AnswerOption, TriviaQuestionDto } from '../types';
import { DomHelpers } from '../core/DomHelpers';

/**
 * One trivia question, with its answers already cleaned and shuffled.
 *
 * The class is the single place that knows how a question is read: entity
 * decoding, shuffling and answer checking all live here, so views only render
 * what the model exposes.
 */
export class Question {
  private readonly prompt: string;
  private readonly answer: string;
  private readonly distractors: readonly string[];
  private readonly categoryName: string;
  private readonly level: string;
  private optionsCache: readonly AnswerOption[] | null = null;

  public constructor(dto: TriviaQuestionDto) {
    this.prompt = DomHelpers.decodeEntities(dto.question).trim();
    this.answer = DomHelpers.decodeEntities(dto.correct_answer).trim();
    this.distractors = dto.incorrect_answers.map((item) => DomHelpers.decodeEntities(item).trim());
    this.categoryName = DomHelpers.decodeEntities(dto.category);
    this.level = dto.difficulty;
  }

  public get text(): string {
    return this.prompt;
  }

  public get correctAnswer(): string {
    return this.answer;
  }

  public get category(): string {
    return this.categoryName;
  }

  public get difficulty(): string {
    return this.level;
  }

  /** The answers in shuffled order. Shuffled once, then cached. */
  public get options(): readonly AnswerOption[] {
    if (!this.optionsCache) {
      const options: AnswerOption[] = [
        ...this.distractors.map((text) => ({ text, isCorrect: false })),
        { text: this.answer, isCorrect: true },
      ];
      this.optionsCache = Question.shuffle(options);
    }
    return this.optionsCache;
  }

  /** True when the given text is this question's correct answer. */
  public accepts(text: string): boolean {
    return text.trim().toLowerCase() === this.answer.toLowerCase();
  }

  /** Fisher-Yates shuffle, so the right answer is not always last. */
  private static shuffle<T>(items: T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const current = copy[i] as T;
      copy[i] = copy[j] as T;
      copy[j] = current;
    }
    return copy;
  }
}
