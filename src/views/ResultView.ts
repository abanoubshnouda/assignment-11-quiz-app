import type { HighScoreRecord } from '../types';
import { DomHelpers } from '../core/DomHelpers';
import { View } from './View';

/** What the end screen shows. */
export interface ResultModel {
  readonly record: HighScoreRecord;
  readonly isNewHighScore: boolean;
  readonly scores: readonly HighScoreRecord[];
  readonly bestStreak: number;
}

/** The end screen: score, accuracy, new-record badge, leaderboard, play again. */
export class ResultView extends View<ResultModel> {
  private replayHandler: (() => void) | null = null;

  public onPlayAgain(handler: () => void): void {
    this.replayHandler = handler;
  }

  protected template(model: ResultModel): string {
    const { record, isNewHighScore, scores, bestStreak } = model;

    const medal = (index: number): string => {
      if (index === 0) return 'is-gold';
      if (index === 1) return 'is-silver';
      if (index === 2) return 'is-bronze';
      return '';
    };

    const rows = scores
      .map(
        (entry, index) => `
          <li class="board__row ${medal(index)}">
            <span class="board__rank">#${index + 1}</span>
            <span class="board__name">${DomHelpers.escape(entry.name)}</span>
            <span class="board__meta">${entry.score}/${entry.total}</span>
            <span class="board__score">${entry.percentage}%</span>
          </li>`,
      )
      .join('');

    const verdict =
      record.percentage >= 80
        ? 'Outstanding! You own this arena.'
        : record.percentage >= 50
          ? 'Solid run. One more round?'
          : 'Tough arena. Give it another shot.';

    return `
      <section class="card results" role="dialog" aria-labelledby="resultsTitle">
        <h2 id="resultsTitle" class="results__title">Quiz Complete!</h2>
        <p class="results__verdict">${verdict}</p>

        <p class="results__score">${record.score}/${record.total}</p>
        <p class="results__accuracy">${record.percentage}% Accuracy</p>

        <div class="results__chips">
          <span class="chip"><i class="fa-solid fa-gauge-high"></i> ${DomHelpers.escape(record.difficulty)}</span>
          <span class="chip"><i class="fa-solid fa-bookmark"></i> ${DomHelpers.escape(record.category)}</span>
          <span class="chip"><i class="fa-solid fa-fire"></i> Best streak ${bestStreak}</span>
        </div>

        ${
          isNewHighScore
            ? `<div class="results__badge"><i class="fa-solid fa-star"></i> New High Score!</div>`
            : ''
        }

        ${
          rows
            ? `<div class="board">
                 <h3 class="board__title"><i class="fa-solid fa-trophy"></i> Leaderboard</h3>
                 <ol class="board__list">${rows}</ol>
               </div>`
            : ''
        }

        <button type="button" class="btn btn--primary" data-role="again">
          <i class="fa-solid fa-rotate-right"></i> Play Again
        </button>
      </section>
    `;
  }

  protected override afterRender(_model: ResultModel): void {
    const button = this.find<HTMLButtonElement>('[data-role="again"]');
    button.addEventListener('click', () => {
      button.classList.add('is-busy');
      button.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Loading...';
      window.setTimeout(() => this.replayHandler?.(), 450);
    });
  }
}
