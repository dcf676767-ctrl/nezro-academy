const dessins = {
  salon: <path d="M5 8h16M3 16h16M10 3 6 21M18 3l-4 18" />,
  envoi: <path d="m3 4 18 8-18 8 3-8-3-8Zm3 8h9" />,
  joint: <><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.5"/><path d="M21 15l-5-4-9 10"/></>,
  sticker: <><path d="M14 21H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v6l-7 7Z"/><path d="M14 21v-3a4 4 0 0 1 4-4h3M8 9v.4M15 9v.4M8 13q2 2 4 1"/></>,
  sourire: <><circle cx="12" cy="12" r="9"/><path d="M8.5 14q3.5 4 7 0M9 9v.5M15 9v.5"/></>,
  reagir: <path d="M12.5 3.2a9 9 0 1 0 8.3 8.3M8 14q3.5 4.5 7 0M8.5 9.5V10M14 9.5V10M19 2v6m-3-3h6"/>,
  fermer: <path d="m6 6 12 12M6 18 18 6"/>,
  retour: <path d="m10 5-7 7 7 7M3 12h17"/>,
  bas: <path d="m5 10 7 7 7-7"/>,
  recherche: <><circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/></>,
  prive: <><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></>,
  poubelle: <path d="M3 6h18M9 6V3h6v3m-10 0 1 13q0 2 2 2h8q2 0 2-2l1-13M10 10v7m4-7v7"/>,
  groupe: <><circle cx="9" cy="8" r="4"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M16 4q6 4 0 8m2 3q4 1 4 5"/></>,
};
export function Icone({ type, taille = 20 }: { type: keyof typeof dessins; taille?: number }) {
  return <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">{dessins[type]}</svg>;
}
