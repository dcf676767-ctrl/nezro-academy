import { useLayoutEffect, useRef } from "react";

export const surMobile = () => !window.matchMedia("(min-width: 48rem)").matches;

// Garder la position de lecture si un message arrive ou si une image se charge.
export function useFilMobile(messages: readonly unknown[], conversation?: string) {
  const listeRef = useRef<HTMLDivElement>(null);
  const suivreLeBas = useRef(true);

  useLayoutEffect(() => {
    suivreLeBas.current = true;
  }, [conversation]);

  useLayoutEffect(() => {
    const liste = listeRef.current;
    if (!liste || !surMobile()) return;
    const suivre = () => {
      if (suivreLeBas.current && liste.clientHeight && surMobile()) {
        liste.scrollTop = liste.scrollHeight;
      }
    };
    const lirePosition = () => {
      if (liste.clientHeight) {
        suivreLeBas.current = liste.scrollHeight - liste.clientHeight - liste.scrollTop <= 6;
      }
    };
    suivre();
    liste.addEventListener("scroll", lirePosition, { passive: true });
    liste.addEventListener("load", suivre, true);
    const taille = new ResizeObserver(suivre);
    taille.observe(liste);
    return () => {
      liste.removeEventListener("scroll", lirePosition);
      liste.removeEventListener("load", suivre, true);
      taille.disconnect();
    };
  }, [messages, conversation]);

  return { listeRef, suivreLeBas };
}
