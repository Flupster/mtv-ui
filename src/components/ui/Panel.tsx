import { ReactNode } from "react";
import { X } from "@phosphor-icons/react";
import { LABEL, PANEL } from "./styles";

type PanelProps = {
  title: string;
  /** Small faded text next to the title, e.g. a count. */
  meta?: ReactNode;
  /** Buttons on the right of the header, before the close button. */
  actions?: ReactNode;
  onClose: () => void;
  className?: string;
  children: ReactNode;
};

/** A popup panel with a header (title, extras, close button), in the shared popup style. */
const Panel = ({ title, meta, actions, onClose, className = "", children }: PanelProps) => (
  <div className={`flex flex-col pointer-events-auto ${PANEL} ${className}`}>
    <header className="flex items-center gap-3 px-3 py-2 border-b border-white/10">
      <span className={LABEL}>{title}</span>
      {meta && <span className="text-whiteish/50">{meta}</span>}

      <div className="ml-auto flex items-center gap-1.5">
        {actions}
        <button
          type="button"
          aria-label="Close"
          title="Close (Esc)"
          onClick={onClose}
          className="ml-1 p-1 rounded-md cursor-pointer text-whiteish/60 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X weight="bold" />
        </button>
      </div>
    </header>
    {children}
  </div>
);

export default Panel;
