/**
 * Device tilt as a 2D vector in screen space, for moving a painted light or a parallax camera
 * by tilting an iPhone or iPad. Pure maths: the sensor wiring lives in `use-device-tilt.ts`.
 */
export interface TiltVector {
  /** -1 (left edge lowered) .. +1 (right edge lowered) */
  x: number;
  /** -1 (laid flatter) .. +1 (stood more upright), relative to the neutral holding angle */
  y: number;
}

export interface TiltReading {
  /** DeviceOrientationEvent.beta: front-back tilt in degrees */
  beta: number | null;
  /** DeviceOrientationEvent.gamma: left-right tilt in degrees */
  gamma: number | null;
  /** `screen.orientation.angle`: 0, 90, 180 or 270 */
  screenAngle: number;
}

function clampUnit(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

/** Rotates the device-frame angles into "roll" (around the screen's vertical axis) and "pitch". */
function toScreenTilt(reading: TiltReading): { roll: number; pitch: number } | null {
  if (reading.beta === null || reading.gamma === null) return null;
  const { beta, gamma } = reading;
  const angle = ((Math.round(reading.screenAngle / 90) * 90) % 360 + 360) % 360;
  switch (angle) {
    case 90:
      return { roll: beta, pitch: -gamma };
    case 180:
      return { roll: -gamma, pitch: -beta };
    case 270:
      return { roll: -beta, pitch: gamma };
    default:
      return { roll: gamma, pitch: beta };
  }
}

/**
 * Screen rotation in degrees (0, 90, 180 or 270). `screen.orientation` only exists from iOS 16.4;
 * older systems report the same thing as `window.orientation` (0, 90, -90 or 180).
 */
export function resolveScreenAngle(
  screenOrientationAngle: number | undefined,
  legacyWindowOrientation: number | undefined
): number {
  const raw = screenOrientationAngle ?? legacyWindowOrientation ?? 0;
  return ((raw % 360) + 360) % 360;
}

/** No hand turns a device this far between two sensor samples: a bigger step is the sensor re-expressing the same pose. */
const SENSOR_FLIP_DEG = 60;

/**
 * Stateful tracker: whatever angle the child first holds the device at becomes "centre",
 * and it re-centres whenever the screen rotates.
 */
export function createTiltTracker(options: { rangeDeg?: number } = {}) {
  const rangeDeg = options.rangeDeg ?? 22;
  let base: { roll: number; pitch: number; angle: number } | null = null;
  let last: { roll: number; pitch: number } | null = null;

  return {
    update(reading: TiltReading): TiltVector {
      const tilt = toScreenTilt(reading);
      if (!tilt) return { x: 0, y: 0 };
      if (!base || base.angle !== reading.screenAngle) {
        base = { ...tilt, angle: reading.screenAngle };
      } else if (
        last &&
        (Math.abs(tilt.roll - last.roll) > SENSOR_FLIP_DEG || Math.abs(tilt.pitch - last.pitch) > SENSOR_FLIP_DEG)
      ) {
        // beta and gamma jump when the device passes upright (gamma only spans -90..90). Carry the
        // jump into the neutral pose so the picture stays where it was instead of snapping across.
        base.roll += tilt.roll - last.roll;
        base.pitch += tilt.pitch - last.pitch;
      }
      last = tilt;
      return {
        x: clampUnit((tilt.roll - base.roll) / rangeDeg),
        y: clampUnit((tilt.pitch - base.pitch) / rangeDeg),
      };
    },
    recenter() {
      base = null;
      last = null;
    },
  };
}
