import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ViewportGateProps {
  children: ReactNode;
  fallback?: ReactNode;
  rootMargin?: string;
  className?: string;
}

/**
 * Defers mounting heavy children (like WebGL scenes) until the container is
 * near the viewport so initial page launch stays light on low-end devices.
 */
export function ViewportGate({
  children,
  fallback = null,
  rootMargin = '350px 0px',
  className = '',
}: ViewportGateProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (entered) return;
    const node = hostRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { rootMargin, threshold: 0.01 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [entered, rootMargin]);

  return (
    <div ref={hostRef} className={className}>
      {entered ? children : fallback}
    </div>
  );
}
