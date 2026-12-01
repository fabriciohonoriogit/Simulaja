import React, { useEffect, useState } from "react";
import { Clock, Gift, CalendarCheck } from "lucide-react";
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
        className={`w-full bg-[#071D18] border-b-2 border-[#991B1B] text-white py-2 px-3 flex flex-wrap items-center justify-between gap-2 shadow-md ${className}`}
      >
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-400" />
          </span>
          <Gift className="w-3.5 h-3.5 text-rose-300 shrink-0" />
          <span className="text-[10px] sm:text-xs font-black tracking-widest uppercase text-white">
            {isNatal ? "Natal de Conquistas Magalu" : "Virada 2027 Magalu"}
          </span>
          <span className="hidden md:inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#7F1D1D]/70 text-rose-100 border border-rose-400/40">
            {isNatal
              ? "Use seu 13º na Parcela 50/50 • Assembleia 23/12"
              : "Comece 2027 Sem Juros Bancários"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-mono font-bold text-white">
          <Clock className="w-3.5 h-3.5 text-rose-300" />
          <span className="text-slate-200 font-sans text-[10px] uppercase tracking-wider hidden sm:inline">
            {isNatal ? "Até 25/12:" : "Encerra em:"}
          </span>
          <span className="bg-[#991B1B] px-2.5 py-0.5 rounded text-white font-black border border-rose-400/40">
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
      className={`w-full rounded-2xl relative overflow-hidden border border-rose-400/40 bg-[#071D18] text-white p-4 sm:p-5 shadow-lg ${className}`}
    >
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="w-10 h-10 rounded-xl bg-[#991B1B] text-white flex items-center justify-center shrink-0 border border-rose-400/40 shadow-sm">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-rose-200 flex items-center gap-1.5">
              <span>{theme.name}</span>
            </div>
            <div className="text-xs text-white font-medium mt-0.5">{theme.subBadgeText}</div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono font-black text-white bg-[#991B1B] px-3 py-1.5 rounded-xl border border-rose-400/40 shadow-sm">
          <CalendarCheck className="w-4 h-4 text-rose-200 shrink-0" />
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
