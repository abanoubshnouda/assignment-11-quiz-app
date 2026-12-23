/**
 * Synthesised sound effects, built on the Web Audio API so the project ships
 * with no audio files.
 *
 * The class keeps a single shared instance: audio contexts are expensive and
 * browsers limit how many a page may create.
 */
export class SoundManager {
  private static instance: SoundManager | null = null;

  private context: AudioContext | null = null;
  private enabled = true;

  private constructor() {}

  /** The one and only sound manager. */
  public static get shared(): SoundManager {
    if (!SoundManager.instance) {
      SoundManager.instance = new SoundManager();
    }
    return SoundManager.instance;
  }

  /**
   * Creates the audio context. Browsers only allow this after a real user
   * gesture, so the app calls it from the Start button handler.
   */
  public unlock(): void {
    if (!this.context) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
    }
    if (this.context.state === 'suspended') {
      void this.context.resume();
    }
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  public get isEnabled(): boolean {
    return this.enabled;
  }

  public correct(): void {
    this.tone(523.25, 0.1, 'sine', 0.28);
    this.later(() => this.tone(659.25, 0.1, 'sine', 0.28), 100);
    this.later(() => this.tone(783.99, 0.16, 'sine', 0.28), 200);
  }

  public wrong(): void {
    this.tone(200, 0.3, 'sawtooth', 0.18);
  }

  public warning(): void {
    this.tone(600, 0.08, 'square', 0.14);
  }

  public timeUp(): void {
    this.tone(300, 0.2, 'sawtooth', 0.22);
    this.later(() => this.tone(200, 0.3, 'sawtooth', 0.22), 200);
  }

  public complete(): void {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((frequency, index) => {
      this.later(() => this.tone(frequency, 0.2, 'sine', 0.26), index * 150);
    });
  }

  private later(action: () => void, delayMs: number): void {
    window.setTimeout(action, delayMs);
  }

  private tone(frequency: number, duration: number, type: OscillatorType, volume: number): void {
    if (!this.enabled || !this.context) return;

    const context = this.context;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(context.currentTime);
    oscillator.stop(context.currentTime + duration);
  }
}
