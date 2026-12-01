// Utilitário de Rastreamento de Tráfego Pago (Meta Pixel + Google Tag) & Links B2B Personalizados

export interface AdTrackingConfig {
  metaPixelId: string;
  googleTagId: string;
  googleAdsLabel: string;
}

const STORAGE_KEY = "simulaja_ad_tracking_config";

declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
    _fbq?: any;
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
  }
}

export function getAdTrackingConfig(): AdTrackingConfig {
  let stored: Partial<AdTrackingConfig> = {};
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) stored = JSON.parse(raw);
    } catch {
      // ignore
    }
  }
  return {
    metaPixelId: stored.metaPixelId || import.meta.env.VITE_META_PIXEL_ID || "",
    googleTagId: stored.googleTagId || import.meta.env.VITE_GA_ID || "",
    googleAdsLabel: stored.googleAdsLabel || "",
  };
}

export function saveAdTrackingConfig(cfg: AdTrackingConfig): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  initAdTracking();
}

export function initAdTracking(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const { metaPixelId, googleTagId } = getAdTrackingConfig();

  // 1. Meta Pixel
  if (metaPixelId && !window.fbq) {
    (function (f: any, b: any, e: any, v: any, n?: any, t?: any, s?: any) {
      if (f.fbq) return;
      n = f.fbq = function (...args: any[]) {
        n.callMethod ? n.callMethod.apply(n, args) : n.queue.push(args);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s?.parentNode?.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

    window.fbq?.("init", metaPixelId);
    window.fbq?.("track", "PageView");
  }

  // 2. Google Tag (GA4 / Google Ads)
  if (googleTagId && !document.getElementById("simulaja-gtag-script")) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function (...args: any[]) {
      window.dataLayer!.push(args);
    };
    window.gtag("js", new Date());
    window.gtag("config", googleTagId);

    const script = document.createElement("script");
    script.id = "simulaja-gtag-script";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(googleTagId)}`;
    document.head.appendChild(script);
  }
}

export function trackSimulationLead(params: {
  value: number;
  category: string;
  campaign?: string;
  source?: string;
}) {
  initAdTracking();
  const { googleTagId, googleAdsLabel } = getAdTrackingConfig();
  try {
    window.fbq?.("track", "Lead", {
      value: params.value,
      currency: "BRL",
      content_name: params.category,
      content_category: params.campaign || params.source || "simulacao",
    });

    if (window.gtag) {
      window.gtag("event", "generate_lead", {
        value: params.value,
        currency: "BRL",
        item_category: params.category,
        campaign: params.campaign || "",
        source: params.source || "",
      });
      if (googleTagId && googleAdsLabel) {
        window.gtag("event", "conversion", {
          send_to: `${googleTagId}/${googleAdsLabel}`,
          value: params.value,
          currency: "BRL",
        });
      }
    }
  } catch {
    // non-blocking
  }
}

export function trackPurchaseConversion(params: {
  value: number;
  category?: string;
  campaign?: string;
  leadId?: string;
}) {
  initAdTracking();
  try {
    window.fbq?.("track", "Purchase", {
      value: params.value,
      currency: "BRL",
      content_name: params.category || "consorcio",
      content_category: params.campaign || "crm_funil",
    });

    window.gtag?.("event", "purchase", {
      transaction_id: params.leadId || String(Date.now()),
      value: params.value,
      currency: "BRL",
    });
  } catch {
    // non-blocking
  }
}

export function buildPersonalizedSimulatorUrl(params: {
  empresa?: string;
  categoria?: "imovel" | "veiculo" | "pesados" | "servicos";
  credito?: number;
  origem?: string;
  campanha?: string;
}): string {
  const base =
    typeof window !== "undefined" && window.location.origin.includes("oespecialistaconsorcio")
      ? window.location.origin
      : "https://www.oespecialistaconsorcio.com.br";
  const url = new URL(base);
  if (params.categoria) url.searchParams.set("segmento", params.categoria);
  if (params.credito) url.searchParams.set("credito", String(params.credito));
  if (params.origem) url.searchParams.set("utm_source", params.origem);
  url.searchParams.set("utm_medium", "prospeccao_b2b");
  url.searchParams.set("utm_campaign", params.campanha || "radar_b2b");
  if (params.empresa) url.searchParams.set("empresa", params.empresa);
  return url.toString();
}
