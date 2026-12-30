import { useEffect, useRef, useState } from 'react';
import { computeChibiIntroRunnerPose } from '../game/uiModels';

interface WorldLoadingModalProps {
  worldName?: string;
  onDone: () => void;
}

const WORLD_LOADING_DURATION_MS = 3200;
const WORLD_LOADING_IMAGE_SRC = '/assets/aistudio/snaptik.vn_7713648119933570343_12_360fd0fa.jpg';

export function WorldLoadingModal({ onDone }: WorldLoadingModalProps) {
  const [progress, setProgress] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const onDoneRef = useRef(onDone);
  const finishedRef = useRef(false);

  onDoneRef.current = onDone;

  useEffect(() => {
    const startMs = Date.now();
    let doneTimer: number | null = null;
    const interval = window.setInterval(() => {
      const elapsedMs = Date.now() - startMs;
      const pct = Math.min(100, (elapsedMs / WORLD_LOADING_DURATION_MS) * 100);
      setProgress(pct);
      setElapsedSec(elapsedMs / 1000);
      if (pct >= 100 && !finishedRef.current) {
        finishedRef.current = true;
        window.clearInterval(interval);
        doneTimer = window.setTimeout(() => {
          onDoneRef.current();
        }, 250);
      }
    }, 50);
    return () => {
      window.clearInterval(interval);
      if (doneTimer !== null) {
        window.clearTimeout(doneTimer);
      }
    };
  }, []);

  const runner = computeChibiIntroRunnerPose(progress, elapsedSec);
  const legDeg = (runner.legSwingRad * 180) / Math.PI;
  const armDeg = (runner.armSwingRad * 180) / Math.PI;
  const litSegments = Math.max(1, Math.round((progress / 100) * 16));
  const zoomScale = 1 + (progress / 100) * 0.05;

  return (
    <div
      data-testid="world-loading-modal"
      className="fixed inset-0 z-50 flex flex-col items-center justify-end bg-[#0d1020] select-none overflow-hidden pb-10 sm:pb-14 px-4"
    >
      {/* Background artwork */}
      <img
        src={WORLD_LOADING_IMAGE_SRC}
        alt="World Loading Intro"
        className="absolute inset-0 w-full h-full object-cover object-center"
        style={{ transform: `scale(${zoomScale.toFixed(4)})` }}
      />

      {/* Cinematic gradient overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(255,200,120,0.06) 0%, rgba(10,14,30,0.35) 70%, rgba(8,10,22,0.75) 100%), linear-gradient(180deg, rgba(10,12,24,0.2) 0%, rgba(10,12,24,0) 40%, rgba(8,10,20,0.85) 100%)',
        }}
      />

      {/* Minimalist bare loading bar with running chibi (no card frame or text lines) */}
      <div className="relative z-20 max-w-sm w-full pt-9 px-1">
        <div
          aria-hidden="true"
          className="absolute top-0 pointer-events-none"
          style={{
            left: `${runner.xPct.toFixed(2)}%`,
            transform: `translate(-50%, ${(-runner.bobPx).toFixed(2)}px) rotate(${runner.leanDeg.toFixed(1)}deg)`,
          }}
        >
          <svg viewBox="0 0 44 46" className="w-10 h-11 overflow-visible drop-shadow-[0_3px_5px_rgba(0,0,0,0.8)]">
            <g transform={`translate(21 31) rotate(${(-legDeg).toFixed(1)})`}>
              <rect x="-2.4" y="0" width="4.8" height="8.5" rx="1.4" fill="#312e81" stroke="#181214" strokeWidth="1.2" />
              <rect x="-2.4" y="6.8" width="5.6" height="3.2" rx="1" fill="#5c4330" stroke="#181214" strokeWidth="1.1" />
            </g>
            <g transform={`translate(20 22) rotate(${(-armDeg).toFixed(1)})`}>
              <rect x="-2" y="0" width="4" height="8.5" rx="1.4" fill="#ec4899" stroke="#181214" strokeWidth="1.1" />
              <rect x="-1.8" y="6.2" width="3.6" height="3.2" rx="1" fill="#fde2c8" stroke="#181214" strokeWidth="1.1" />
            </g>
            <g transform={`translate(23 31) rotate(${legDeg.toFixed(1)})`}>
              <rect x="-2.4" y="0" width="4.8" height="8.5" rx="1.4" fill="#4f46e5" stroke="#181214" strokeWidth="1.2" />
              <rect x="-2.4" y="6.8" width="5.6" height="3.2" rx="1" fill="#785a43" stroke="#181214" strokeWidth="1.1" />
            </g>
            <rect x="17" y="20" width="10.5" height="12.5" rx="2.4" fill="#f472b6" stroke="#181214" strokeWidth="1.3" />
            <g transform={`translate(23 22) rotate(${armDeg.toFixed(1)})`}>
              <rect x="-2" y="0" width="4" height="8.5" rx="1.4" fill="#f472b6" stroke="#181214" strokeWidth="1.2" />
              <rect x="-1.8" y="6.2" width="3.6" height="3.2" rx="1" fill="#fde2c8" stroke="#181214" strokeWidth="1.1" />
            </g>
            <rect x="14.5" y="4.5" width="16.5" height="15.5" rx="3.4" fill="#fde2c8" stroke="#181214" strokeWidth="1.4" />
            <path
              d="M 14.5 9.5 Q 14.5 4.5 18 4.5 L 27.6 4.5 Q 31 4.5 31 8.5 L 31 10 L 21 10 L 18 13 L 14.5 13 Z"
              fill="#d97236"
              stroke="#181214"
              strokeWidth="1.2"
            />
            <rect x="25.2" y="11" width="3.2" height="3.8" rx="1" fill="#181214" />
            <rect x="26.6" y="11.4" width="1.2" height="1.2" fill="#ffffff" />
          </svg>
        </div>

        {/* Bare segmented progress bar */}
        <div
          className="w-full p-1 bg-[#1a1824]/80 border-2 border-[#8c7e66] grid gap-1 shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
          style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {Array.from({ length: 16 }, (_, idx) => {
            const active = idx < litSegments;
            return (
              <div
                key={idx}
                className={`h-3 ${active ? 'bg-gradient-to-b from-[#9ef56f] to-[#4fa832] shadow-[inset_0_1px_0_#dcffc2]' : 'bg-[#2c2630]/80'}`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
