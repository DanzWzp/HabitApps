import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export type CelebrationKind = 'tick' | 'big';

export type CelebrationEvent = {
  kind: CelebrationKind;
  emoji?: string;
  message?: string;
};

type Listener = (e: CelebrationEvent) => void;

const listeners = new Set<Listener>();

export function subscribeCelebration(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

let getSettings: () => { soundEnabled: boolean; hapticsEnabled: boolean } = () => ({
  soundEnabled: true,
  hapticsEnabled: true,
});

export function configureCelebration(
  getter: () => { soundEnabled: boolean; hapticsEnabled: boolean },
) {
  getSettings = getter;
}

let webAudioCtx: any = null;

function getAudioContext() {
  if (Platform.OS !== 'web') return null;
  if (webAudioCtx) return webAudioCtx;
  if (typeof window === 'undefined') return null;
  const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return null;
  webAudioCtx = new Ctx();
  return webAudioCtx;
}

function playWebTone(frequency: number, durationMs: number, type: OscillatorType = 'sine', gain = 0.18) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  } catch {}
}

function playChime(kind: CelebrationKind) {
  if (!getSettings().soundEnabled) return;
  if (Platform.OS !== 'web') return;
  if (kind === 'tick') {
    playWebTone(880, 120, 'sine', 0.14);
    setTimeout(() => playWebTone(1320, 160, 'sine', 0.12), 70);
  } else {
    // ascending arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => setTimeout(() => playWebTone(f, 260, 'triangle', 0.18), i * 90));
  }
}

function runHaptic(kind: CelebrationKind) {
  if (!getSettings().hapticsEnabled) return;
  if (Platform.OS === 'web') {
    if (typeof navigator !== 'undefined' && (navigator as any).vibrate) {
      (navigator as any).vibrate(kind === 'big' ? [40, 30, 60] : 30);
    }
    return;
  }
  try {
    if (kind === 'big') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  } catch {}
}

export function celebrate(event: CelebrationEvent) {
  playChime(event.kind);
  runHaptic(event.kind);
  for (const l of listeners) l(event);
}
