import { cn } from "@/lib/utils";

type CookieSwitchProps = {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
};

/**
 * Accessible, spring-animated pill toggle switch for cookie category preferences.
 */
export function CookieSwitch({
  id,
  checked,
  onCheckedChange,
  disabled = false,
  label,
}: CookieSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
        checked
          ? "border-primary bg-primary"
          : "border-border bg-muted hover:border-foreground/25",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none block size-4.5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
          checked ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}
