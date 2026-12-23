import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";

export function Video({ chemin }: { chemin:string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const fenetre = useRef<HTMLDialogElement>(null);
  const cadre = useRef<HTMLDivElement>(null);

  function agrandir() {
    const dlg = fenetre.current!;
    const v = ref.current!;
    if (dlg.open) return;
    cadre.current!.style.height = cadre.current!.getBoundingClientRect().height + "px";
    dlg.showModal();
    if (v.paused && v.src) void v.play().catch(()=>{});
  }

  const [erreur, signaler] = useState(false);
  const [essai, relancer] = useState(0);
  useEffect(()=>{
    const v = ref.current!;
    let visible=false, fini=false, signe=false, expiration=0;
    let refresh: ReturnType<typeof setTimeout>;
    async function synchroniser() {
      if (fini) return;
      if ((!visible && !fenetre.current?.open) || document.hidden) {
        v.pause();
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
      if ((visible || fenetre.current?.open) && !document.hidden && v.paused) {
        v.muted=true;
        try { await v.play(); } catch { /* Nouvel essai au toucher. */ }
      }
    }
    const observer = new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      void synchroniser();
    },{threshold:[0]});
    v.muted=true;
    observer.observe(v);
    document.addEventListener("visibilitychange",synchroniser);
    return ()=>{
      fini=true;
      observer.disconnect();
      clearTimeout(refresh);
      document.removeEventListener("visibilitychange",synchroniser);
      v.pause();
      v.removeAttribute("src");
      v.load();
    };
  },[chemin,essai]);
  return <>
    <div className="nz-clip" ref={cadre}>
      <button type="button" className="nz-ouvrir-clip" aria-label="Agrandir la vidéo"
        aria-haspopup="dialog" onClick={agrandir}/>
      <dialog ref={fenetre} className="nz-ecran" aria-label="Vidéo agrandie"
        onClose={()=>{ if (cadre.current) cadre.current.style.height = ""; }}
        onClick={()=>fenetre.current?.close()}>
        <video ref={ref} className="nz-video" autoPlay loop playsInline muted disablePictureInPicture
          preload="metadata" onError={()=>signaler(true)}/>
        <button type="button" className="nz-fermer-clip" aria-label="Fermer la vidéo">✕</button>
      </dialog>
    </div>
    {erreur && <button className="nz-avant" onClick={()=>{signaler(false);relancer(n=>n+1);}}>Vidéo indisponible ou format incompatible · Réessayer</button>}
  </>;
}
