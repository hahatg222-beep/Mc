import { useEffect, useRef, useState } from 'react';
import { computeChibiIntroRunnerPose } from '../game/uiModels';

interface IntroOverlayProps {
  onDone: () => void;
}

const PROGRESS_SEGMENTS = 14;
const INTRO_DURATION_MS = 5000;
const INTRO_IMAGE_SRC = '/assets/aistudio/1798460967949_7b938a34.png';

export function IntroOverlay({ onDone }: IntroOverlayProps) {
  const [phase, setPhase] = useState<'enter' | 'exit'>('enter');
  const [progress, setProgress] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const finishedRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;
    const step = (now: number) => {
      const elapsedMs = Math.max(0, now - start);
      const pct = Math.min(100, (elapsedMs / INTRO_DURATION_MS) * 100);
      setProgress(pct);
      setElapsedSec(elapsedMs / 1000);
      if (!finishedRef.current) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);

    const tExit = window.setTimeout(() => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setProgress(100);
      setPhase('exit');
      window.setTimeout(() => onDoneRef.current(), 420);
    }, INTRO_DURATION_MS);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(tExit);
    };
  }, []);

  const litSegments = Math.max(1, Math.round((progress / 100) * PROGRESS_SEGMENTS));
  const zoomScale = 1 + (progress / 100) * 0.06;
  const runner = computeChibiIntroRunnerPose(progress, elapsedSec);
  const legDeg = (runner.legSwingRad * 180) / Math.PI;
  const armDeg = (runner.armSwingRad * 180) / Math.PI;
  const puffPhase = (elapsedSec * 4) % 1;

  return (
    <div
      data-testid="intro-overlay"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-end bg-[#12162b] transition-opacity duration-500 select-none overflow-hidden ${
        phase === 'exit' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-bleed attached intro artwork with subtle cinematic Ken Burns zoom */}
      <img
        src={INTRO_IMAGE_SRC}
        alt="Minecraft Adventure Intro"
        data-testid="intro-artwork-img"
        className="absolute inset-0 w-full h-full object-cover object-center"
        style={{ transform: `scale(${zoomScale.toFixed(4)})` }}
      />

      {/* Soft cinematic twilight vignette & warm bottom gradient so progress bar pops cleanly */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(255,214,158,0.06) 0%, rgba(16,18,40,0.28) 72%, rgba(8,10,24,0.62) 100%), linear-gradient(180deg, rgba(14,16,38,0.22) 0%, rgba(14,16,38,0) 40%, rgba(10,12,24,0.68) 100%)',
        }}
      />

      {/* Bottom segmented 5-second loading bar with running chibi character (no skip button) */}
      <div className="relative z-20 flex flex-col items-center gap-1.5 px-6 pb-6 sm:pb-9 text-center">
        <p
          className="text-xs sm:text-sm font-display font-bold tracking-widest uppercase text-[#fff3b0]"
          style={{ textShadow: '0 2px 6px rgba(0,0,0,0.75)' }}
        >
          Đang mở thế giới phiêu lưu...
        </p>

        {/* Running Chibi track positioned directly over the loading bar */}
        <div className="relative w-56 sm:w-80 pt-10">
          <div
            data-testid="intro-chibi-runner"
            aria-hidden="true"
            className="absolute top-0 pointer-events-none"
            style={{
              left: `${runner.xPct.toFixed(2)}%`,
              transform: `translate(-50%, ${(-runner.bobPx).toFixed(2)}px) rotate(${runner.leanDeg.toFixed(1)}deg)`,
            }}
          >
            <svg viewBox="0 0 44 46" className="w-10 h-11 overflow-visible drop-shadow-[0_3px_5px_rgba(0,0,0,0.7)]">
              {/* Trailing run dust puffs */}
              <circle
                cx={6 - puffPhase * 9}
                cy={40 - puffPhase * 3}
                r={3.2 - puffPhase * 1.8}
                fill={`rgba(255, 245, 210, ${(0.75 - puffPhase * 0.65).toFixed(2)})`}
              />
              <circle
                cx={11 - ((puffPhase + 0.5) % 1) * 9}
                cy={41 - ((puffPhase + 0.5) % 1) * 2.5}
                r={2.5 - ((puffPhase + 0.5) % 1) * 1.4}
                fill={`rgba(255, 245, 210, ${(0.65 - ((puffPhase + 0.5) % 1) * 0.55).toFixed(2)})`}
              />

              {/* Fluttering scarf / cape */}
              <path
                d={`M 18 22 Q ${8 - Math.sin(runner.stridePhase) * 2.5} ${24 + Math.cos(runner.stridePhase) * 2} 6 29 L 17 28 Z`}
                fill="#ef4444"
                stroke="#181214"
                strokeWidth="1.2"
              />

              {/* Back leg */}
              <g transform={`translate(21 31) rotate(${(-legDeg).toFixed(1)})`}>
                <rect x="-2.4" y="0" width="4.8" height="8.5" rx="1.4" fill="#312e81" stroke="#181214" strokeWidth="1.2" />
                <rect x="-2.4" y="6.8" width="5.6" height="3.2" rx="1" fill="#5c4330" stroke="#181214" strokeWidth="1.1" />
              </g>

              {/* Back arm */}
              <g transform={`translate(20 22) rotate(${(-armDeg).toFixed(1)})`}>
                <rect x="-2" y="0" width="4" height="8.5" rx="1.4" fill="#ec4899" stroke="#181214" strokeWidth="1.1" />
                <rect x="-1.8" y="6.2" width="3.6" height="3.2" rx="1" fill="#fde2c8" stroke="#181214" strokeWidth="1.1" />
              </g>

              {/* Front leg */}
              <g transform={`translate(23 31) rotate(${legDeg.toFixed(1)})`}>
                <rect x="-2.4" y="0" width="4.8" height="8.5" rx="1.4" fill="#4f46e5" stroke="#181214" strokeWidth="1.2" />
                <rect x="-2.4" y="6.8" width="5.6" height="3.2" rx="1" fill="#785a43" stroke="#181214" strokeWidth="1.1" />
              </g>

              {/* Chibi torso */}
              <rect x="17" y="20" width="10.5" height="12.5" rx="2.4" fill="#f472b6" stroke="#181214" strokeWidth="1.3" />

              {/* Front arm */}
              <g transform={`translate(23 22) rotate(${armDeg.toFixed(1)})`}>
                <rect x="-2" y="0" width="4" height="8.5" rx="1.4" fill="#f472b6" stroke="#181214" strokeWidth="1.2" />
                <rect x="-1.8" y="6.2" width="3.6" height="3.2" rx="1" fill="#fde2c8" stroke="#181214" strokeWidth="1.1" />
              </g>

              {/* Bouncing ponytail */}
              <g transform={`translate(14 10) rotate(${(-14 + Math.sin(runner.stridePhase) * 10).toFixed(1)})`}>
                <rect x="-4.5" y="0" width="4.5" height="9" rx="2" fill="#d97236" stroke="#181214" strokeWidth="1.2" />
              </g>

              {/* Big cute chibi head (side-front 3/4 view running right) */}
              <rect x="14.5" y="4.5" width="16.5" height="15.5" rx="3.4" fill="#fde2c8" stroke="#181214" strokeWidth="1.4" />
              {/* Hair crown & bangs */}
              <path
                d="M 14.5 9.5 Q 14.5 4.5 18 4.5 L 27.6 4.5 Q 31 4.5 31 8.5 L 31 10 L 21 10 L 18 13 L 14.5 13 Z"
                fill="#d97236"
                stroke="#181214"
                strokeWidth="1.2"
              />
              {/* Bright anime eye + blush */}
              <rect x="25.2" y="11" width="3.2" height="3.8" rx="1" fill="#181214" />
              <rect x="26.6" y="11.4" width="1.2" height="1.2" fill="#ffffff" />
              <ellipse cx="24" cy="16" rx="1.9" ry="1" fill="#ff7aa2" opacity="0.7" />
              <path d="M 27 16.8 Q 28.5 18 29.8 16.6" fill="none" stroke="#8c4b42" strokeWidth="1.1" strokeLinecap="round" />
            </svg>
          </div>

          <div
            className="w-full p-1 bg-[#141219]/90 border-2 border-[#a89b84] grid gap-1 shadow-[0_6px_22px_rgba(0,0,0,0.55)]"
            style={{ gridTemplateColumns: `repeat(${PROGRESS_SEGMENTS}, minmax(0, 1fr))` }}
            aria-label="Đang mở thế giới"
            data-testid="intro-progress-bar"
          >
            {Array.from({ length: PROGRESS_SEGMENTS }, (_, idx) => {
              const active = idx < litSegments;
              return (
                <div
                  key={idx}
                  className={`h-2.5 transition-colors duration-75 ${
                    active
                      ? 'bg-gradient-to-b from-[#9ef56f] to-[#4fa832] shadow-[inset_0_1px_0_#dcffc2]'
                      : 'bg-[#2c2630]'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
