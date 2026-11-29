import { useEffect, useRef, useState } from 'react';

/** iPhone needs a one-time motion permission, asked from a tap. Android just works over https. */
export async function askMotionPermission(): Promise<boolean> {
  const D = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
  if (!D) return false;
  if (typeof D.requestPermission === 'function') {
    try { return (await D.requestPermission()) === 'granted'; } catch { return false; }
  }
  return true;
}

/**
 * Is the phone lying face down? beta is the front/back tilt (-180..180); flat face up is ~0, flat face down is ~±180.
 * Two thresholds stop it flickering when the phone sits on an uneven surface.
 */
export const DOWN_AT = 150;
export const UP_AT = 125;
export function isFaceDown(beta: number, gamma: number, wasDown: boolean): boolean {
  const tilt = Math.abs(beta);
  if (Math.abs(gamma) > 45) return false; // on its side, not face down
  return wasDown ? tilt > UP_AT : tilt > DOWN_AT;
}

/** How long a new position must hold before we believe it (ms). */
export const SETTLE_MS = 700;

export type SensorState = 'off' | 'checking' | 'ready' | 'missing';

export function useFaceDown(enabled: boolean): { faceDown: boolean; sensor: SensorState } {
  const [faceDown, setFaceDown] = useState(false);
  const [sensor, setSensor] = useState<SensorState>('off');
  const raw = useRef(false);
  const stable = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!enabled) { setSensor('off'); setFaceDown(false); stable.current = false; raw.current = false; return; }
    setSensor('checking');
    let heard = false;
    const noSensor = window.setTimeout(() => { if (!heard) setSensor('missing'); }, 2500);
    const onO = (e: DeviceOrientationEvent) => {
      if (e.beta == null) return;
      if (!heard) { heard = true; setSensor('ready'); }
      const down = isFaceDown(e.beta, e.gamma ?? 0, raw.current);
      if (down === raw.current) return;
      raw.current = down;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        if (raw.current !== stable.current) { stable.current = raw.current; setFaceDown(raw.current); }
      }, SETTLE_MS);
    };
    window.addEventListener('deviceorientation', onO);
    return () => { window.removeEventListener('deviceorientation', onO); window.clearTimeout(noSensor); window.clearTimeout(timer.current); };
  }, [enabled]);

  return { faceDown, sensor };
}
