import { useLayoutEffect, useRef } from "react";

type Props = {
  texte: string;
  indication: string;
  ecrire: (valeur: string) => void;
  envoyer: () => void;
};

export function Saisie({ texte, indication, ecrire, envoyer }: Props) {
  const champ = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const zone = champ.current!;
    zone.style.height = "auto";
    zone.style.height = zone.scrollHeight + "px";
  }, [texte]);

  return <textarea ref={champ} rows={1} value={texte} aria-label={indication} placeholder={indication}
    onChange={e => ecrire(e.currentTarget.value)}
    onKeyDown={e => {
      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
        e.preventDefault();
        envoyer();
      }
    }}/>;
}
