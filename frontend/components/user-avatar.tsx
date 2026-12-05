import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type UserAvatarProps = {
  src?: string | null;
  initials: string;
  alt?: string;
  className?: string;
  fallbackClassName?: string;
};

/**
 * Avatar with a graceful initials fallback when the image is missing or fails
 * to load. Both states use the same size classes so the header never jumps.
 */
export function UserAvatar({
  src,
  initials,
  alt = "",
  className,
  fallbackClassName,
}: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-hidden={alt ? undefined : true}
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary via-primary to-primary/55 font-semibold text-primary-foreground",
        className,
        fallbackClassName,
      )}
    >
      {initials}
    </span>
  );
}
