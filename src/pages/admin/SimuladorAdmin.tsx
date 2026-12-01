import React from "react";
import ConsortiumSimulator from "@/components/ConsortiumSimulator";
import { BlueParticlesBackground } from "@/components/BlueParticlesBackground";
import { SantaSleighSilhouette } from "@/components/NatalDecorations";
import { getActiveCampaignTheme } from "@/utils/campaignThemeManager";

export default function SimuladorAdmin() {
  const theme = getActiveCampaignTheme();
  const isFestive = theme.id === "natal" || theme.id === "virada";

  return (
    <div
      className={`flex-1 overflow-y-auto custom-scrollbar w-full h-full relative text-slate-100 ${
        isFestive
          ? "bg-[#0B2E26]"
          : "bg-gradient-to-br from-[#021024] via-[#051f3e] to-[#042817]"
      }`}
    >
      {isFestive && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-15"
            style={{ backgroundImage: "url('/images/natal-bg-luxury.webp')" }}
          />
          <div className="hidden sm:block fixed top-6 right-8 pointer-events-none opacity-25 z-0">
            <SantaSleighSilhouette className="w-60 h-16 text-rose-200" />
          </div>
        </>
      )}

      {/* Partículas / Flocos de neve */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <BlueParticlesBackground variant={isFestive ? "dark" : "default"} />
      </div>

      <div className="relative z-10 w-full min-h-full">
        <ConsortiumSimulator isInternal={true} />
      </div>
    </div>
  );
}
