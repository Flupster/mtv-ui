import { create } from "zustand";

const HIDE_AFTER_MS = 3000;

type ControlBarStore = {
  visible: boolean;
  // The bar stays up while the pointer is over it, or while something holds it (an open menu, the unmute hint).
  hovering: boolean;
  holds: number;
};

export const useControlBarStore = create<ControlBarStore>()(() => ({
  visible: true,
  hovering: false,
  holds: 0,
}));

let hideTimer: ReturnType<typeof setTimeout> | undefined;
let swallowClicksUntil = 0;

const isHeld = () => {
  const { hovering, holds } = useControlBarStore.getState();
  return hovering || holds > 0;
};

/** Show the bar and restart the hide countdown. */
export const showControlBar = () => {
  useControlBarStore.setState({ visible: true });
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    if (!isHeld()) useControlBarStore.setState({ visible: false });
  }, HIDE_AFTER_MS);
};

export const setControlBarHovering = (hovering: boolean) => {
  useControlBarStore.setState({ hovering });
  if (!hovering) showControlBar();
};

/** Keep the bar visible until the returned release function is called. */
export const holdControlBar = () => {
  useControlBarStore.setState((s) => ({ holds: s.holds + 1, visible: true }));
  return () => {
    useControlBarStore.setState((s) => ({ holds: Math.max(0, s.holds - 1) }));
    showControlBar();
  };
};

/**
 * A tap on a hidden bar should only reveal it, not press whatever button was under the finger.
 * Mouse users reveal the bar by moving, so this only applies to touch and pen.
 */
export const onRevealingPointerDown = (e: PointerEvent) => {
  if (e.pointerType !== "mouse" && !useControlBarStore.getState().visible) {
    swallowClicksUntil = performance.now() + 500;
  }
  showControlBar();
};

export const shouldSwallowClick = () => performance.now() < swallowClicksUntil;

export const useControlBarVisible = () => useControlBarStore((s) => s.visible);
