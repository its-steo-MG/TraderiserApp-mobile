import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { useSettings } from "@/store/settings";

/**
 * Trade sounds, same tones as the web app's lib/sound.ts (synthesised beeps, rendered to WAV).
 * The speaker button on Digits Trading mutes them. Win/lose share a 450 ms lock so they never overlap.
 */
const SOURCES = {
  click: require("../../assets/sounds/click.wav"),
  buy: require("../../assets/sounds/buy.wav"),
  win: require("../../assets/sounds/win.wav"),
  lose: require("../../assets/sounds/lose.wav"),
};
type Name = keyof typeof SOURCES;
const players: Partial<Record<Name, AudioPlayer>> = {};
let ready = false;
let lockedUntil = 0;

function init() {
  if (ready) return;
  ready = true;
  setAudioModeAsync({ playsInSilentMode: true, interruptionMode: "mixWithOthers" }).catch(() => {});
}

function play(name: Name) {
  if (!useSettings.getState().haptics) return;
  try {
    init();
    let p = players[name];
    if (!p) {
      p = createAudioPlayer(SOURCES[name]);
      p.volume = 1;
      players[name] = p;
    }
    p.seekTo(0).catch(() => {});
    p.play();
  } catch {
    // Audio is a nice-to-have; never break a trade over it.
  }
}

function tryLock(ms: number) {
  const now = Date.now();
  if (now < lockedUntil) return false;
  lockedUntil = now + ms;
  return true;
}

export const sfx = {
  click: () => play("click"),
  buy: () => play("buy"),
  win: () => tryLock(450) && play("win"),
  lose: () => tryLock(450) && play("lose"),
};

/** Load the players early so the first trade isn't silent. */
export function preloadSounds() {
  try {
    init();
    (Object.keys(SOURCES) as Name[]).forEach((n) => {
      if (!players[n]) players[n] = createAudioPlayer(SOURCES[n]);
    });
  } catch {}
}
