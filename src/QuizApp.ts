import type { HighScoreRecord, QuizSettings } from './types';
import { APP } from './config';
import { DomHelpers } from './core/DomHelpers';
import { CountdownTimer } from './core/CountdownTimer';
import { SoundManager } from './core/SoundManager';
import { QuizSession } from './models/QuizSession';
import { HighScoreStore } from './models/HighScoreStore';
import { TriviaApiClient } from './services/TriviaApiClient';
import { SetupView, setupDefaults } from './views/SetupView';
import { QuestionView } from './views/QuestionView';
import { ResultView } from './views/ResultView';
import { ErrorView, LoadingView } from './views/StatusViews';

/**
 * The controller: it owns the screens, the running session and the timer, and
 * it is the only class that decides what happens next.
 */
export class QuizApp {
  private readonly sound = SoundManager.shared;
  private readonly store: HighScoreStore;
  private readonly api: TriviaApiClient;

  private readonly setupView: SetupView;
  private readonly questionView: QuestionView;
  private readonly resultView: ResultView;
  private readonly loadingView: LoadingView;
  private readonly errorView: ErrorView;

  private session: QuizSession | null = null;
  private timer: CountdownTimer | null = null;
  private categoryLabel = 'Any';

  public constructor(
    private readonly root: HTMLElement,
    dependencies: { api?: TriviaApiClient; store?: HighScoreStore } = {},
  ) {
    this.api = dependencies.api ?? new TriviaApiClient();
    this.store = dependencies.store ?? new HighScoreStore(window.localStorage);

    this.root.innerHTML = QuizApp.shell();
    const stage = DomHelpers.require<HTMLElement>(this.root, '[data-role="stage"]');

    this.setupView = new SetupView(stage);
    this.questionView = new QuestionView(stage);
    this.resultView = new ResultView(stage);
    this.loadingView = new LoadingView(stage);
    this.errorView = new ErrorView(stage);

    this.wireViews();
  }

  /** Draws the first screen. */
  public boot(): void {
    this.showSetup();
    this.wireSoundToggle();
  }

  private wireViews(): void {
    this.setupView.onStart((settings) => void this.start(settings));
    this.questionView.onAnswer((index) => this.answer(index));
    this.resultView.onPlayAgain(() => this.showSetup());
  }

  private showSetup(): void {
    this.timer?.stop();
    this.timer = null;
    this.session = null;
    this.setupView.render(setupDefaults);
    this.setupView.resetForm();
  }

  /** Validates the form, then loads questions and plays the first round. */
  private async start(settings: QuizSettings): Promise<void> {
    const problem = this.setupView.validate();
    if (problem) {
      this.setupView.showAlert(problem);
      return;
    }

    this.sound.unlock();
    this.categoryLabel = this.setupView.categoryLabel;
    this.loadingView.render({ message: 'Loading Questions...' });

    try {
      const questions = await this.api.fetchQuestions(settings);
      this.session = new QuizSession(settings, questions);
      this.showRound();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load questions. Please try again.';
      this.errorView.render({ message, onRetry: () => this.showSetup() });
    }
  }

  /** Draws the current round and starts its countdown. */
  private showRound(): void {
    const question = this.session?.current;
    if (!this.session || !question) {
      this.finish();
      return;
    }

    this.questionView.render({ session: this.session, question });
    this.startTimer();
  }

  private startTimer(): void {
    this.timer?.stop();
    this.timer = new CountdownTimer(
      APP.timer.seconds,
      (secondsLeft) => {
        this.questionView.updateTimer(secondsLeft);
        if (secondsLeft > 0 && secondsLeft <= APP.timer.warningAt) this.sound.warning();
      },
      () => this.timeUp(),
    );
    this.timer.start();
  }

  private answer(index: number): void {
    const question = this.session?.current;
    if (!this.session || !question) return;

    this.timer?.stop();
    const choice = question.options[index];
    const wasCorrect = choice?.isCorrect ?? false;

    this.session.recordOutcome(wasCorrect);
    this.questionView.reveal(index);

    if (wasCorrect) {
      this.sound.correct();
      this.questionView.celebrateScore();
    } else {
      this.sound.wrong();
    }

    this.scheduleNextRound();
  }

  private timeUp(): void {
    if (!this.session?.current) return;
    this.session.recordOutcome(false);
    this.sound.timeUp();
    this.questionView.revealTimeout();
    this.scheduleNextRound();
  }

  private scheduleNextRound(): void {
    window.setTimeout(() => {
      if (this.session?.advance()) this.showRound();
      else this.finish();
    }, APP.animation.feedbackDelay);
  }

  /** Ends the game: saves a qualifying score and shows the results screen. */
  private finish(): void {
    const session = this.session;
    if (!session) return;

    this.timer?.stop();
    this.sound.complete();

    const record: HighScoreRecord = {
      name: session.settings.playerName,
      score: session.score,
      total: session.totalRounds,
      percentage: session.percentage,
      difficulty: session.settings.difficulty,
      category: this.categoryLabel,
      date: new Date().toLocaleDateString(),
    };

    const isNewHighScore = this.store.qualifies(record.percentage);
    const scores = isNewHighScore ? this.store.add(record) : this.store.all();

    this.resultView.render({
      record,
      isNewHighScore,
      scores,
      bestStreak: session.bestStreak,
    });
  }

  private wireSoundToggle(): void {
    const toggle = this.root.querySelector<HTMLButtonElement>('[data-role="sound"]');
    if (!toggle) return;

    toggle.addEventListener('click', () => {
      const enabled = this.sound.toggle();
      toggle.innerHTML = enabled
        ? '<i class="fa-solid fa-volume-high"></i>'
        : '<i class="fa-solid fa-volume-xmark"></i>';
      toggle.setAttribute('aria-label', enabled ? 'Mute sound' : 'Unmute sound');
      if (enabled) this.sound.unlock();
    });
  }

  private static shell(): string {
    return `
      <header class="masthead">
        <h1 class="masthead__title"><i class="fa-solid fa-brain"></i> ${APP.name}</h1>
        <p class="masthead__tagline">${APP.tagline}</p>
        <button type="button" class="masthead__sound" data-role="sound" aria-label="Mute sound">
          <i class="fa-solid fa-volume-high"></i>
        </button>
      </header>

      <div class="stage" data-role="stage"></div>

      <footer class="footer">
        Questions by <a href="https://opentdb.com" target="_blank" rel="noreferrer">Open Trivia Database</a>
        &middot; built with TypeScript
      </footer>
    `;
  }
}
