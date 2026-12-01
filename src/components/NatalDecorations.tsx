import React from "react";

/**
 * Silhueta refinada e detalhada do Papai Noel no trenó puxado por 3 renas com rastro de estrelas.
 */
export const SantaSleighSilhouette: React.FC<{ className?: string }> = ({
  className = "w-80 h-20 text-amber-300",
}) => (
  <svg
    viewBox="0 0 600 120"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Rastro mágico de estrelas atrás do trenó */}
    <circle cx="14" cy="84" r="1.8" opacity="0.45" />
    <circle cx="32" cy="76" r="2.5" opacity="0.65" />
    <circle cx="48" cy="88" r="1.5" opacity="0.5" />
    <circle cx="66" cy="72" r="2.2" opacity="0.7" />

    {/* Trenó clássico ornamentado + Papai Noel com saco de presentes */}
    <path d="M84 92c14 5 58 6 84 1 11-2 20-8 24-17h-7c-4 7-11 11-20 13-22 4-60 3-76-1-4-1-6-4-5-8h-7c-2 6 1 10 7 12z" />
    <path d="M96 81h76c4-7 10-16 14-24 2-3-1-6-4-6h-12c-5 0-8 4-11 9-5 7-12 10-21 10h-22c-3-8-2-18 5-25-7-3-16-2-22 3-5 4-8 10-7 16l-10 2c-3 1-5 4-4 7l8 8z" />
    {/* Saco de presentes atrás */}
    <path d="M94 64c-6-5-7-14-1-20 6-5 15-4 20 2 3 4 4 10 2 16l-21 2z" opacity="0.92" />
    {/* Papai Noel (torso, cabeça, barba e gorro com pompom) */}
    <path d="M126 57c0-9 6-16 14-16s14 7 14 16v7h-28v-7z" />
    <circle cx="140" cy="34" r="7.5" />
    <path d="M133 34c2-8 11-12 19-9 4 2 7 6 8 10l-5-1c-2-3-5-4-9-4-5 0-9 2-13 4z" />
    <circle cx="161" cy="36" r="2.4" />

    {/* Rédeas elegantes ligando o trenó às renas */}
    <path d="M168 62c65 5 145 2 225-10 35-5 70-10 105-14v2.2c-35 4-70 9-105 14-80 12-160 15-225 10V62z" opacity="0.6" />

    {/* Rena 1 (traseira, saltando) */}
    <g transform="translate(270, 38) scale(0.88)">
      <path d="M18 32c8-3 18-3 26 1l7-11c2-3 6-4 9-3l5-9 2 1-4 8 6-5 2 2-6 5c4 2 6 6 5 11l14 11-3 3-13-8-5 13-4-1 4-12-16-3-9 13-4-2 8-13-10-2-11 10-3-3 11-10-4-4z" />
      <path d="M58 14l-3-8-4 2m4-2l4-4m-4 4l-1-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </g>

    {/* Rena 2 (meio, em pleno voo) */}
    <g transform="translate(365, 28) scale(0.92)">
      <path d="M18 32c8-3 18-3 26 1l7-11c2-3 6-4 9-3l5-9 2 1-4 8 6-5 2 2-6 5c4 2 6 6 5 11l14 11-3 3-13-8-5 13-4-1 4-12-16-3-9 13-4-2 8-13-10-2-11 10-3-3 11-10-4-4z" />
      <path d="M58 14l-3-8-4 2m4-2l4-4m-4 4l-1-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </g>

    {/* Rena 3 (líder na frente, mais alta) */}
    <g transform="translate(465, 16) scale(0.96)">
      <path d="M18 32c8-3 18-3 26 1l7-11c2-3 6-4 9-3l5-9 2 1-4 8 6-5 2 2-6 5c4 2 6 6 5 11l14 11-3 3-13-8-5 13-4-1 4-12-16-3-9 13-4-2 8-13-10-2-11 10-3-3 11-10-4-4z" />
      <path d="M58 14l-3-8-4 2m4-2l4-4m-4 4l-1-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      {/* Brilho sutil no guia */}
      <circle cx="67" cy="24" r="2.2" opacity="0.95" />
    </g>

    {/* Estrelas à frente */}
    <circle cx="566" cy="20" r="2.4" opacity="0.85" />
    <circle cx="584" cy="12" r="1.7" opacity="0.65" />
    <circle cx="550" cy="10" r="1.4" opacity="0.55" />
  </svg>
);
