/**
 * Shared type definitions.
 *
 * Interfaces describe data shapes that cross class boundaries, and the union
 * types below replace the loose strings the original script-based version used.
 */

/** The three difficulty levels the trivia API accepts. */
export type Difficulty = 'easy' | 'medium' | 'hard';

/** One entry in the difficulty dropdown. */
export interface DifficultyOption {
  readonly value: Difficulty;
  readonly label: string;
  readonly icon: string;
}

/** One entry in the category dropdown. An empty id means "any category". */
export interface CategoryOption {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
}

/** Raw question shape returned by the Open Trivia Database. */
export interface TriviaQuestionDto {
  readonly category: string;
  readonly type: string;
  readonly difficulty: string;
  readonly question: string;
  readonly correct_answer: string;
  readonly incorrect_answers: readonly string[];
}

/** Envelope returned by the trivia API. `response_code` 0 means success. */
export interface TriviaApiResponse {
  readonly response_code: number;
  readonly results: readonly TriviaQuestionDto[];
}

/** A single answer a player can pick. */
export interface AnswerOption {
  readonly text: string;
  readonly isCorrect: boolean;
}

/** Everything the setup form collects. */
export interface QuizSettings {
  readonly playerName: string;
  readonly categoryId: string;
  readonly difficulty: Difficulty;
  readonly rounds: number;
}

/** A finished game, as stored in the leaderboard. */
export interface HighScoreRecord {
  readonly name: string;
  readonly score: number;
  readonly total: number;
  readonly percentage: number;
  readonly difficulty: Difficulty;
  readonly category: string;
  readonly date: string;
}
