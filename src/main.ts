import { DomHelpers } from './core/DomHelpers';
import { QuizApp } from './QuizApp';

/**
 * Entry point: build the app once the document is parsed.
 */
function bootstrap(): void {
  const root = DomHelpers.require<HTMLElement>(document, '#app');
  new QuizApp(root).boot();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
