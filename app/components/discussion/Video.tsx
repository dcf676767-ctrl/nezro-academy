import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";

export function Video({ chemin }: { chemin:string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [erreur, signaler] = useState(false);
  const [essai, relancer] = useState(0);
  useEffect(()=>{
    const v = ref.current!;
    let visible=false, fini=false, signe=false, manuel=false, pauseAuto=false, expiration=0;
    let refresh: ReturnType<typeof setTimeout>;
    const pause = () => { if (!pauseAuto && visible && !document.hidden) manuel=true; };
    const lecture = () => { manuel=false; pauseAuto=false; };
    async function synchroniser() {
      if (fini) return;
      if (!visible || document.hidden) {
        if (!v.paused) { pauseAuto=true; v.pause(); }
        v.muted=true;
        return;
      }
      if (Date.now() >= expiration) {
        if (signe) return;
        signe=true;
        const {data,error}=await supabase.storage.from("nezro-videos").createSignedUrl(chemin,3600);
        if (fini) return;
        signe=false;
        if (error || !data) { signaler(true); return; }
        expiration=Date.now()+3300000;
        refresh=setTimeout(synchroniser,3300100);
        v.src=data.signedUrl;
      }
      if (visible && !document.hidden && !manuel && v.paused) {
        v.muted=true;
        try { await v.play(); } catch { /* Les commandes natives restent accessibles. */ }
      }
    }
    const observer = new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting && entry.intersectionRatio>=0.25;
      void synchroniser();
    },{threshold:[0,0.25]});
    v.muted=true;
    v.addEventListener("pause",pause);
    v.addEventListener("play",lecture);
    observer.observe(v);
    document.addEventListener("visibilitychange",synchroniser);
    return ()=>{
      fini=true;
      observer.disconnect();
      clearTimeout(refresh);
      document.removeEventListener("visibilitychange",synchroniser);
      v.removeEventListener("pause",pause);
      v.removeEventListener("play",lecture);
      v.pause();
      v.removeAttribute("src");
      v.load();
    };
  },[chemin,essai]);
  return <>
    <video ref={ref} className="nz-video" aria-label="Vidéo du message" controls loop playsInline muted
      preload="metadata" onError={()=>signaler(true)}/>
    {erreur && <button className="nz-avant" onClick={()=>{signaler(false);relancer(n=>n+1);}}>Vidéo indisponible ou format incompatible · Réessayer</button>}
  </>;
}
