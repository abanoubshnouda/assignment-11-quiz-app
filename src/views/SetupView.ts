import type { CategoryOption, DifficultyOption, QuizSettings } from '../types';
import { APP, CATEGORIES, DIFFICULTIES } from '../config';
import { CustomSelect } from '../components/CustomSelect';
import { NumberStepper } from '../components/NumberStepper';
import { DomHelpers } from '../core/DomHelpers';
import { View } from './View';

/** What the setup screen needs to draw itself. */
export interface SetupModel {
  readonly categories: readonly CategoryOption[];
  readonly difficulties: readonly DifficultyOption[];
  readonly roundsDefault: number;
  readonly roundsMin: number;
  readonly roundsMax: number;
}

/** The start screen: player name, category, difficulty and number of rounds. */
export class SetupView extends View<SetupModel> {
  private categorySelect: CustomSelect | null = null;
  private difficultySelect: CustomSelect | null = null;
  private stepper: NumberStepper | null = null;
  private playerInput: HTMLInputElement | null = null;
  private alertBox: HTMLElement | null = null;
  private alertTimer: number | null = null;
  private startHandler: ((settings: QuizSettings) => void) | null = null;

  public onStart(handler: (settings: QuizSettings) => void): void {
    this.startHandler = handler;
  }

  /** Collects the form values, trimmed and clamped. */
  public readSettings(): QuizSettings {
    const name = this.playerInput?.value.trim() ?? '';
    return {
      playerName: name.length > 0 ? name : 'Player',
      categoryId: this.categorySelect?.value ?? '',
      difficulty: (this.difficultySelect?.value ?? 'easy') as QuizSettings['difficulty'],
      rounds: this.stepper?.value ?? APP.rounds.default,
    };
  }

  /** The chosen category as a readable name, for the leaderboard. */
  public get categoryLabel(): string {
    return this.categorySelect?.label ?? 'Random';
  }

  /**
   * Checks the rounds field before the quiz starts.
   * Returns an error message, or null when the form is fine.
   */
  public validate(): string | null {
    const raw = this.find<HTMLInputElement>('#rounds').value.trim();

    if (raw === '') return 'Please enter the number of rounds.';

    const rounds = Number.parseInt(raw, 10);
    if (Number.isNaN(rounds)) return 'The number of rounds has to be a number.';
    if (rounds < APP.rounds.min) return `Minimum ${APP.rounds.min} round allowed.`;
    if (rounds > APP.rounds.max) return `Maximum ${APP.rounds.max} rounds allowed.`;

    return null;
  }

