import { useRef, useState } from 'react';

type Rec = { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

/** Speech to text where the browser supports it (Chrome on Android, Safari on iPhone). */
export function useVoice(onText: (t: string) => void) {
  const [listening, setListening] = useState(false);
  const rec = useRef<Rec | null>(null);
  const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
  const supported = !!Ctor;
  const start = (lang = 'en-KE') => {
    if (!Ctor || listening) return;
    try {
      const r = new Ctor();
      r.lang = lang; r.interimResults = false; r.continuous = false;
      r.onresult = (e) => { const t = Array.from(e.results).map((x) => x[0].transcript).join(' ').trim(); if (t) onText(t); };
      r.onend = () => setListening(false);
      r.onerror = () => setListening(false);
      rec.current = r;
      r.start();
      setListening(true);
    } catch { setListening(false); }
  };
  const stop = () => { rec.current?.stop(); setListening(false); };
  return { supported, listening, start, stop };
}
