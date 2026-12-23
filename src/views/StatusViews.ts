import { DomHelpers } from '../core/DomHelpers';
import { View } from './View';

/** Model for the loading screen. */
export interface LoadingModel {
  readonly message?: string;
}

/** Shown while the questions are on their way. */
export class LoadingView extends View<LoadingModel> {
  protected template(model: LoadingModel): string {
    return `
      <div class="status" role="status" aria-live="polite">
        <div class="status__spinner"></div>
        <p class="status__text">${DomHelpers.escape(model.message ?? 'Loading Questions...')}</p>
      </div>
    `;
  }
}

/** Model for the error screen. */
export interface ErrorModel {
  readonly message: string;
  readonly onRetry: () => void;
}

/** Shown when the trivia service cannot be reached or refuses the request. */
export class ErrorView extends View<ErrorModel> {
  protected template(model: ErrorModel): string {
    return `
      <div class="card status status--error" role="alert">
        <div class="status__icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
        <h3 class="status__title">Oops! Something went wrong</h3>
        <p class="status__message">${DomHelpers.escape(model.message)}</p>
        <button type="button" class="btn btn--primary" data-role="retry">
          <i class="fa-solid fa-rotate-right"></i> Try Again
        </button>
      </div>
    `;
  }

  protected override afterRender(model: ErrorModel): void {
    this.find<HTMLButtonElement>('[data-role="retry"]').addEventListener('click', () => model.onRetry());
  }
}
