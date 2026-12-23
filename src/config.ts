import type { CategoryOption, DifficultyOption } from './types';

/**
 * Every tunable value of the game lives here, so nothing is scattered as a
 * magic number across the classes.
 */
export const APP = {
  name: 'QuizMaster',
  tagline: 'Test Your Knowledge',
  rounds: { min: 1, max: 50, default: 10 },
  timer: { seconds: 15, warningAt: 5 },
  animation: { feedbackDelay: 900, restartDelay: 450 },
  storage: { highScoresKey: 'quizmaster.highScores.v1', maxEntries: 10 },
  api: { baseUrl: 'https://opentdb.com/api.php', successCode: 0 },
  keyboard: { answerKeys: ['1', '2', '3', '4'] as const },
} as const;

/** Difficulty choices, in the order the dropdown shows them. */
export const DIFFICULTIES: readonly DifficultyOption[] = [
  { value: 'easy', label: 'Easy Mode', icon: 'fa-face-smile' },
  { value: 'medium', label: 'Medium Mode', icon: 'fa-face-meh' },
  { value: 'hard', label: 'Hard Mode', icon: 'fa-skull' },
];

/** Category choices. The ids are the Open Trivia Database category ids. */
export const CATEGORIES: readonly CategoryOption[] = [
  { id: '', label: 'Random Category', icon: 'fa-shuffle' },
  { id: '9', label: 'General Knowledge', icon: 'fa-brain' },
  { id: '27', label: 'Animals', icon: 'fa-paw' },
  { id: '19', label: 'Mathematics', icon: 'fa-calculator' },
  { id: '18', label: 'Computers', icon: 'fa-laptop-code' },
  { id: '22', label: 'Geography', icon: 'fa-earth-americas' },
  { id: '21', label: 'Sports', icon: 'fa-futbol' },
  { id: '23', label: 'History', icon: 'fa-landmark' },
  { id: '17', label: 'Science & Nature', icon: 'fa-flask' },
  { id: '11', label: 'Film', icon: 'fa-film' },
  { id: '12', label: 'Music', icon: 'fa-music' },
  { id: '14', label: 'Television', icon: 'fa-tv' },
  { id: '15', label: 'Video Games', icon: 'fa-gamepad' },
];
