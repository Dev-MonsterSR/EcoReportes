import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';

/**
 * Progressive entrance motion for visual containers only.
 * It never owns application state, interactions, or visibility when motion is reduced.
 */
export const useEntranceMotion = <T extends HTMLElement>(selector = '[data-ui-reveal]') => {
  const scope = useRef<T>(null);

  useLayoutEffect(() => {
    const element = scope.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const context = gsap.context(() => {
      const targets = gsap.utils.toArray<HTMLElement>(selector);
      if (!targets.length) return;

      gsap.from(targets, {
        y: 14,
        duration: 0.46,
        ease: 'power2.out',
        stagger: 0.055,
        clearProps: 'transform',
      });
    }, element);

    return () => context.revert();
  }, [selector]);

  return scope;
};
