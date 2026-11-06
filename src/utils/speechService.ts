// Browser Web Speech API wrapper for Speech-to-Text (Answering) and Text-to-Speech (Moderator)

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition
  );
}

export class VoiceInputController {
  private recognition: SpeechRecognitionLike | null = null;
  private isListening: boolean = false;

  startListening(callbacks: {
    onTranscript: (text: string, isFinal: boolean) => void;
    onError?: (err: string) => void;
    onEnd?: () => void;
  }): boolean {
    if (typeof window === 'undefined') return false;
    const SpeechRecCtor =
      (window as unknown as Record<string, new () => SpeechRecognitionLike>).SpeechRecognition ||
      (window as unknown as Record<string, new () => SpeechRecognitionLike>).webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      callbacks.onError?.('Speech recognition not supported in this browser.');
      return false;
    }

    this.stopListening();

    try {
      const rec = new SpeechRecCtor();
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 3;

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let combined = '';
        let anyFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          combined += res[0].transcript;
          if (res.isFinal) anyFinal = true;
        }
        callbacks.onTranscript(combined.trim(), anyFinal);
      };

      rec.onerror = (event) => {
        if (event.error !== 'aborted' && event.error !== 'no-speech') {
          callbacks.onError?.(event.error);
        }
      };

      rec.onend = () => {
        this.isListening = false;
        callbacks.onEnd?.();
      };

      this.recognition = rec;
      this.isListening = true;
      rec.start();
      return true;
    } catch (e) {
      this.isListening = false;
      callbacks.onError?.(e instanceof Error ? e.message : 'Failed to start microphone');
      return false;
    }
  }

  stopListening() {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // ignore
      }
      this.recognition = null;
    }
    this.isListening = false;
  }

  getActive(): boolean {
    return this.isListening;
  }
}

export const voiceInput = new VoiceInputController();

/**
 * Moderator Text-to-Speech (TTS) controller that reads the clean question aloud
 * and halts immediately when the player or Ghost Bot buzzes.
 */
export function speakTossupText(text: string, wpm: number, enabled: boolean) {
  stopTossupSpeech();
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    // Map WPM (110..260) to speech rate (0.8..1.35)
    const rate = Math.max(0.75, Math.min(1.4, wpm / 165));
    utterance.rate = rate;
    utterance.pitch = 1.02;
    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore TTS errors
  }
}

export function stopTossupSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}
