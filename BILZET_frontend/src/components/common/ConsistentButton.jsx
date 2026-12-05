import { forwardRef } from "react";
import Button, { IconCircleDropdown, CIRCLE_VARIANTS } from "./Button";

/**
 * ConsistentButton
 * Unified button wrapper guaranteeing touch-friendly >=44px hit area on mobile
 * and consistent BILZET black/white/green styling across desktop & mobile.
 */
const ConsistentButton = forwardRef(function ConsistentButton(
  { className = "", ...props },
  ref
) {
  return (
    <Button
      ref={ref}
      className={`min-h-[44px] sm:min-h-0 touch-manipulation ${className}`}
      {...props}
    />
  );
});

export { IconCircleDropdown, CIRCLE_VARIANTS };
export default ConsistentButton;
