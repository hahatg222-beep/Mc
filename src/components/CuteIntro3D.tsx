import { useEffect, useRef } from 'react';

interface CuteIntro3DProps {
  variant?: 'intro' | 'menu';
}

export const LOBBY_INTRO_VIDEO_SRC = '/assets/aistudio/VID_20261229_054200_84ce1adf.mp4';
export const LOBBY_INTRO_POSTER_SRC = '/assets/aistudio/lobby_poster.jpg';

export function CuteIntro3D({ variant = 'menu' }: CuteIntro3DProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    const tryPlay = () => {
      const playAttempt = el.play();
      if (playAttempt && typeof playAttempt.catch === 'function') {
        playAttempt.catch(() => {
          // Autoplay fallback handled silently by muted/playsInline attributes
        });
      }
    };
    tryPlay();
    el.addEventListener('canplay', tryPlay, { once: true });
    return () => el.removeEventListener('canplay', tryPlay);
  }, []);

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none overflow-hidden select-none bg-[#0d111f]"
      data-testid="cute-intro-3d"
      data-variant={variant}
    >
      <video
        ref={videoRef}
        src={LOBBY_INTRO_VIDEO_SRC}
        poster={LOBBY_INTRO_POSTER_SRC}
        data-testid="lobby-intro-video"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="w-full h-full object-cover object-center"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(12, 16, 30, 0.08) 0%, rgba(10, 14, 26, 0.36) 75%, rgba(8, 10, 20, 0.56) 100%)',
        }}
      />
    </div>
  );
}
