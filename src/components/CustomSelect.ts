import { DomHelpers } from '../core/DomHelpers';

/** Callback fired when the player picks a different option. */
export type SelectChangeHandler = (value: string, label: string) => void;

/**
 * A dropdown that looks like the arcade UI instead of a native select.
 *
 * Each instance owns its own trigger, option list and open state, so several
 * selects on one page never fight over the same document listeners.
 */
export class CustomSelect {
  private readonly trigger: HTMLElement;
  private readonly labelEl: HTMLElement;
  private readonly iconEl: HTMLElement;
  private options: HTMLElement[];
  private currentValue: string;
  private isOpen = false;

  private readonly onDocumentPointer: (event: MouseEvent) => void;

  public constructor(
    private readonly root: HTMLElement,
    private readonly onChange?: SelectChangeHandler,
  ) {
    this.trigger = DomHelpers.require<HTMLElement>(root, '.select__trigger');
    this.labelEl = DomHelpers.require<HTMLElement>(root, '.select__label');
    this.iconEl = DomHelpers.require<HTMLElement>(root, '.select__icon');
    this.options = Array.from(root.querySelectorAll<HTMLElement>('.select__option'));
    this.currentValue = root.dataset.value ?? '';

    this.onDocumentPointer = (event: MouseEvent) => {
      if (!root.contains(event.target as Node)) this.close();
    };

    this.bind();
  }

  public get value(): string {
    return this.currentValue;
  }

  public get label(): string {
    return this.labelEl.textContent?.trim() ?? '';
  }

  /** Selects a value programmatically, without firing the change callback. */
  public setValue(value: string): void {
    const match = this.options.find((option) => option.dataset.value === value);
    if (match) this.applyOption(match, false);
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.remove('is-open');
    this.trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', this.onDocumentPointer);
  }

  private bind(): void {
    this.trigger.addEventListener('click', (event) => {
      event.stopPropagation();
      this.toggle();
    });

    this.trigger.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.toggle();
      }
      if (event.key === 'Escape') this.close();
    });

    this.options.forEach((option) => {
      option.addEventListener('click', (event) => {
        event.stopPropagation();
        this.applyOption(option, true);
      });
    });
  }

  private toggle(): void {
    if (this.isOpen) {
      this.close();
      return;
    }

    this.isOpen = true;
    this.root.classList.add('is-open');
    this.trigger.setAttribute('aria-expanded', 'true');
    document.addEventListener('click', this.onDocumentPointer);
  }

  private applyOption(option: HTMLElement, notify: boolean): void {
    this.currentValue = option.dataset.value ?? '';

    const icon = option.querySelector('i');
    const text = option.querySelector('.select__option-label')?.textContent?.trim() ?? option.textContent?.trim() ?? '';

    if (icon) this.iconEl.innerHTML = icon.outerHTML;
    this.labelEl.textContent = text;

    this.root.dataset.value = this.currentValue;
    this.options.forEach((item) => {
      const selected = item === option;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-selected', String(selected));
    });

    this.close();
    if (notify) this.onChange?.(this.currentValue, text);
  }
}
