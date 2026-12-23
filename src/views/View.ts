import { DomHelpers } from '../core/DomHelpers';

/**
 * Base class for every screen.
 *
 * Subclasses only describe their markup in `template()` and wire their events
 * in `afterRender()`. Rendering, clearing and element lookup are handled once,
 * here, so all screens behave the same way.
 */
export abstract class View<TModel> {
  public constructor(protected readonly mount: HTMLElement) {}

  /** Draws the screen for a model and then runs the subclass hook. */
  public render(model: TModel): void {
    this.mount.innerHTML = this.template(model);
    this.afterRender(model);
  }

  /** Removes the screen and anything it put in the page. */
  public destroy(): void {
    this.mount.innerHTML = '';
  }

  /** The markup for this screen. */
  protected abstract template(model: TModel): string;

  /** Called right after the markup is in the page. */
  protected afterRender(_model: TModel): void {
    // Screens with no interactive parts leave this alone.
  }

  protected find<E extends Element>(selector: string): E {
    return DomHelpers.require<E>(this.mount, selector);
  }

  protected findAll<E extends Element>(selector: string): E[] {
    return Array.from(this.mount.querySelectorAll<E>(selector));
  }
}
