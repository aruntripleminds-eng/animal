import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface WelcomeScreenProps {
  onFinish: () => void;
}

const SPLASH_DURATION_MS = 3000;

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onFinish }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onFinishRef = useRef(onFinish);
  const finishedRef = useRef(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const handleComplete = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinishRef.current();
  };

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.muted = false;
      video.play().catch(() => {
        // Fallback if browser autoplay policy requires initial mute until interaction
        video.muted = true;
        setIsMuted(true);
        video.play().catch(() => {});
      });
    }

    const fadeTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, SPLASH_DURATION_MS - 300);

    const finishTimer = setTimeout(() => {
      handleComplete();
    }, SPLASH_DURATION_MS);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, []);

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      videoRef.current.play().catch(() => {});
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleComplete}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleComplete();
      }}
      className={`relative flex-1 bg-[#FFFDF5] overflow-hidden cursor-pointer select-none transition-opacity duration-300 ${
        isFadingOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <video
        ref={videoRef}
        src="/assets/aistudio/gemini_generated_video_d23346c7_729f9da8.mp4"
        autoPlay
        muted={isMuted}
        playsInline
        preload="auto"
        className="w-full h-full object-cover"
      />

      {/* Sound toggle button for splash audio */}
      <button
        type="button"
        onClick={handleToggleMute}
        aria-label={isMuted ? 'Unmute splash video' : 'Mute splash video'}
        className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-[#FFC82C]/90 flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-transform cursor-pointer"
      >
        {isMuted ? (
          <VolumeX className="w-5 h-5 text-[#0B1941]" strokeWidth={2.4} />
        ) : (
          <Volume2 className="w-5 h-5 text-[#0B1941]" strokeWidth={2.4} />
        )}
      </button>

      {/* Subtle tap-to-skip hint */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-[#FFFDF5]/85 px-3 py-1 rounded-full text-[11px] font-bold text-[#3D4B6E] pointer-events-none">
        Tap to skip
      </div>
    </div>
  );
};