  /** Shows a short red message above the start button. */
  public showAlert(message: string): void {
    if (!this.alertBox) return;

    if (this.alertTimer !== null) window.clearTimeout(this.alertTimer);
    this.alertBox.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${DomHelpers.escape(message)}`;
    this.alertBox.hidden = false;
    this.alertBox.classList.add('is-visible');

    this.alertTimer = window.setTimeout(() => {
      this.alertBox?.classList.remove('is-visible');
      window.setTimeout(() => {
        if (this.alertBox) this.alertBox.hidden = true;
      }, 250);
    }, 3200);
  }

  /** Puts the form back to its first state, for "play again". */
  public resetForm(): void {
    if (this.playerInput) this.playerInput.value = '';
    this.categorySelect?.setValue('');
    this.difficultySelect?.setValue('easy');
    this.stepper?.set(APP.rounds.default);
    if (this.alertBox) this.alertBox.hidden = true;
  }

  protected template(model: SetupModel): string {
    const categoryOptions = model.categories
      .map(
        (category) => `
          <button type="button" class="select__option${category.id === '' ? ' is-selected' : ''}"
                  role="option" aria-selected="${category.id === ''}" data-value="${DomHelpers.escape(category.id)}">
            <i class="fa-solid ${category.icon}"></i>
            <span class="select__option-label">${DomHelpers.escape(category.label)}</span>
          </button>`,
      )
      .join('');

    const difficultyOptions = model.difficulties
      .map(
        (level) => `
          <button type="button" class="select__option${level.value === 'easy' ? ' is-selected' : ''}"
                  role="option" aria-selected="${level.value === 'easy'}" data-value="${level.value}">
            <i class="fa-solid ${level.icon}"></i>
            <span class="select__option-label">${DomHelpers.escape(level.label)}</span>
          </button>`,
      )
      .join('');

    return `
      <form class="card setup" novalidate aria-label="Game configuration">
        <div class="field">
          <label class="field__label" for="playerName">
            <i class="fa-solid fa-user"></i> Player Name
          </label>
          <input
            id="playerName"
            class="field__input"
            type="text"
            maxlength="20"
            autocomplete="off"
            placeholder="Enter your name"
            aria-label="Enter your player name"
          />
        </div>

        <div class="field">
          <span class="field__label"><i class="fa-solid fa-layer-group"></i> Select Arena</span>
          <div class="select" data-role="category" data-value="">
            <button type="button" class="select__trigger" aria-haspopup="listbox" aria-expanded="false">
              <span class="select__icon"><i class="fa-solid fa-shuffle"></i></span>
              <span class="select__label">Random Category</span>
              <span class="select__arrow"><i class="fa-solid fa-chevron-down"></i></span>
            </button>
            <div class="select__list" role="listbox" aria-label="Category">${categoryOptions}</div>
          </div>
        </div>

        <div class="field">
          <span class="field__label"><i class="fa-solid fa-gauge-high"></i> Difficulty Level</span>
          <div class="select" data-role="difficulty" data-value="easy">
            <button type="button" class="select__trigger" aria-haspopup="listbox" aria-expanded="false">
              <span class="select__icon"><i class="fa-solid fa-face-smile"></i></span>
              <span class="select__label">Easy Mode</span>
              <span class="select__arrow"><i class="fa-solid fa-chevron-down"></i></span>
            </button>
            <div class="select__list" role="listbox" aria-label="Difficulty">${difficultyOptions}</div>
          </div>
        </div>

        <div class="field">
          <label class="field__label" for="rounds">
            <i class="fa-solid fa-bolt"></i> Number of Rounds
          </label>
          <div class="stepper">
            <input
              id="rounds"
              class="field__input"
              type="number"
              inputmode="numeric"
              min="${model.roundsMin}"
              max="${model.roundsMax}"
              value="${model.roundsDefault}"
              aria-label="Enter number of rounds"
            />
            <div class="stepper__controls">
              <button type="button" class="stepper__btn" data-step="up" aria-label="Add a round">
                <i class="fa-solid fa-chevron-up"></i>
              </button>
              <button type="button" class="stepper__btn" data-step="down" aria-label="Remove a round">
                <i class="fa-solid fa-chevron-down"></i>
              </button>
            </div>
          </div>
          <p class="field__hint">More rounds = more XP potential!</p>
        </div>

        <div class="setup__alert" data-role="alert" role="alert" hidden></div>

        <button type="button" class="btn btn--primary" data-role="start" aria-label="Start the game">
          <i class="fa-solid fa-play"></i> Start Game
        </button>
      </form>
    `;
  }

  protected override afterRender(model: SetupModel): void {
    this.playerInput = this.find<HTMLInputElement>('#playerName');
    this.alertBox = this.find<HTMLElement>('[data-role="alert"]');

    this.categorySelect = new CustomSelect(this.find<HTMLElement>('[data-role="category"]'));
    this.difficultySelect = new CustomSelect(this.find<HTMLElement>('[data-role="difficulty"]'));
    this.stepper = new NumberStepper(this.find<HTMLElement>('.stepper'), model.roundsMin, model.roundsMax);

    const start = this.find<HTMLButtonElement>('[data-role="start"]');
    start.addEventListener('click', () => this.startHandler?.(this.readSettings()));
    this.stepper.onEnter(() => this.startHandler?.(this.readSettings()));

    window.setTimeout(() => this.playerInput?.focus(), 120);
  }
}

/** The categories and difficulties the setup screen offers. */
export const setupDefaults: SetupModel = {
  categories: CATEGORIES,
  difficulties: DIFFICULTIES,
  roundsDefault: APP.rounds.default,
  roundsMin: APP.rounds.min,
  roundsMax: APP.rounds.max,
};
