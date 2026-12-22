import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * iOS takes a WebGL context away when memory runs short or the app sits in the background, and
 * hands it back empty: baked environment light and other render-target contents are gone, so a
 * scene that simply repaints comes back dark. Rebuilding the stage from scratch is the one
 * recovery that is right for every scene, so this wrapper remounts its children when any canvas
 * inside it reports a restored context.
 */
export function RemountOnContextRestore({ children }: { children: ReactNode }) {
  const [generation, setGeneration] = useState(0);
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const onRestored = () => setGeneration((value) => value + 1);
    // The event does not bubble, so listen in the capture phase.
    host.addEventListener('webglcontextrestored', onRestored, true);
    return () => host.removeEventListener('webglcontextrestored', onRestored, true);
  }, []);

  return (
    <div ref={hostRef}>
      <Fragment key={generation}>{children}</Fragment>
    </div>
  );
}
