import { ReactNode } from "react";

/** Full-screen layer that centres a popup. Wheel events inside it don't change the volume (see Volume). */
const Overlay = ({ children }: { children: ReactNode }) => (
  <div
    data-overlay
    className="absolute top-0 w-screen h-screen flex items-center justify-center pointer-events-none z-50"
  >
    {children}
  </div>
);

export default Overlay;
