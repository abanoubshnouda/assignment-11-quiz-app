import type { QuizSettings, TriviaApiResponse, TriviaQuestionDto } from '../types';
import { APP } from '../config';
import { Question } from '../models/Question';

/** Thrown when the trivia service cannot answer the request. */
export class TriviaApiError extends Error {
  public constructor(
    message: string,
    public readonly code: number | null = null,
  ) {
    super(message);
    this.name = 'TriviaApiError';
  }
}

/**
 * Talks to the Open Trivia Database and hands back Question objects.
 *
 * Everything network-shaped stays in this class: URL building, the API's error
 * codes, and turning raw JSON into models.
 */
export class TriviaApiClient {
  private static readonly ERROR_MESSAGES: Readonly<Record<number, string>> = {
    1: 'Not enough questions for that combination. Try fewer rounds or another category.',
    2: 'The request was rejected as invalid.',
    3: 'The trivia session expired. Please try again.',
    4: 'The trivia session ran out of questions. Please try again.',
    5: 'The trivia service is rate limiting us. Wait a few seconds and try again.',
  };

  public constructor(
    private readonly baseUrl: string = APP.api.baseUrl,
    private readonly fetchImpl: typeof fetch = fetch.bind(window),
  ) {}

  /** Builds the request URL for a set of settings. */
  public buildUrl(settings: QuizSettings): string {
    const params = new URLSearchParams({
      amount: String(settings.rounds),
      difficulty: settings.difficulty,
    });

    if (settings.categoryId) {
      params.set('category', settings.categoryId);
    }

    return `${this.baseUrl}?${params.toString()}`;
  }

  /** Fetches and wraps the questions, or throws a TriviaApiError. */
  public async fetchQuestions(settings: QuizSettings): Promise<readonly Question[]> {
    let response: Response;

    try {
      response = await this.fetchImpl(this.buildUrl(settings));
    } catch {
      throw new TriviaApiError('Could not reach the trivia service. Check your connection and try again.');
    }

    if (!response.ok) {
      throw new TriviaApiError(`The trivia service answered with status ${response.status}.`, response.status);
    }

    const payload = (await response.json()) as TriviaApiResponse;

    if (payload.response_code !== APP.api.successCode) {
      throw new TriviaApiError(
        TriviaApiClient.ERROR_MESSAGES[payload.response_code] ?? 'The trivia service returned an unexpected answer.',
        payload.response_code,
      );
    }

    const usable = (payload.results ?? []).filter(TriviaApiClient.isUsable);
    if (usable.length === 0) {
      throw new TriviaApiError('No questions came back. Try another category or difficulty.');
    }

    return usable.map((dto) => new Question(dto));
  }

  private static isUsable(dto: TriviaQuestionDto): boolean {
    return (
      typeof dto.question === 'string' &&
      typeof dto.correct_answer === 'string' &&
      Array.isArray(dto.incorrect_answers) &&
      dto.incorrect_answers.length > 0
    );
  }
}
