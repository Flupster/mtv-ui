import { ReactNode, useEffect, useRef, useState } from "react";
import BarButton from "./BarButton";
import { LABEL, PANEL } from "@/components/ui/styles";
import useHotkeys from "@/hooks/useHotkeys";
import { holdControlBar } from "./controlBarStore";

type MenuProps = {
  icon: ReactNode;
  label: string;
  /** Tailwind width class for the panel. */
  width?: string;
  /** "center" sits the panel over the icon; "end" lines its right edge up with the icon, for menus near the screen edge. */
  align?: "center" | "end";
  children: ReactNode;
};

/**
 * A control bar menu. Opens on hover with a mouse, and on click/tap for everyone.
 * Opened by hover, it closes when the pointer leaves; opened by click, it stays until
 * you click outside it, click the icon again, or press Escape.
 */
const Menu = ({ icon, label, width = "w-34", align = "center", children }: MenuProps) => {
  const [open, setOpen] = useState<false | "hover" | "click">(false);
  const ref = useRef<HTMLDivElement>(null);

  // Keep the control bar up while this menu is open.
  useEffect(() => {
    if (!open) return;
    return holdControlBar();
  }, [open]);

  // Close a click-opened menu when clicking anywhere else.
  useEffect(() => {
    if (open !== "click") return;
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useHotkeys({ Escape: () => setOpen(false) }, !!open);

  const position = align === "end" ? "right-0" : "left-1/2 -translate-x-1/2";

  return (
    <div
      ref={ref}
      className="relative flex"
      onPointerEnter={(e) => e.pointerType === "mouse" && !open && setOpen("hover")}
      onPointerLeave={(e) => e.pointerType === "mouse" && open === "hover" && setOpen(false)}
    >
      <BarButton
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={!!open}
        onClick={() => setOpen((prev) => (prev === "click" ? false : "click"))}
      >
        {icon}
      </BarButton>

      {/* pb-2 bridges the gap to the icon so the pointer can travel up without the menu closing */}
      <div
        role="menu"
        inert={!open}
        className={`absolute bottom-full pb-2 ${position} ${width} transition-all duration-200 ${
          open ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
        }`}
      >
        <div className={`flex flex-col gap-0.5 p-1 ${PANEL}`}>{children}</div>
      </div>
    </div>
  );
};

type MenuItemProps = {
  active?: boolean;
  onSelect: () => void;
  children: ReactNode;
};

export const MenuItem = ({ active = false, onSelect, children }: MenuItemProps) => (
  <BarButton
    role="menuitemradio"
    aria-checked={active}
    className={`group w-full justify-start! gap-2.5 px-2 py-1.5 rounded-lg border text-left transition-colors ${
      active
        ? "border-white/20 bg-white/10 text-white"
        : "border-transparent hover:border-white/10 hover:bg-white/5 hover:text-white"
    }`}
    onClick={onSelect}
  >
    {/* radio indicator: an empty ring, filled when selected */}
    <span
      className={`flex shrink-0 items-center justify-center size-3.5 rounded-full border transition-colors ${
        active ? "border-white" : "border-whiteish/40 group-hover:border-whiteish"
      }`}
    >
      <span className={`size-1.5 rounded-full bg-white transition-transform ${active ? "scale-100" : "scale-0"}`} />
    </span>
    {children}
  </BarButton>
);

/** A small heading for a group of items. */
export const MenuLabel = ({ children }: { children: ReactNode }) => (
  <div className={`px-2 pt-1.5 pb-0.5 ${LABEL}`}>{children}</div>
);

export const MenuDivider = () => <div className="mx-1 my-1 h-px bg-white/10" />;

export default Menu;
