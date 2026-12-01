import React from "react";

/**
 * Gorro de Natal minimalista e elegante para finanças/patrimônio.
 */
export const SantaHatIcon: React.FC<{ className?: string }> = ({ className = "w-8 h-8" }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Corpo do gorro */}
    <path
      d="M12 44C14 26 26 12 44 10C48 9.5 52 12 53 16C45 18 41 26 42 36L12 44Z"
      fill="#B91C1C"
    />
    {/* Sombra sutil */}
    <path
      d="M28 19C34 14 40 12 46 11C42 18 39 26 39 36L28 38C28 30 27 24 28 19Z"
      fill="#991B1B"
      opacity="0.55"
    />
    {/* Barra branca felpuda */}
    <rect x="8" y="40" width="38" height="10" rx="5" transform="rotate(-6 8 40)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
    {/* Pompom dourado suave / branco */}
    <circle cx="53" cy="17" r="6" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.5" />
  </svg>
);

/**
 * Silhueta minimalista e sofisticada do Papai Noel no trenó com renas.
 */
export const SantaSleighSilhouette: React.FC<{ className?: string }> = ({
  className = "w-64 h-16 text-[#0B1E4D]",
}) => (
  <svg
    viewBox="0 0 420 90"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Trenó + Papai Noel */}
    <path d="M22 68c12 4 38 4 54-2 6-2 10-7 11-12h-8c-1 3-4 6-8 7-12 4-32 4-44 0-3-1-5-4-4-7h-7c-1 6 1 12 6 14z" />
    <path d="M28 53h48l6-14c1-3-1-6-4-6H62l-3-7c-2-5-8-8-14-6-4 1-7 5-7 10v6H26c-4 0-7 3-6 7l8 10z" />
    {/* Gorro na silhueta */}
    <path d="M44 20c3-6 10-8 16-5l-4 6H44z" />
    {/* Rédeas */}
    <path d="M82 44c45 4 95 2 145-4v2c-50 6-100 8-145 4v-2z" opacity="0.55" />
    {/* Rena 1 */}
    <path d="M225 46c4-6 11-9 18-8l6-9 3 1-3 8 6-6 2 2-6 6c4 2 7 6 7 11l10 8-3 3-9-6-6 10h-4l4-11-12-2-7 10h-4l6-12-5-2 3-3z" />
    {/* Rena 2 */}
    <path d="M295 36c4-6 11-9 18-8l6-9 3 1-3 8 6-6 2 2-6 6c4 2 7 6 7 11l10 8-3 3-9-6-6 10h-4l4-11-12-2-7 10h-4l6-12-5-2 3-3z" />
    {/* Estrelinhas guia */}
    <circle cx="378" cy="22" r="2.2" opacity="0.7" />
    <circle cx="395" cy="14" r="1.6" opacity="0.55" />
    <circle cx="362" cy="12" r="1.4" opacity="0.45" />
  </svg>
);
