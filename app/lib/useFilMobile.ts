import { useLayoutEffect, useRef } from "react";

// Le contenu et la fenêtre peuvent changer de taille indépendamment.
export function useFilMobile(messages: readonly unknown[], conversation?: string) {
  const listeRef = useRef<HTMLDivElement>(null);
  const contenu = useRef<HTMLDivElement>(null);
  const suivreLeBas = useRef(true);
  const dernier = useRef(0);

  function position() {
    const l=listeRef.current;
    if (!l?.clientHeight) return;
    const reste=l.scrollHeight-l.clientHeight-l.scrollTop;
    // Un média qui grandit augmente le reste sans faire remonter le lecteur.
    if (reste<=12) suivreLeBas.current=true;
    else if (l.scrollTop < dernier.current-1) suivreLeBas.current=false;
    dernier.current=l.scrollTop;
  }

  function aligner() {
    const l=listeRef.current;
    if (!l?.clientHeight || !suivreLeBas.current) return;
    l.scrollTop=l.scrollHeight;
    dernier.current=l.scrollTop;
  }

  useLayoutEffect(()=>{
    const l=listeRef.current;
    if (!l) return;
    let frame=0;
    function ouvrir() {
      suivreLeBas.current=true;
      aligner();
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(aligner);
    }
    ouvrir();
    const observer=new ResizeObserver(aligner);
    observer.observe(l);
    if(contenu.current) observer.observe(contenu.current);
    window.addEventListener("nezro:derniers",ouvrir);
    return ()=>{
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("nezro:derniers",ouvrir);
    };
  },[conversation]);
  useLayoutEffect(()=>{aligner();},[messages]);
  return { listeRef, suivreLeBas, contenu, position };
}
