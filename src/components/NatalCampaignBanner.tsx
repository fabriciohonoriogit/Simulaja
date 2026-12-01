import React, { useEffect, useState } from "react";
import { Clock, Gift, Sparkles } from "lucide-react";
import {
  getActiveCampaignTheme,
  getCampaignRemainingTime,
  CampaignRemainingTime,
} from "@/utils/campaignThemeManager";

interface NatalCampaignBannerProps {
  compact?: boolean;
  className?: string;
}

export const NatalCampaignBanner: React.FC<NatalCampaignBannerProps> = ({
  compact = false,
  className = "",
}) => {
  const theme = getActiveCampaignTheme();
  const [remaining, setRemaining] = useState<CampaignRemainingTime>(() =>
    getCampaignRemainingTime(theme)
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setRemaining(getCampaignRemainingTime(theme));
    }, 1000);
    return () => clearInterval(timer);
  }, [theme]);

  if ((theme.id !== "natal" && theme.id !== "virada") || remaining.isExpired) {
    return null;
  }

  const isNatal = theme.id === "natal";

  if (compact) {
    return (
      <div
        className={`w-full bg-gradient-to-r from-[#060B1E] via-[#0B1739] to-[#230912] border-b border-amber-400/30 text-white py-2 px-3 flex flex-wrap items-center justify-between gap-2 shadow-[0_4px_24px_rgba(255,215,0,0.12)] ${className}`}
      >
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
          </span>
          <Gift className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-[10px] sm:text-xs font-black tracking-widest uppercase text-amber-200">
            {isNatal ? "Natal de Conquistas Magalu" : "Virada 2027 Magalu"}
          </span>
          <span className="hidden md:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-600/25 text-amber-200 border border-amber-400/30">
            {isNatal
              ? "Use seu 13º na Parcela 50/50 • Assembleia 23/12"
              : "Comece 2027 Sem Juros Bancários"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-mono font-bold text-amber-300">
          <Clock className="w-3.5 h-3.5 text-red-400 animate-pulse" />
          <span className="text-slate-300 font-sans text-[10px] uppercase tracking-wider hidden sm:inline">
            {isNatal ? "Até 25/12:" : "Encerra em:"}
          </span>
          <span className="bg-amber-500/15 px-2 py-0.5 rounded border border-amber-400/40 text-amber-200">
            {remaining.days}d {String(remaining.hours).padStart(2, "0")}h{" "}
            {String(remaining.minutes).padStart(2, "0")}m{" "}
            {String(remaining.seconds).padStart(2, "0")}s
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full rounded-2xl relative overflow-hidden border border-amber-400/40 bg-gradient-to-br from-[#060B1E] via-[#0B1739] to-[#230912] text-white p-4 sm:p-5 shadow-[0_0_30px_rgba(255,215,0,0.15)] ${className}`}
    >
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-amber-400 via-red-500 to-amber-400" />
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-amber-300">
              {theme.name}
            </div>
            <div className="text-xs text-slate-200 mt-0.5">{theme.subBadgeText}</div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-200 bg-black/30 px-3 py-1.5 rounded-xl border border-amber-400/30">
          <Clock className="w-4 h-4 text-red-400" />
          <span>
            {remaining.days}d {String(remaining.hours).padStart(2, "0")}h{" "}
            {String(remaining.minutes).padStart(2, "0")}m{" "}
            {String(remaining.seconds).padStart(2, "0")}s
          </span>
        </div>
      </div>
    </div>
  );
};

export default NatalCampaignBanner;
