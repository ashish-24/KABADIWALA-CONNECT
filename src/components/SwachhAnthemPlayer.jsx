import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

const YOUTUBE_VIDEO_ID = 'nZsupiis3Yk';
const MUTE_KEY = 'kc_anthem_muted';

export default function SwachhAnthemPlayer() {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const startedRef = useRef(false);

  useEffect(() => {
    if (muted || startedRef.current) return;

    const startOnInteraction = () => {
      if (startedRef.current || muted) return;
      startedRef.current = true;
      setPlaying(true);
      window.removeEventListener('pointerdown', startOnInteraction);
      window.removeEventListener('keydown', startOnInteraction);
    };

    window.addEventListener('pointerdown', startOnInteraction, { once: true });
    window.addEventListener('keydown', startOnInteraction, { once: true });

    return () => {
      window.removeEventListener('pointerdown', startOnInteraction);
      window.removeEventListener('keydown', startOnInteraction);
    };
  }, [muted]);

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      setMuted(true);
      try {
        localStorage.setItem(MUTE_KEY, '1');
      } catch {
        // ignore
      }
    } else {
      startedRef.current = true;
      setMuted(false);
      setPlaying(true);
      try {
        localStorage.setItem(MUTE_KEY, '0');
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-40">
      {playing && (
        <iframe
          className="w-px h-px opacity-0 pointer-events-none absolute"
          src={`https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&loop=1&playlist=${YOUTUBE_VIDEO_ID}&rel=0`}
          title="Gaadi Wala Aaya Ghar Se Kachra Nikal"
          allow="autoplay; encrypted-media"
        />
      )}

      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Mute song' : 'Play song'}
        title={playing ? 'Stop Gaadi Wala Aaya song' : 'Play Gaadi Wala Aaya song'}
        className={`w-10 h-10 rounded-full shadow-lg border flex items-center justify-center transition-all ${
          playing
            ? 'bg-[#059669] text-white border-[#059669]'
            : 'bg-white/95 backdrop-blur border-[#E6E3F4] text-[#6C47FF] hover:border-[#6C47FF]/50 hover:bg-[#F5F3FF]'
        }`}
      >
        {playing ? (
          <Volume2 className="w-4 h-4 animate-pulse" />
        ) : (
          <VolumeX className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}
