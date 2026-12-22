import { useCallback, useEffect, useRef, useState } from 'react';
import { createTiltTracker, resolveScreenAngle, type TiltVector } from './tilt';

/**
 * unsupported: no motion sensor, a desktop, or the person asked for reduced motion.
 * idle:        available, waiting for the child (or parent) to switch it on.
 * active:      tilt readings are flowing.
 * denied:      the system permission prompt was declined.
 */
export type TiltStatus = 'unsupported' | 'idle' | 'active' | 'denied';

type OrientationEventCtor = typeof DeviceOrientationEvent & {
  /** iOS only: must be called from a tap, shows the system motion-access prompt once. */
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

function tiltSupported(): boolean {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return false;
  if ((navigator.maxTouchPoints ?? 0) === 0) return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Lets a scene follow the way the iPhone or iPad is being held: tilt it like a hand mirror and the
 * painted sunlight or the layered scenery moves with it. Always opt-in, never on by default.
 * `onTilt` receives a smoothed vector in -1..1 on both axes, centred on the angle the device was
 * held at when tilt was switched on.
 */
export function useDeviceTilt(onTilt: (vector: TiltVector) => void) {
  const [status, setStatus] = useState<TiltStatus>(() => (tiltSupported() ? 'idle' : 'unsupported'));
  const handlerRef = useRef(onTilt);
  const trackerRef = useRef(createTiltTracker());

  useEffect(() => {
    handlerRef.current = onTilt;
  }, [onTilt]);

  useEffect(() => {
    if (status !== 'active') return;
    const tracker = trackerRef.current;
    tracker.recenter();
    let smoothX = 0;
    let smoothY = 0;

    const onOrientation = (event: DeviceOrientationEvent) => {
      const raw = tracker.update({
        beta: event.beta,
        gamma: event.gamma,
        screenAngle: resolveScreenAngle(
          window.screen.orientation?.angle,
          (window as { orientation?: number }).orientation
        ),
      });
      // Light low-pass filter: sensor noise would otherwise make the light shiver.
      smoothX += (raw.x - smoothX) * 0.2;
      smoothY += (raw.y - smoothY) * 0.2;
      handlerRef.current({ x: smoothX, y: smoothY });
    };

    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [status]);

  // Reduced Motion can be switched on while tilt is running: stop following the device at once.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setStatus(tiltSupported() ? (current) => (current === 'unsupported' ? 'idle' : current) : 'unsupported');
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const start = useCallback(async () => {
    const ctor = window.DeviceOrientationEvent as OrientationEventCtor;
    try {
      const answer = typeof ctor.requestPermission === 'function' ? await ctor.requestPermission() : 'granted';
      setStatus(answer === 'granted' ? 'active' : 'denied');
    } catch {
      setStatus('denied');
    }
  }, []);

  const stop = useCallback(() => {
    setStatus((current) => (current === 'active' ? 'idle' : current));
  }, []);

  return { status, start, stop };
}
