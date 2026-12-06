import { ComponentProps } from "react";

/**
 * A control bar button. Clicking it with the mouse doesn't move focus to it, so a later Enter
 * or Space doesn't press it again by accident.
 */
const BarButton = ({ className = "", ...props }: ComponentProps<"button">) => (
  <button
    type="button"
    className={`flex items-center justify-center cursor-pointer ${className}`}
    onMouseDown={(e) => e.preventDefault()}
    {...props}
  />
);

export default BarButton;
