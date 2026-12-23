/**
 * Small DOM helpers shared by the view classes.
 */
export class DomHelpers {
  /** Escapes text before it goes into an HTML template. */
  public static escape(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Turns HTML entities from the API into plain characters. */
  public static decodeEntities(value: string): string {
    const parser = new DOMParser();
    const parsed = parser.parseFromString(value, 'text/html');
    return parsed.documentElement.textContent ?? value;
  }

  /** Finds a required element and throws a readable error when it is missing. */
  public static require<E extends Element>(root: ParentNode, selector: string): E {
    const element = root.querySelector<E>(selector);
    if (!element) {
      throw new Error(`Expected to find "${selector}" in the page.`);
    }
    return element;
  }
}
