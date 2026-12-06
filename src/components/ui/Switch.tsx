/** The switch graphic: a track with a sliding knob. Put it inside a button with role="switch". */
const Switch = ({ on }: { on: boolean }) => (
  <span
    className={`relative h-4 w-8 shrink-0 rounded-full transition-colors ${on ? "bg-emerald-500/80" : "bg-white/20"}`}
  >
    <span
      className={`absolute top-0.5 left-0.5 size-3 rounded-full bg-white shadow transition-transform ${
        on ? "translate-x-4" : "translate-x-0"
      }`}
    />
  </span>
);

export default Switch;
