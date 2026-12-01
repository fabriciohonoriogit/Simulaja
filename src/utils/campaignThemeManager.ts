/**
 * CampaignThemeManager
 * Gerenciador central de skins sazonais para o Consórcio Magalu:
 * - Novembro (até 30/11 23:59:59): Black das Blacks Magalu (Onyx + Azul Elétrico + Ouro)
 * - Dezembro (01/12 a 25/12 23:59:59): Natal de Conquistas Magalu (Dourado Nobre + Carmesim + Azul Profundo)
 * - Dezembro pós-Natal (26/12 a 31/12 23:59:59): Virada 2027 Consórcio Magalu
 * - Padrão / Outros meses: Consórcio Magalu Futurista (Azul Royal + Ciano Neon + Ouro)
 */

export type CampaignThemeId = "black_friday" | "natal" | "virada" | "magalu_future";

export interface CampaignThemeConfig {
  id: CampaignThemeId;
  name: string;
  badgeText: string;
  subBadgeText: string;
  headlineHighlight: string;
  primaryColor: string; // Hex primário
  accentColor: string;  // Hex de destaque
  secondaryColor: string;
  glowClass: string;
  borderClass: string;
  cardBgClass: string;
  badgeBgClass: string;
  countdownLabel?: string;
  expiryDate?: Date;
}

export interface CampaignRemainingTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
}

export const getCampaignRemainingTime = (theme?: CampaignThemeConfig): CampaignRemainingTime => {
  const active = theme || getActiveCampaignTheme();
  if (!active.expiryDate) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }
  const diff = active.expiryDate.getTime() - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    isExpired: false,
  };
};

export const getActiveCampaignTheme = (): CampaignThemeConfig => {
  const now = new Date();
  const month = now.getMonth(); // 10 = Novembro, 11 = Dezembro (0-indexed)
  const day = now.getDate();
  const year = now.getFullYear();

  // Verificação de override manual para testes ou demonstração
  if (typeof window !== "undefined") {
    const override = localStorage.getItem("force_campaign_theme") as CampaignThemeId | null;
    if (override && THEMES[override]) {
      return THEMES[override];
    }
    if (localStorage.getItem("force_black_friday") === "true") {
      return THEMES.black_friday;
    }
  }

  // Novembro -> Black das Blacks
  if (month === 10) {
    return {
      ...THEMES.black_friday,
      expiryDate: new Date(year, 10, 30, 23, 59, 59),
    };
  }

  // Dezembro até 25/12 -> Natal de Conquistas
  if (month === 11 && day <= 25) {
    return {
      ...THEMES.natal,
      expiryDate: new Date(year, 11, 25, 23, 59, 59),
    };
  }

  // Dezembro 26/12 a 31/12 -> Virada 2027
  if (month === 11 && day >= 26) {
    return {
      ...THEMES.virada,
      expiryDate: new Date(year, 11, 31, 23, 59, 59),
    };
  }

  // Padrão / Outros meses -> Magalu Futurista
  return THEMES.magalu_future;
};

const THEMES: Record<CampaignThemeId, CampaignThemeConfig> = {
  black_friday: {
    id: "black_friday",
    name: "Black das Blacks Consórcio Magalu",
    badgeText: "Black das Blacks Consórcio Magalu",
    subBadgeText: "Condições Exclusivas de Novembro • Meia Parcela Garantida",
    headlineHighlight: "Black das Blacks",
    primaryColor: "#0086FF",
    accentColor: "#FFB800",
    secondaryColor: "#00F2FE",
    glowClass: "shadow-[0_0_35px_rgba(0,134,255,0.35)]",
    borderClass: "border-cyan-400/50 hover:border-amber-400/70",
    cardBgClass: "bg-[#070D19]/95 backdrop-blur-2xl border border-cyan-500/30",
    badgeBgClass: "bg-gradient-to-r from-blue-600 via-cyan-500 to-amber-500 text-slate-950",
    countdownLabel: "Encerramento da Black",
    expiryDate: new Date(new Date().getFullYear(), 10, 30, 23, 59, 59),
  },

  natal: {
    id: "natal",
    name: "Natal de Conquistas Consórcio Magalu",
    badgeText: "Natal de Conquistas • Especial até 25/12",
    subBadgeText: "Transforme seu 13º Salário em Patrimônio • Meia Parcela 50/50",
    headlineHighlight: "Natal de Conquistas",
    primaryColor: "#FFD700",
    accentColor: "#DC2626",
    secondaryColor: "#0050DC",
    glowClass: "shadow-[0_0_35px_rgba(255,215,0,0.35)]",
    borderClass: "border-amber-400/50 hover:border-red-400/70",
    cardBgClass: "bg-[#060B1E]/95 backdrop-blur-2xl border border-amber-500/30",
    badgeBgClass: "bg-gradient-to-r from-amber-400 via-yellow-500 to-red-600 text-slate-950",
    countdownLabel: "Campanha de Natal encerra em:",
    expiryDate: new Date(new Date().getFullYear(), 11, 25, 23, 59, 59),
  },

  virada: {
    id: "virada",
    name: "Virada 2027 Consórcio Magalu",
    badgeText: "Virada 2027 • Ano Novo, Patrimônio Novo",
    subBadgeText: "Comece 2027 com sua Carta Planejada • Zero Juros Bancários",
    headlineHighlight: "Virada 2027",
    primaryColor: "#F5D061",
    accentColor: "#0086FF",
    secondaryColor: "#00F2FE",
    glowClass: "shadow-[0_0_35px_rgba(245,208,97,0.35)]",
    borderClass: "border-amber-300/50 hover:border-cyan-400/70",
    cardBgClass: "bg-[#060D1F]/95 backdrop-blur-2xl border border-amber-400/30",
    badgeBgClass: "bg-gradient-to-r from-amber-300 via-yellow-400 to-cyan-400 text-slate-950",
    countdownLabel: "Especial Virada 2027:",
    expiryDate: new Date(new Date().getFullYear(), 11, 31, 23, 59, 59),
  },

  magalu_future: {
    id: "magalu_future",
    name: "Consórcio Magalu Futurista",
    badgeText: "Consórcio Magalu",
    subBadgeText: "Planejamento Patrimonial Inteligente • Metodologia 50/50",
    headlineHighlight: "Sem Juros Bancários",
    primaryColor: "#0086FF",
    accentColor: "#00F2FE",
    secondaryColor: "#FFB800",
    glowClass: "shadow-[0_0_35px_rgba(0,134,255,0.3)]",
    borderClass: "border-blue-500/40 hover:border-cyan-400/70",
    cardBgClass: "bg-[#060D1F]/95 backdrop-blur-2xl border border-blue-500/30",
    badgeBgClass: "bg-gradient-to-r from-blue-600 to-cyan-500 text-white",
  },
};
