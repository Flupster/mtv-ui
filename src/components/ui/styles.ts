/** The look shared by every popup: menus, overlays, admin panels. */
export const PANEL =
  "text-xs text-whiteish [text-shadow:none] bg-black/50 border border-white/10 rounded-xl shadow-lg shadow-black/30 backdrop-blur-md";

/** Small uppercase section heading, as used in the menus. */
export const LABEL = "text-[10px] font-semibold uppercase tracking-wider text-whiteish/50 select-none";

/** Secondary button: outlined, lights up on hover. */
export const BUTTON =
  "px-2.5 py-1 rounded-md border border-white/15 bg-white/5 cursor-pointer whitespace-nowrap transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:pointer-events-none";

/** Primary button: the one main action in a panel. */
export const BUTTON_PRIMARY =
  "px-2.5 py-1 rounded-md border border-white bg-white/90 text-black font-medium cursor-pointer whitespace-nowrap transition-colors hover:bg-white disabled:opacity-40 disabled:pointer-events-none";

/** Text input on a dark panel. */
export const INPUT =
  "w-full px-2.5 py-1.5 rounded-md border border-white/15 bg-black/30 text-white placeholder:text-whiteish/40 outline-none transition-colors focus:border-white/40";
