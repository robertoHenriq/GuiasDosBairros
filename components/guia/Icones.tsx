/** Ícones desenhados à mão (traço), sem biblioteca. */
const Icone = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const IconeRota = () => <Icone><path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></Icone>;
export const IconeSite = () => <Icone><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></Icone>;
export const IconeInstagram = () => <Icone><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></Icone>;
export const IconeImagem = () => <Icone><rect x="3" y="4" width="18" height="16" rx="2" /><path d="m4 18 5-5 4 4 3-3 4 4" /></Icone>;
