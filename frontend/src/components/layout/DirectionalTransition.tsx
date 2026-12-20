import { useEffect, useState, type ReactNode } from "react";
import { MotionConfig, motion } from "motion/react";

const TRANSITION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type DirectionalTransitionProps = {
  routeKey: string;
  order: number;
  children: ReactNode;
  className?: string;
};

/**
 * Animates page content horizontally according to navbar order:
 * moving to a right-hand nav item slides in from the right (+x),
 * moving to a left-hand nav item slides in from the left (-x).
 */
export function DirectionalTransition({
  routeKey,
  order,
  children,
  className,
}: DirectionalTransitionProps) {
  const [navState, setNavState] = useState({
    routeKey,
    order,
    direction: 0,
  });

  if (navState.routeKey !== routeKey) {
    let nextDirection = 0;
    if (order >= 0 && navState.order >= 0 && order !== navState.order) {
      nextDirection = order > navState.order ? 1 : -1;
    }
    setNavState({
      routeKey,
      order,
      direction: nextDirection,
    });
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [routeKey]);

  const initialX = navState.direction * 36;
  const initialY = navState.direction === 0 ? 8 : 0;

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        key={routeKey}
        initial={{ opacity: 0, x: initialX, y: initialY }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{
          duration: navState.direction === 0 ? 0.24 : 0.34,
          ease: TRANSITION_EASE,
        }}
        className={className}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
