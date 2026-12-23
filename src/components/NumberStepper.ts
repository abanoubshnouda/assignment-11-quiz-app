import { DomHelpers } from '../core/DomHelpers';

/**
 * A number field with up/down buttons, clamped to the configured range.
 */
export class NumberStepper {
  private readonly input: HTMLInputElement;
  private readonly up: HTMLElement;
  private readonly down: HTMLElement;

  public constructor(
    root: HTMLElement,
    private readonly min: number,
    private readonly max: number,
  ) {
    this.input = DomHelpers.require<HTMLInputElement>(root, 'input[type="number"]');
    this.up = DomHelpers.require<HTMLElement>(root, '[data-step="up"]');
    this.down = DomHelpers.require<HTMLElement>(root, '[data-step="down"]');

    this.up.addEventListener('click', () => this.step(1));
    this.down.addEventListener('click', () => this.step(-1));
    this.input.addEventListener('blur', () => this.clamp());
    this.sync();
  }

  /** The current value, clamped into range. */
  public get value(): number {
    const parsed = Number.parseInt(this.input.value, 10);
    if (Number.isNaN(parsed)) return this.min;
    return Math.min(this.max, Math.max(this.min, parsed));
  }

  public set(value: number): void {
    this.input.value = String(Math.min(this.max, Math.max(this.min, value)));
    this.sync();
  }

  public focus(): void {
    this.input.focus();
  }

  /** Runs on Enter, so the form can start without clicking the button. */
  public onEnter(handler: () => void): void {
    this.input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        handler();
      }
    });
  }

  private step(delta: number): void {
    const raw = Number.parseInt(this.input.value, 10);
    const base = Number.isNaN(raw) ? this.min : raw;
    this.set(base + delta);
  }

  private clamp(): void {
    if (this.input.value === '') return;
    this.set(this.value);
  }

  private sync(): void {
    const value = this.value;
    this.up.toggleAttribute('disabled', value >= this.max);
    this.down.toggleAttribute('disabled', value <= this.min);
  }
}
