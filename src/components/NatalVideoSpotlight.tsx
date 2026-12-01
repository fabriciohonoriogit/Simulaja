import React, { useEffect, useRef, useState } from "react";
import { Play, Volume2, VolumeX, Sparkles } from "lucide-react";

interface NatalVideoSpotlightProps {
  src?: string;
  poster?: string;
  className?: string;
}

/**
 * Player vertical leve (9:16) para o vídeo de Natal.
 * - Exibe poster .webp (~30KB) instantaneamente sem baixar o MP4 no carregamento inicial.
 * - Só carrega o stream MP4 (609KB) quando entra na viewport (IntersectionObserver) ou ao clicar em Play.
 */
export const NatalVideoSpotlight: React.FC<NatalVideoSpotlightProps> = ({
  src = "/videos/natal-magalu.mp4",
  poster = "/videos/natal-magalu-poster.webp",
  className = "",
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldLoad || !videoRef.current) return;
    const vid = videoRef.current;
    vid.muted = true;
    vid
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, [shouldLoad]);

  const handleUserPlay = () => {
    setShouldLoad(true);
    setIsMuted(false);
    setTimeout(() => {
      const vid = videoRef.current;
      if (!vid) return;
      vid.muted = false;
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    }, 50);
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !isMuted;
    vid.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!isPlaying) {
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const togglePlayPause = () => {
    const vid = videoRef.current;
    if (!vid) {
      handleUserPlay();
      return;
    }
    if (vid.paused) {
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={togglePlayPause}
      className={`relative group cursor-pointer rounded-2xl overflow-hidden border-2 border-amber-400/60 bg-[#050A1B] shadow-[0_0_30px_rgba(255,215,0,0.22)] aspect-[9/16] select-none ${className}`}
    >
      {/* Poster instantâneo enquanto o vídeo não inicia */}
      {!shouldLoad ? (
        <img
          src={poster}
          alt="Campanha Natal de Conquistas Consórcio Magalu"
          loading="eager"
          className="w-full h-full object-cover"
        />
      ) : (
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          loop
          muted={isMuted}
          playsInline
          preload="metadata"
          className="w-full h-full object-cover"
        />
      )}

      {/* Vinheta suave para contraste dos badges */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/45 pointer-events-none" />

      {/* Selo superior Natal */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 z-10 pointer-events-none">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-red-600 text-slate-950 text-[9px] font-black uppercase tracking-wider shadow-md">
          <Sparkles className="w-2.5 h-2.5" />
          Especial Natal
        </span>
      </div>

      {/* Botão Play central se pausado */}
      {!isPlaying && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleUserPlay();
          }}
          aria-label="Assistir vídeo de Natal"
          className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-amber-400/95 hover:bg-amber-300 text-slate-950 flex items-center justify-center shadow-[0_0_25px_rgba(255,215,0,0.65)] transition-transform group-hover:scale-110 z-20"
        >
          <Play className="w-5 h-5 fill-slate-950 ml-0.5" />
        </button>
      )}

      {/* Rodapé com controle de som */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 z-20">
        <span className="text-[10px] font-bold text-amber-100 leading-tight drop-shadow">
          Conquiste em 2027
        </span>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? "Ativar som" : "Silenciar"}
          className="p-1.5 rounded-full bg-black/65 hover:bg-black/85 border border-amber-400/40 text-amber-300 transition-colors"
          title={isMuted ? "Ativar som" : "Silenciar"}
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};

export default NatalVideoSpotlight;
