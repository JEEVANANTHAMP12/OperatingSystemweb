"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type PasswordInputProps = React.ComponentProps<"input"> & {
  leadingIcon?: React.ReactNode;
};

/**
 * Password field with an optional leading icon and a show/hide toggle.
 * Forwards all native input props so `name`, `autoComplete`, `required`,
 * `minLength`, `aria-*`, etc. keep working.
 */
export function PasswordInput({
  className,
  disabled,
  leadingIcon,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = React.useState(false);

  return (
    <div className="group relative">
      {leadingIcon ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors duration-200 group-focus-within:text-primary"
        >
          {leadingIcon}
        </span>
      ) : null}
      <Input
        {...props}
        type={visible ? "text" : "password"}
        disabled={disabled}
        className={cn(
          "h-11 rounded-xl pr-11 transition-all duration-200",
          leadingIcon && "pl-10",
          className,
        )}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={disabled}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        onClick={() => setVisible((value) => !value)}
        className="absolute right-1.5 top-1/2 size-8 -translate-y-1/2 rounded-lg text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </Button>
    </div>
  );
}
