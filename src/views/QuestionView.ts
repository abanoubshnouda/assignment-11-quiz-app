import { APP, DIFFICULTIES } from '../config';
import { DomHelpers } from '../core/DomHelpers';
import type { Question } from '../models/Question';
import type { QuizSession } from '../models/QuizSession';
import { View } from './View';

/** What one round needs on screen. */
export interface QuestionModel {
  readonly session: QuizSession;
  readonly question: Question;
}

/**
 * One round of the quiz: progress bar, badges, the question, the answers and
 * the score panel. The view reports clicks; the app decides what they mean.
 */
export class QuestionView extends View<QuestionModel> {
  private answerHandler: ((index: number) => void) | null = null;
  private keyHandler: ((event: KeyboardEvent) => void) | null = null;
  private locked = false;
  private model: QuestionModel | null = null;

  public onAnswer(handler: (index: number) => void): void {
    this.answerHandler = handler;
  }

  /** Marks the chosen answer right or wrong and locks the rest. */
  public reveal(chosenIndex: number): void {
    this.locked = true;
    this.detachKeyboard();

    this.findAll<HTMLButtonElement>('.answer').forEach((button, index) => {
      const option = this.currentOptions[index];
      const isChosen = index === chosenIndex;

      if (option?.isCorrect) button.classList.add('is-correct');
      if (isChosen && !option?.isCorrect) button.classList.add('is-wrong');
      if (!isChosen && !option?.isCorrect) button.classList.add('is-disabled');
      button.disabled = true;
    });

    const card = this.find<HTMLElement>('.round');
    card.classList.add(chosenIndex >= 0 ? 'is-answered' : 'is-expired');
    this.refreshStats();
  }

  /** Time ran out: show the right answer and a notice. */
  public revealTimeout(): void {
    this.locked = true;
    this.detachKeyboard();

    this.findAll<HTMLButtonElement>('.answer').forEach((button, index) => {
      const option = this.currentOptions[index];
      button.disabled = true;
      if (option?.isCorrect) button.classList.add('is-correct');
      else button.classList.add('is-disabled');
    });

    const notice = document.createElement('div');
    notice.className = 'round__notice';
    notice.innerHTML = '<i class="fa-solid fa-clock"></i> TIME\'S UP!';
    this.find<HTMLElement>('.round__score').before(notice);
    this.find<HTMLElement>('.round').classList.add('is-expired');
    this.refreshStats();
  }

  /** Updates the countdown badge. */
  public updateTimer(secondsLeft: number): void {
    const value = this.mount.querySelector<HTMLElement>('.badge--timer .badge__value');
    if (value) value.textContent = String(Math.max(0, secondsLeft));

    const badge = this.mount.querySelector<HTMLElement>('.badge--timer');
    badge?.classList.toggle('is-warning', secondsLeft <= APP.timer.warningAt);
  }

  /** Adds a small score pop when a point is scored. */
  public celebrateScore(): void {
    const score = this.mount.querySelector<HTMLElement>('.round__score-value');
    if (!score) return;
    score.classList.add('is-bumped');
    window.setTimeout(() => score.classList.remove('is-bumped'), 400);
  }

  public override destroy(): void {
    this.detachKeyboard();
    super.destroy();
  }

  private currentOptions: QuestionModel['question']['options'] = [];

  protected template(model: QuestionModel): string {
    const { session, question } = model;
    this.currentOptions = question.options;
    this.locked = false;

    const difficultyIcon =
      DIFFICULTIES.find((level) => level.value === question.difficulty)?.icon ?? 'fa-gauge-high';

    const answers = question.options
      .map(
        (option, index) => `
          <button type="button" class="answer" data-index="${index}" role="option"
                  aria-label="Answer ${index + 1}: ${DomHelpers.escape(option.text)}">
            <span class="answer__key">${index + 1}</span>
            <span class="answer__text">${DomHelpers.escape(option.text)}</span>
          </button>`,
      )
      .join('');

    return `
      <section class="card round" role="region" aria-label="Round ${session.roundNumber} of ${session.totalRounds}">
        <div class="progress">
          <div class="progress__head">
            <span class="progress__label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="progress__value">Round ${session.roundNumber}/${session.totalRounds}</span>
          </div>
          <div class="progress__track">
            <div class="progress__fill" style="width: ${session.progress}%"
                 role="progressbar" aria-valuenow="${session.progress}" aria-valuemin="0" aria-valuemax="100"></div>
          </div>
        </div>

        <div class="badges">
          <span class="badge badge--category">
            <i class="fa-solid fa-bookmark"></i>
            <span class="badge__value">${DomHelpers.escape(question.category)}</span>
          </span>
          <span class="badge badge--difficulty badge--${DomHelpers.escape(question.difficulty)}">
            <i class="fa-solid ${difficultyIcon}"></i>
            <span class="badge__value">${DomHelpers.escape(question.difficulty)}</span>
          </span>
          <span class="badge badge--timer" aria-live="polite">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="badge__value">${APP.timer.seconds}</span>s
          </span>
          <span class="badge badge--round">
            <i class="fa-solid fa-gamepad"></i>
            <span class="badge__value">${session.roundNumber}/${session.totalRounds}</span>
          </span>
        </div>

        <h2 class="round__question">${DomHelpers.escape(question.text)}</h2>

        <div class="answers" role="listbox" aria-label="Answers">${answers}</div>

        <p class="round__hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${question.options.length} to answer
        </p>

        <div class="round__score">
          <div class="round__stat">
            <span class="round__stat-label">Score</span>
            <span class="round__score-value">${session.score}</span>
          </div>
          <div class="round__stat">
            <span class="round__stat-label">Streak</span>
            <span class="round__stat-value${session.streak > 1 ? ' is-hot' : ''}">${session.streak}</span>
          </div>
        </div>
      </section>
    `;
  }

  /** Paints the score and streak from the session after an answer. */
  private refreshStats(): void {
    const session = this.model?.session;
    if (!session) return;

    const score = this.mount.querySelector<HTMLElement>('.round__score-value');
    if (score) score.textContent = String(session.score);

    const streak = this.mount.querySelector<HTMLElement>('.round__stat-value');
    if (streak) {
      streak.textContent = String(session.streak);
      streak.classList.toggle('is-hot', session.streak > 1);
    }
  }

  protected override afterRender(model: QuestionModel): void {
    this.model = model;
    this.findAll<HTMLButtonElement>('.answer').forEach((button) => {
      button.addEventListener('click', () => this.handleIndex(Number(button.dataset.index)));
    });

    this.keyHandler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') return;
      const keys = APP.keyboard.answerKeys as readonly string[];
      if (!keys.includes(event.key)) return;
      const index = Number.parseInt(event.key, 10) - 1;
      if (index < this.currentOptions.length) this.handleIndex(index);
    };
    document.addEventListener('keydown', this.keyHandler);
  }

  private handleIndex(index: number): void {
    if (this.locked || Number.isNaN(index)) return;
    this.locked = true;
    this.answerHandler?.(index);
  }

  private detachKeyboard(): void {
    if (this.keyHandler) {
      document.removeEventListener('keydown', this.keyHandler);
      this.keyHandler = null;
    }
  }
}
