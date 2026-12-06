import { useEffect, useEffectEvent } from "react";

const NON_TEXT_INPUTS = new Set(["range", "checkbox", "radio", "button", "submit", "reset", "color", "file"]);

/** True when the keypress is going into a text field, so hotkeys must stay out of the way. */
export const isTypingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLInputElement) return !NON_TEXT_INPUTS.has(target.type);
  return false;
};

/** Hotkeys ignore typing in fields and browser/OS shortcuts (Ctrl/Cmd). Alt is allowed: zoom uses it. */
export const shouldIgnoreHotkey = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || isTypingTarget(e.target);

type Handler = (e: KeyboardEvent) => void;

/**
 * Register keyboard shortcuts on the window.
 * Keys are matched against `KeyboardEvent.key`; single letters are matched case-insensitively,
 * so write them in lowercase ("a", not "A").
 */
const useHotkeys = (keys: Record<string, Handler>, enabled = true) => {
  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (shouldIgnoreHotkey(e)) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys[key]?.(e);
  });

  useEffect(() => {
    if (!enabled) return;
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
};

export default useHotkeys;
