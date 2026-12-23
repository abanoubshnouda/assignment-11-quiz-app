"use strict";
(() => {
  // src/core/DomHelpers.ts
  var DomHelpers = class {
    /** Escapes text before it goes into an HTML template. */
    static escape(value) {
      return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }
    /** Turns HTML entities from the API into plain characters. */
    static decodeEntities(value) {
      var _a;
      const parser = new DOMParser();
      const parsed = parser.parseFromString(value, "text/html");
      return (_a = parsed.documentElement.textContent) != null ? _a : value;
    }
    /** Finds a required element and throws a readable error when it is missing. */
    static require(root, selector) {
      const element = root.querySelector(selector);
      if (!element) {
        throw new Error(`Expected to find "${selector}" in the page.`);
      }
      return element;
    }
  };

  // src/config.ts
  var APP = {
    name: "QuizMaster",
    tagline: "Test Your Knowledge",
    rounds: { min: 1, max: 50, default: 10 },
    timer: { seconds: 15, warningAt: 5 },
    animation: { feedbackDelay: 900, restartDelay: 450 },
    storage: { highScoresKey: "quizmaster.highScores.v1", maxEntries: 10 },
    api: { baseUrl: "https://opentdb.com/api.php", successCode: 0 },
    keyboard: { answerKeys: ["1", "2", "3", "4"] }
  };
  var DIFFICULTIES = [
    { value: "easy", label: "Easy Mode", icon: "fa-face-smile" },
    { value: "medium", label: "Medium Mode", icon: "fa-face-meh" },
    { value: "hard", label: "Hard Mode", icon: "fa-skull" }
  ];
  var CATEGORIES = [
    { id: "", label: "Random Category", icon: "fa-shuffle" },
    { id: "9", label: "General Knowledge", icon: "fa-brain" },
    { id: "27", label: "Animals", icon: "fa-paw" },
    { id: "19", label: "Mathematics", icon: "fa-calculator" },
    { id: "18", label: "Computers", icon: "fa-laptop-code" },
    { id: "22", label: "Geography", icon: "fa-earth-americas" },
    { id: "21", label: "Sports", icon: "fa-futbol" },
    { id: "23", label: "History", icon: "fa-landmark" },
    { id: "17", label: "Science & Nature", icon: "fa-flask" },
    { id: "11", label: "Film", icon: "fa-film" },
    { id: "12", label: "Music", icon: "fa-music" },
    { id: "14", label: "Television", icon: "fa-tv" },
    { id: "15", label: "Video Games", icon: "fa-gamepad" }
  ];

  // src/core/CountdownTimer.ts
  var CountdownTimer = class {
    constructor(durationSeconds, onTick, onExpire) {
      this.durationSeconds = durationSeconds;
      this.onTick = onTick;
      this.onExpire = onExpire;
      this.handle = null;
      this.remaining = durationSeconds;
    }
    /** The length of one round, in seconds. */
    get totalSeconds() {
      return this.durationSeconds;
    }
    get secondsLeft() {
      return this.remaining;
    }
    get isRunning() {
      return this.handle !== null;
    }
    start() {
      if (this.handle !== null) return;
      this.onTick(this.remaining);
      this.handle = window.setInterval(() => {
        this.remaining -= 1;
        this.onTick(this.remaining);
        if (this.remaining <= 0) {
          this.stop();
          this.onExpire();
        }
      }, 1e3);
    }
    stop() {
      if (this.handle === null) return;
      window.clearInterval(this.handle);
      this.handle = null;
    }
  };

  // src/core/SoundManager.ts
  var _SoundManager = class _SoundManager {
    constructor() {
      this.context = null;
      this.enabled = true;
    }
    /** The one and only sound manager. */
    static get shared() {
      if (!_SoundManager.instance) {
        _SoundManager.instance = new _SoundManager();
      }
      return _SoundManager.instance;
    }
    /**
     * Creates the audio context. Browsers only allow this after a real user
     * gesture, so the app calls it from the Start button handler.
     */
    unlock() {
      var _a;
      if (!this.context) {
        const Ctor = (_a = window.AudioContext) != null ? _a : window.webkitAudioContext;
        if (!Ctor) return;
        this.context = new Ctor();
      }
      if (this.context.state === "suspended") {
        void this.context.resume();
      }
    }
    toggle() {
      this.enabled = !this.enabled;
      return this.enabled;
    }
    get isEnabled() {
      return this.enabled;
    }
    correct() {
      this.tone(523.25, 0.1, "sine", 0.28);
      this.later(() => this.tone(659.25, 0.1, "sine", 0.28), 100);
      this.later(() => this.tone(783.99, 0.16, "sine", 0.28), 200);
    }
    wrong() {
      this.tone(200, 0.3, "sawtooth", 0.18);
    }
    warning() {
      this.tone(600, 0.08, "square", 0.14);
    }
    timeUp() {
      this.tone(300, 0.2, "sawtooth", 0.22);
      this.later(() => this.tone(200, 0.3, "sawtooth", 0.22), 200);
    }
    complete() {
      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((frequency, index) => {
        this.later(() => this.tone(frequency, 0.2, "sine", 0.26), index * 150);
      });
    }
    later(action, delayMs) {
      window.setTimeout(action, delayMs);
    }
    tone(frequency, duration, type, volume) {
      if (!this.enabled || !this.context) return;
      const context = this.context;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(volume, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(1e-4, context.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(context.currentTime);
      oscillator.stop(context.currentTime + duration);
    }
  };
  _SoundManager.instance = null;
  var SoundManager = _SoundManager;

  // src/models/QuizSession.ts
  var QuizSession = class {
    constructor(config, bank) {
      this.config = config;
      this.bank = bank;
      this.cursor = 0;
      this.points = 0;
      this.currentStreak = 0;
      this.longestStreak = 0;
      this.correctCount = 0;
    }
    get settings() {
      return this.config;
    }
    get totalRounds() {
      return this.bank.length;
    }
    get roundNumber() {
      return Math.min(this.cursor + 1, this.bank.length);
    }
    get score() {
      return this.points;
    }
    get streak() {
      return this.currentStreak;
    }
    get bestStreak() {
      return this.longestStreak;
    }
    get correctAnswers() {
      return this.correctCount;
    }
    get percentage() {
      if (this.bank.length === 0) return 0;
      return Math.round(this.correctCount / this.bank.length * 100);
    }
    /** How far through the quiz we are, as 0-100. */
    get progress() {
      if (this.bank.length === 0) return 0;
      return Math.round(this.roundNumber / this.bank.length * 100);
    }
    /** The question being played right now, or null once the quiz is over. */
    get current() {
      var _a;
      return (_a = this.bank[this.cursor]) != null ? _a : null;
    }
    get isFinished() {
      return this.cursor >= this.bank.length;
    }
    /** Records the outcome of the current round and updates the streak. */
    recordOutcome(wasCorrect) {
      if (wasCorrect) {
        this.points += 1;
        this.correctCount += 1;
        this.currentStreak += 1;
        this.longestStreak = Math.max(this.longestStreak, this.currentStreak);
      } else {
        this.currentStreak = 0;
      }
    }
    /** Moves to the next round. Returns false when the quiz has ended. */
    advance() {
      this.cursor += 1;
      return !this.isFinished;
    }
  };

  // src/models/HighScoreStore.ts
  var HighScoreStore = class _HighScoreStore {
    constructor(storage, key = APP.storage.highScoresKey, limit = APP.storage.maxEntries) {
      this.storage = storage;
      this.key = key;
      this.limit = limit;
    }
    /** Every saved score, best first. Corrupt or foreign data is ignored. */
    all() {
      const raw = this.storage.getItem(this.key);
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(_HighScoreStore.isRecord).sort((a, b) => b.percentage - a.percentage);
      } catch {
        return [];
      }
    }
    /** True when a percentage is good enough to enter the leaderboard. */
    qualifies(percentage) {
      const scores = this.all();
      if (scores.length < this.limit) return true;
      const last = scores[scores.length - 1];
      return last ? percentage > last.percentage : true;
    }
    /** Adds a score, keeps the board sorted, and returns the new board. */
    add(record) {
      const next = [...this.all(), record].sort((a, b) => b.percentage - a.percentage).slice(0, this.limit);
      try {
        this.storage.setItem(this.key, JSON.stringify(next));
      } catch {
      }
      return next;
    }
    clear() {
      this.storage.removeItem(this.key);
    }
    static isRecord(value) {
      if (typeof value !== "object" || value === null) return false;
      const candidate = value;
      return typeof candidate.name === "string" && typeof candidate.score === "number" && typeof candidate.total === "number" && typeof candidate.percentage === "number";
    }
  };

  // src/models/Question.ts
  var Question = class _Question {
    constructor(dto) {
      this.optionsCache = null;
      this.prompt = DomHelpers.decodeEntities(dto.question).trim();
      this.answer = DomHelpers.decodeEntities(dto.correct_answer).trim();
      this.distractors = dto.incorrect_answers.map((item) => DomHelpers.decodeEntities(item).trim());
      this.categoryName = DomHelpers.decodeEntities(dto.category);
      this.level = dto.difficulty;
    }
    get text() {
      return this.prompt;
    }
    get correctAnswer() {
      return this.answer;
    }
    get category() {
      return this.categoryName;
    }
    get difficulty() {
      return this.level;
    }
    /** The answers in shuffled order. Shuffled once, then cached. */
    get options() {
      if (!this.optionsCache) {
        const options = [
          ...this.distractors.map((text) => ({ text, isCorrect: false })),
          { text: this.answer, isCorrect: true }
        ];
        this.optionsCache = _Question.shuffle(options);
      }
      return this.optionsCache;
    }
    /** True when the given text is this question's correct answer. */
    accepts(text) {
      return text.trim().toLowerCase() === this.answer.toLowerCase();
    }
    /** Fisher-Yates shuffle, so the right answer is not always last. */
    static shuffle(items) {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const current = copy[i];
        copy[i] = copy[j];
        copy[j] = current;
      }
      return copy;
    }
  };

  // src/services/TriviaApiClient.ts
  var TriviaApiError = class extends Error {
    constructor(message, code = null) {
      super(message);
      this.code = code;
      this.name = "TriviaApiError";
    }
  };
  var _TriviaApiClient = class _TriviaApiClient {
    constructor(baseUrl = APP.api.baseUrl, fetchImpl = fetch.bind(window)) {
      this.baseUrl = baseUrl;
      this.fetchImpl = fetchImpl;
    }
    /** Builds the request URL for a set of settings. */
    buildUrl(settings) {
      const params = new URLSearchParams({
        amount: String(settings.rounds),
        difficulty: settings.difficulty
      });
      if (settings.categoryId) {
        params.set("category", settings.categoryId);
      }
      return `${this.baseUrl}?${params.toString()}`;
    }
    /** Fetches and wraps the questions, or throws a TriviaApiError. */
    async fetchQuestions(settings) {
      var _a, _b;
      let response;
      try {
        response = await this.fetchImpl(this.buildUrl(settings));
      } catch {
        throw new TriviaApiError("Could not reach the trivia service. Check your connection and try again.");
      }
      if (!response.ok) {
        throw new TriviaApiError(`The trivia service answered with status ${response.status}.`, response.status);
      }
      const payload = await response.json();
      if (payload.response_code !== APP.api.successCode) {
        throw new TriviaApiError(
          (_a = _TriviaApiClient.ERROR_MESSAGES[payload.response_code]) != null ? _a : "The trivia service returned an unexpected answer.",
          payload.response_code
        );
      }
      const usable = ((_b = payload.results) != null ? _b : []).filter(_TriviaApiClient.isUsable);
      if (usable.length === 0) {
        throw new TriviaApiError("No questions came back. Try another category or difficulty.");
      }
      return usable.map((dto) => new Question(dto));
    }
    static isUsable(dto) {
      return typeof dto.question === "string" && typeof dto.correct_answer === "string" && Array.isArray(dto.incorrect_answers) && dto.incorrect_answers.length > 0;
    }
  };
  _TriviaApiClient.ERROR_MESSAGES = {
    1: "Not enough questions for that combination. Try fewer rounds or another category.",
    2: "The request was rejected as invalid.",
    3: "The trivia session expired. Please try again.",
    4: "The trivia session ran out of questions. Please try again.",
    5: "The trivia service is rate limiting us. Wait a few seconds and try again."
  };
  var TriviaApiClient = _TriviaApiClient;

  // src/components/CustomSelect.ts
  var CustomSelect = class {
    constructor(root, onChange) {
      this.root = root;
      this.onChange = onChange;
      this.isOpen = false;
      var _a;
      this.trigger = DomHelpers.require(root, ".select__trigger");
      this.labelEl = DomHelpers.require(root, ".select__label");
      this.iconEl = DomHelpers.require(root, ".select__icon");
      this.options = Array.from(root.querySelectorAll(".select__option"));
      this.currentValue = (_a = root.dataset.value) != null ? _a : "";
      this.onDocumentPointer = (event) => {
        if (!root.contains(event.target)) this.close();
      };
      this.bind();
    }
    get value() {
      return this.currentValue;
    }
    get label() {
      var _a, _b;
      return (_b = (_a = this.labelEl.textContent) == null ? void 0 : _a.trim()) != null ? _b : "";
    }
    /** Selects a value programmatically, without firing the change callback. */
    setValue(value) {
      const match = this.options.find((option) => option.dataset.value === value);
      if (match) this.applyOption(match, false);
    }
    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      this.root.classList.remove("is-open");
      this.trigger.setAttribute("aria-expanded", "false");
      document.removeEventListener("click", this.onDocumentPointer);
    }
    bind() {
      this.trigger.addEventListener("click", (event) => {
        event.stopPropagation();
        this.toggle();
      });
      this.trigger.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          this.toggle();
        }
        if (event.key === "Escape") this.close();
      });
      this.options.forEach((option) => {
        option.addEventListener("click", (event) => {
          event.stopPropagation();
          this.applyOption(option, true);
        });
      });
    }
    toggle() {
      if (this.isOpen) {
        this.close();
        return;
      }
      this.isOpen = true;
      this.root.classList.add("is-open");
      this.trigger.setAttribute("aria-expanded", "true");
      document.addEventListener("click", this.onDocumentPointer);
    }
    applyOption(option, notify) {
      var _a, _b, _c, _d, _e, _f, _g;
      this.currentValue = (_a = option.dataset.value) != null ? _a : "";
      const icon = option.querySelector("i");
      const text = (_f = (_e = (_c = (_b = option.querySelector(".select__option-label")) == null ? void 0 : _b.textContent) == null ? void 0 : _c.trim()) != null ? _e : (_d = option.textContent) == null ? void 0 : _d.trim()) != null ? _f : "";
      if (icon) this.iconEl.innerHTML = icon.outerHTML;
      this.labelEl.textContent = text;
      this.root.dataset.value = this.currentValue;
      this.options.forEach((item) => {
        const selected = item === option;
        item.classList.toggle("is-selected", selected);
        item.setAttribute("aria-selected", String(selected));
      });
      this.close();
      if (notify) (_g = this.onChange) == null ? void 0 : _g.call(this, this.currentValue, text);
    }
  };

  // src/components/NumberStepper.ts
  var NumberStepper = class {
    constructor(root, min, max) {
      this.min = min;
      this.max = max;
      this.input = DomHelpers.require(root, 'input[type="number"]');
      this.up = DomHelpers.require(root, '[data-step="up"]');
      this.down = DomHelpers.require(root, '[data-step="down"]');
      this.up.addEventListener("click", () => this.step(1));
      this.down.addEventListener("click", () => this.step(-1));
      this.input.addEventListener("blur", () => this.clamp());
      this.sync();
    }
    /** The current value, clamped into range. */
    get value() {
      const parsed = Number.parseInt(this.input.value, 10);
      if (Number.isNaN(parsed)) return this.min;
      return Math.min(this.max, Math.max(this.min, parsed));
    }
    set(value) {
      this.input.value = String(Math.min(this.max, Math.max(this.min, value)));
      this.sync();
    }
    focus() {
      this.input.focus();
    }
    /** Runs on Enter, so the form can start without clicking the button. */
    onEnter(handler) {
      this.input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          handler();
        }
      });
    }
    step(delta) {
      const raw = Number.parseInt(this.input.value, 10);
      const base = Number.isNaN(raw) ? this.min : raw;
      this.set(base + delta);
    }
    clamp() {
      if (this.input.value === "") return;
      this.set(this.value);
    }
    sync() {
      const value = this.value;
      this.up.toggleAttribute("disabled", value >= this.max);
      this.down.toggleAttribute("disabled", value <= this.min);
    }
  };

  // src/views/View.ts
  var View = class {
    constructor(mount) {
      this.mount = mount;
    }
    /** Draws the screen for a model and then runs the subclass hook. */
    render(model) {
      this.mount.innerHTML = this.template(model);
      this.afterRender(model);
    }
    /** Removes the screen and anything it put in the page. */
    destroy() {
      this.mount.innerHTML = "";
    }
    /** Called right after the markup is in the page. */
    afterRender(_model) {
    }
    find(selector) {
      return DomHelpers.require(this.mount, selector);
    }
    findAll(selector) {
      return Array.from(this.mount.querySelectorAll(selector));
    }
  };

  // src/views/SetupView.ts
  var SetupView = class extends View {
    constructor() {
      super(...arguments);
      this.categorySelect = null;
      this.difficultySelect = null;
      this.stepper = null;
      this.playerInput = null;
      this.alertBox = null;
      this.alertTimer = null;
      this.startHandler = null;
    }
    onStart(handler) {
      this.startHandler = handler;
    }
    /** Collects the form values, trimmed and clamped. */
    readSettings() {
      var _a, _b, _c, _d, _e, _f, _g, _h;
      const name = (_b = (_a = this.playerInput) == null ? void 0 : _a.value.trim()) != null ? _b : "";
      return {
        playerName: name.length > 0 ? name : "Player",
        categoryId: (_d = (_c = this.categorySelect) == null ? void 0 : _c.value) != null ? _d : "",
        difficulty: (_f = (_e = this.difficultySelect) == null ? void 0 : _e.value) != null ? _f : "easy",
        rounds: (_h = (_g = this.stepper) == null ? void 0 : _g.value) != null ? _h : APP.rounds.default
      };
    }
    /** The chosen category as a readable name, for the leaderboard. */
    get categoryLabel() {
      var _a, _b;
      return (_b = (_a = this.categorySelect) == null ? void 0 : _a.label) != null ? _b : "Random";
    }
    /**
     * Checks the rounds field before the quiz starts.
     * Returns an error message, or null when the form is fine.
     */
    validate() {
      const raw = this.find("#rounds").value.trim();
      if (raw === "") return "Please enter the number of rounds.";
      const rounds = Number.parseInt(raw, 10);
      if (Number.isNaN(rounds)) return "The number of rounds has to be a number.";
      if (rounds < APP.rounds.min) return `Minimum ${APP.rounds.min} round allowed.`;
      if (rounds > APP.rounds.max) return `Maximum ${APP.rounds.max} rounds allowed.`;
      return null;
    }
    /** Shows a short red message above the start button. */
    showAlert(message) {
      if (!this.alertBox) return;
      if (this.alertTimer !== null) window.clearTimeout(this.alertTimer);
      this.alertBox.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${DomHelpers.escape(message)}`;
      this.alertBox.hidden = false;
      this.alertBox.classList.add("is-visible");
      this.alertTimer = window.setTimeout(() => {
        var _a;
        (_a = this.alertBox) == null ? void 0 : _a.classList.remove("is-visible");
        window.setTimeout(() => {
          if (this.alertBox) this.alertBox.hidden = true;
        }, 250);
      }, 3200);
    }
    /** Puts the form back to its first state, for "play again". */
    resetForm() {
      var _a, _b, _c;
      if (this.playerInput) this.playerInput.value = "";
      (_a = this.categorySelect) == null ? void 0 : _a.setValue("");
      (_b = this.difficultySelect) == null ? void 0 : _b.setValue("easy");
      (_c = this.stepper) == null ? void 0 : _c.set(APP.rounds.default);
      if (this.alertBox) this.alertBox.hidden = true;
    }
    template(model) {
      const categoryOptions = model.categories.map(
        (category) => `
          <button type="button" class="select__option${category.id === "" ? " is-selected" : ""}"
                  role="option" aria-selected="${category.id === ""}" data-value="${DomHelpers.escape(category.id)}">
            <i class="fa-solid ${category.icon}"></i>
            <span class="select__option-label">${DomHelpers.escape(category.label)}</span>
          </button>`
      ).join("");
      const difficultyOptions = model.difficulties.map(
        (level) => `
          <button type="button" class="select__option${level.value === "easy" ? " is-selected" : ""}"
                  role="option" aria-selected="${level.value === "easy"}" data-value="${level.value}">
            <i class="fa-solid ${level.icon}"></i>
            <span class="select__option-label">${DomHelpers.escape(level.label)}</span>
          </button>`
      ).join("");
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
    afterRender(model) {
      this.playerInput = this.find("#playerName");
      this.alertBox = this.find('[data-role="alert"]');
      this.categorySelect = new CustomSelect(this.find('[data-role="category"]'));
      this.difficultySelect = new CustomSelect(this.find('[data-role="difficulty"]'));
      this.stepper = new NumberStepper(this.find(".stepper"), model.roundsMin, model.roundsMax);
      const start = this.find('[data-role="start"]');
      start.addEventListener("click", () => {
        var _a;
        return (_a = this.startHandler) == null ? void 0 : _a.call(this, this.readSettings());
      });
      this.stepper.onEnter(() => {
        var _a;
        return (_a = this.startHandler) == null ? void 0 : _a.call(this, this.readSettings());
      });
      window.setTimeout(() => {
        var _a;
        return (_a = this.playerInput) == null ? void 0 : _a.focus();
      }, 120);
    }
  };
  var setupDefaults = {
    categories: CATEGORIES,
    difficulties: DIFFICULTIES,
    roundsDefault: APP.rounds.default,
    roundsMin: APP.rounds.min,
    roundsMax: APP.rounds.max
  };

  // src/views/QuestionView.ts
  var QuestionView = class extends View {
    constructor() {
      super(...arguments);
      this.answerHandler = null;
      this.keyHandler = null;
      this.locked = false;
      this.model = null;
      this.currentOptions = [];
    }
    onAnswer(handler) {
      this.answerHandler = handler;
    }
    /** Marks the chosen answer right or wrong and locks the rest. */
    reveal(chosenIndex) {
      this.locked = true;
      this.detachKeyboard();
      this.findAll(".answer").forEach((button, index) => {
        const option = this.currentOptions[index];
        const isChosen = index === chosenIndex;
        if (option == null ? void 0 : option.isCorrect) button.classList.add("is-correct");
        if (isChosen && !(option == null ? void 0 : option.isCorrect)) button.classList.add("is-wrong");
        if (!isChosen && !(option == null ? void 0 : option.isCorrect)) button.classList.add("is-disabled");
        button.disabled = true;
      });
      const card = this.find(".round");
      card.classList.add(chosenIndex >= 0 ? "is-answered" : "is-expired");
      this.refreshStats();
    }
    /** Time ran out: show the right answer and a notice. */
    revealTimeout() {
      this.locked = true;
      this.detachKeyboard();
      this.findAll(".answer").forEach((button, index) => {
        const option = this.currentOptions[index];
        button.disabled = true;
        if (option == null ? void 0 : option.isCorrect) button.classList.add("is-correct");
        else button.classList.add("is-disabled");
      });
      const notice = document.createElement("div");
      notice.className = "round__notice";
      notice.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
      this.find(".round__score").before(notice);
      this.find(".round").classList.add("is-expired");
      this.refreshStats();
    }
    /** Updates the countdown badge. */
    updateTimer(secondsLeft) {
      const value = this.mount.querySelector(".badge--timer .badge__value");
      if (value) value.textContent = String(Math.max(0, secondsLeft));
      const badge = this.mount.querySelector(".badge--timer");
      badge == null ? void 0 : badge.classList.toggle("is-warning", secondsLeft <= APP.timer.warningAt);
    }
    /** Adds a small score pop when a point is scored. */
    celebrateScore() {
      const score = this.mount.querySelector(".round__score-value");
      if (!score) return;
      score.classList.add("is-bumped");
      window.setTimeout(() => score.classList.remove("is-bumped"), 400);
    }
    destroy() {
      this.detachKeyboard();
      super.destroy();
    }
    template(model) {
      var _a, _b;
      const { session, question } = model;
      this.currentOptions = question.options;
      this.locked = false;
      const difficultyIcon = (_b = (_a = DIFFICULTIES.find((level) => level.value === question.difficulty)) == null ? void 0 : _a.icon) != null ? _b : "fa-gauge-high";
      const answers = question.options.map(
        (option, index) => `
          <button type="button" class="answer" data-index="${index}" role="option"
                  aria-label="Answer ${index + 1}: ${DomHelpers.escape(option.text)}">
            <span class="answer__key">${index + 1}</span>
            <span class="answer__text">${DomHelpers.escape(option.text)}</span>
          </button>`
      ).join("");
      return `
      <section class="card round" role="region" aria-label="Round ${session.roundNumber} of ${session.totalRounds}">
        <div class="progress">
          <div class="progress__head">
            <span class="progress__label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="progress__value">Round ${session.roundNumber}/${session.totalRounds}</span>
          </div>
          <div class="progress__track">
            <div class="progress__fill" style="width: ${session.progress}%"
                 role="progressbar" aria-valuenow="${session.progress}" aria-valuemin="0" aria-valuemax="100"></div>
          </div>
        </div>

        <div class="badges">
          <span class="badge badge--category">
            <i class="fa-solid fa-bookmark"></i>
            <span class="badge__value">${DomHelpers.escape(question.category)}</span>
          </span>
          <span class="badge badge--difficulty badge--${DomHelpers.escape(question.difficulty)}">
            <i class="fa-solid ${difficultyIcon}"></i>
            <span class="badge__value">${DomHelpers.escape(question.difficulty)}</span>
          </span>
          <span class="badge badge--timer" aria-live="polite">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="badge__value">${APP.timer.seconds}</span>s
          </span>
          <span class="badge badge--round">
            <i class="fa-solid fa-gamepad"></i>
            <span class="badge__value">${session.roundNumber}/${session.totalRounds}</span>
          </span>
        </div>

        <h2 class="round__question">${DomHelpers.escape(question.text)}</h2>

        <div class="answers" role="listbox" aria-label="Answers">${answers}</div>

        <p class="round__hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${question.options.length} to answer
        </p>

        <div class="round__score">
          <div class="round__stat">
            <span class="round__stat-label">Score</span>
            <span class="round__score-value">${session.score}</span>
          </div>
          <div class="round__stat">
            <span class="round__stat-label">Streak</span>
            <span class="round__stat-value${session.streak > 1 ? " is-hot" : ""}">${session.streak}</span>
          </div>
        </div>
      </section>
    `;
    }
    /** Paints the score and streak from the session after an answer. */
    refreshStats() {
      var _a;
      const session = (_a = this.model) == null ? void 0 : _a.session;
      if (!session) return;
      const score = this.mount.querySelector(".round__score-value");
      if (score) score.textContent = String(session.score);
      const streak = this.mount.querySelector(".round__stat-value");
      if (streak) {
        streak.textContent = String(session.streak);
        streak.classList.toggle("is-hot", session.streak > 1);
      }
    }
    afterRender(model) {
      this.model = model;
      this.findAll(".answer").forEach((button) => {
        button.addEventListener("click", () => this.handleIndex(Number(button.dataset.index)));
      });
      this.keyHandler = (event) => {
        if (event.key === "Escape") return;
        const keys = APP.keyboard.answerKeys;
        if (!keys.includes(event.key)) return;
        const index = Number.parseInt(event.key, 10) - 1;
        if (index < this.currentOptions.length) this.handleIndex(index);
      };
      document.addEventListener("keydown", this.keyHandler);
    }
    handleIndex(index) {
      var _a;
      if (this.locked || Number.isNaN(index)) return;
      this.locked = true;
      (_a = this.answerHandler) == null ? void 0 : _a.call(this, index);
    }
    detachKeyboard() {
      if (this.keyHandler) {
        document.removeEventListener("keydown", this.keyHandler);
        this.keyHandler = null;
      }
    }
  };

  // src/views/ResultView.ts
  var ResultView = class extends View {
    constructor() {
      super(...arguments);
      this.replayHandler = null;
    }
    onPlayAgain(handler) {
      this.replayHandler = handler;
    }
    template(model) {
      const { record, isNewHighScore, scores, bestStreak } = model;
      const medal = (index) => {
        if (index === 0) return "is-gold";
        if (index === 1) return "is-silver";
        if (index === 2) return "is-bronze";
        return "";
      };
      const rows = scores.map(
        (entry, index) => `
          <li class="board__row ${medal(index)}">
            <span class="board__rank">#${index + 1}</span>
            <span class="board__name">${DomHelpers.escape(entry.name)}</span>
            <span class="board__meta">${entry.score}/${entry.total}</span>
            <span class="board__score">${entry.percentage}%</span>
          </li>`
      ).join("");
      const verdict = record.percentage >= 80 ? "Outstanding! You own this arena." : record.percentage >= 50 ? "Solid run. One more round?" : "Tough arena. Give it another shot.";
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

        ${isNewHighScore ? `<div class="results__badge"><i class="fa-solid fa-star"></i> New High Score!</div>` : ""}

        ${rows ? `<div class="board">
                 <h3 class="board__title"><i class="fa-solid fa-trophy"></i> Leaderboard</h3>
                 <ol class="board__list">${rows}</ol>
               </div>` : ""}

        <button type="button" class="btn btn--primary" data-role="again">
          <i class="fa-solid fa-rotate-right"></i> Play Again
        </button>
      </section>
    `;
    }
    afterRender(_model) {
      const button = this.find('[data-role="again"]');
      button.addEventListener("click", () => {
        button.classList.add("is-busy");
        button.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Loading...';
        window.setTimeout(() => {
          var _a;
          return (_a = this.replayHandler) == null ? void 0 : _a.call(this);
        }, 450);
      });
    }
  };

  // src/views/StatusViews.ts
  var LoadingView = class extends View {
    template(model) {
      var _a;
      return `
      <div class="status" role="status" aria-live="polite">
        <div class="status__spinner"></div>
        <p class="status__text">${DomHelpers.escape((_a = model.message) != null ? _a : "Loading Questions...")}</p>
      </div>
    `;
    }
  };
  var ErrorView = class extends View {
    template(model) {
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
    afterRender(model) {
      this.find('[data-role="retry"]').addEventListener("click", () => model.onRetry());
    }
  };

  // src/QuizApp.ts
  var QuizApp = class _QuizApp {
    constructor(root, dependencies = {}) {
      this.root = root;
      this.sound = SoundManager.shared;
      this.session = null;
      this.timer = null;
      this.categoryLabel = "Any";
      var _a, _b;
      this.api = (_a = dependencies.api) != null ? _a : new TriviaApiClient();
      this.store = (_b = dependencies.store) != null ? _b : new HighScoreStore(window.localStorage);
      this.root.innerHTML = _QuizApp.shell();
      const stage = DomHelpers.require(this.root, '[data-role="stage"]');
      this.setupView = new SetupView(stage);
      this.questionView = new QuestionView(stage);
      this.resultView = new ResultView(stage);
      this.loadingView = new LoadingView(stage);
      this.errorView = new ErrorView(stage);
      this.wireViews();
    }
    /** Draws the first screen. */
    boot() {
      this.showSetup();
      this.wireSoundToggle();
    }
    wireViews() {
      this.setupView.onStart((settings) => void this.start(settings));
      this.questionView.onAnswer((index) => this.answer(index));
      this.resultView.onPlayAgain(() => this.showSetup());
    }
    showSetup() {
      var _a;
      (_a = this.timer) == null ? void 0 : _a.stop();
      this.timer = null;
      this.session = null;
      this.setupView.render(setupDefaults);
      this.setupView.resetForm();
    }
    /** Validates the form, then loads questions and plays the first round. */
    async start(settings) {
      const problem = this.setupView.validate();
      if (problem) {
        this.setupView.showAlert(problem);
        return;
      }
      this.sound.unlock();
      this.categoryLabel = this.setupView.categoryLabel;
      this.loadingView.render({ message: "Loading Questions..." });
      try {
        const questions = await this.api.fetchQuestions(settings);
        this.session = new QuizSession(settings, questions);
        this.showRound();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to load questions. Please try again.";
        this.errorView.render({ message, onRetry: () => this.showSetup() });
      }
    }
    /** Draws the current round and starts its countdown. */
    showRound() {
      var _a;
      const question = (_a = this.session) == null ? void 0 : _a.current;
      if (!this.session || !question) {
        this.finish();
        return;
      }
      this.questionView.render({ session: this.session, question });
      this.startTimer();
    }
    startTimer() {
      var _a;
      (_a = this.timer) == null ? void 0 : _a.stop();
      this.timer = new CountdownTimer(
        APP.timer.seconds,
        (secondsLeft) => {
          this.questionView.updateTimer(secondsLeft);
          if (secondsLeft > 0 && secondsLeft <= APP.timer.warningAt) this.sound.warning();
        },
        () => this.timeUp()
      );
      this.timer.start();
    }
    answer(index) {
      var _a, _b, _c;
      const question = (_a = this.session) == null ? void 0 : _a.current;
      if (!this.session || !question) return;
      (_b = this.timer) == null ? void 0 : _b.stop();
      const choice = question.options[index];
      const wasCorrect = (_c = choice == null ? void 0 : choice.isCorrect) != null ? _c : false;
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
    timeUp() {
      var _a;
      if (!((_a = this.session) == null ? void 0 : _a.current)) return;
      this.session.recordOutcome(false);
      this.sound.timeUp();
      this.questionView.revealTimeout();
      this.scheduleNextRound();
    }
    scheduleNextRound() {
      window.setTimeout(() => {
        var _a;
        if ((_a = this.session) == null ? void 0 : _a.advance()) this.showRound();
        else this.finish();
      }, APP.animation.feedbackDelay);
    }
    /** Ends the game: saves a qualifying score and shows the results screen. */
    finish() {
      var _a;
      const session = this.session;
      if (!session) return;
      (_a = this.timer) == null ? void 0 : _a.stop();
      this.sound.complete();
      const record = {
        name: session.settings.playerName,
        score: session.score,
        total: session.totalRounds,
        percentage: session.percentage,
        difficulty: session.settings.difficulty,
        category: this.categoryLabel,
        date: (/* @__PURE__ */ new Date()).toLocaleDateString()
      };
      const isNewHighScore = this.store.qualifies(record.percentage);
      const scores = isNewHighScore ? this.store.add(record) : this.store.all();
      this.resultView.render({
        record,
        isNewHighScore,
        scores,
        bestStreak: session.bestStreak
      });
    }
    wireSoundToggle() {
      const toggle = this.root.querySelector('[data-role="sound"]');
      if (!toggle) return;
      toggle.addEventListener("click", () => {
        const enabled = this.sound.toggle();
        toggle.innerHTML = enabled ? '<i class="fa-solid fa-volume-high"></i>' : '<i class="fa-solid fa-volume-xmark"></i>';
        toggle.setAttribute("aria-label", enabled ? "Mute sound" : "Unmute sound");
        if (enabled) this.sound.unlock();
      });
    }
    static shell() {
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
  };

  // src/main.ts
  function bootstrap() {
    const root = DomHelpers.require(document, "#app");
    new QuizApp(root).boot();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
//# sourceMappingURL=quizmaster.js.map
