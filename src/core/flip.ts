import { useEffect, useRef, useState } from 'react';

/** Detects the phone lying face down. iPhone needs a one-time permission from a tap. */
export async function askMotionPermission(): Promise<boolean> {
  const D = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
  if (!D) return false;
  if (typeof D.requestPermission === 'function') {
    try { return (await D.requestPermission()) === 'granted'; } catch { return false; }
  }
  return true;
}

export function useFaceDown(enabled: boolean): { faceDown: boolean; supported: boolean } {
  const [faceDown, setFaceDown] = useState(false);
  const [supported, setSupported] = useState(false);
  const last = useRef(false);
  useEffect(() => {
    if (!enabled) return;
    const onO = (e: DeviceOrientationEvent) => {
      if (e.beta == null) return;
      setSupported(true);
      const down = Math.abs(e.beta) > 150 || (Math.abs(e.beta) > 120 && Math.abs(e.gamma ?? 0) < 30 && e.beta < 0);
      if (down !== last.current) { last.current = down; setFaceDown(down); }
    };
    window.addEventListener('deviceorientation', onO);
    return () => window.removeEventListener('deviceorientation', onO);
  }, [enabled]);
  return { faceDown, supported };
}
