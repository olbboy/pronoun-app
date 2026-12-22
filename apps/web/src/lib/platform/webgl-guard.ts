/**
 * Guards for WebGL inside iOS WebKit, which allows a limited number of live contexts per page
 * and silently drops the oldest one when a new scene asks for more.
 */
interface DisposableRenderer {
  dispose(): void;
  forceContextLoss(): void;
  domElement?: { isConnected: boolean };
}

/**
 * Frees the GPU context right away. `dispose()` alone leaves the context alive until garbage
 * collection, so navigating between 3D scenes can exhaust WebKit's context budget.
 *
 * A canvas still on the page keeps its context: a canvas only ever has one, so a renderer set up
 * again on that canvas (an effect that re-runs) would be handed the lost one and fail.
 */
export function releaseRenderer(renderer: DisposableRenderer | null | undefined): void {
  if (!renderer) return;
  try {
    renderer.dispose();
  } catch {
    // Already torn down.
  }
  if (renderer.domElement?.isConnected) return;
  try {
    renderer.forceContextLoss();
  } catch {
    // The context was lost by the system first.
  }
}

/**
 * Subscribes to context loss/restoration on a canvas. Calling `preventDefault()` on the loss
 * event is what tells the browser the page can handle a restore. Returns an unsubscribe function.
 */
export function watchContextLoss(
  canvas: EventTarget,
  handlers: { onLost: () => void; onRestored: () => void }
): () => void {
  const lost = (event: Event) => {
    event.preventDefault();
    handlers.onLost();
  };
  const restored = () => handlers.onRestored();
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  return () => {
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', restored);
  };
}
