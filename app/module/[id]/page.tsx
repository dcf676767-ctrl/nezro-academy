"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

// Ratio des videos (videoId -> largeur / hauteur). Par defaut 1.54 (enregistrement ecran)
const ratios: {[id:string]:string} = {
};

type ModuleData = {titre:string;chapitres:{id:number;titre:string;duree:string;videoId:string;description:string;lien?:string;lienlabel?:string;liens?:{label:string;url:string}[]}[]};

let etatVideo = 0;
function ecouterVideo(e: any) {
  etatVideo = 0;
  try { e.currentTarget.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "https://www.youtube.com"); } catch {}
}

export default function Module() {
  const params = useParams();
  const router = useRouter();
  const moduleId = Number(params.id);
  useEffect(() => {
    const msg = (e: MessageEvent) => {
      if (typeof e.origin !== "string" || e.origin !== "https://www.youtube.com") return;
      try {
        const d = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        if (d && d.event === "onStateChange" && typeof d.info === "number") etatVideo = d.info;
        else if (d && d.event === "infoDelivery" && d.info && typeof d.info.playerState === "number") etatVideo = d.info.playerState;
      } catch {}
    };
    window.addEventListener("message", msg);
    return () => window.removeEventListener("message", msg);
  }, []);
  useEffect(() => {
    const gesteRetour = () => {
      try { sessionStorage.setItem("programme_cible", "module-"+moduleId); sessionStorage.setItem("programme_retour", "1"); } catch {}
      const m = document.querySelector("main");
      if (m) m.classList.add("page-exit-swipe");
      const cibleUrl = "/programme#module-"+moduleId;
      const tactile = window.matchMedia("(pointer: coarse)").matches;
      if (tactile) router.push(cibleUrl, { scroll: false });
      else window.setTimeout(() => router.push(cibleUrl, { scroll: false }), 170);
    };
    let sx = 0, sy = 0, actif = false;
    const debut = (e: TouchEvent) => {
      const t = e.touches[0];
      const cible = e.target as HTMLElement | null;
      const champ = cible ? cible.closest("textarea, input") : null;
      actif = !(champ && document.activeElement === champ);
      sx = t.clientX; sy = t.clientY;
    };
    const bouge = (e: TouchEvent) => {
      if (!actif) return;
      const t = e.touches[0];
      const dx = t.clientX - sx, dy = Math.abs(t.clientY - sy);
      if (dx > 45 && dy < dx * 0.5) { actif = false; gesteRetour(); }
    };
    const fin = (e: TouchEvent) => {
      if (!actif) return;
      actif = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx, dy = Math.abs(t.clientY - sy);
      if (dx > 80 && dy < dx * 0.5) gesteRetour();
    };
    const touche = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.fullscreenElement) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT")) return;
      gesteRetour();
    };
    let cumul = 0, minuterie: any = null, bloque = false;
    const molette = (e: WheelEvent) => {
      if (bloque || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      cumul += e.deltaX;
      clearTimeout(minuterie);
      minuterie = setTimeout(() => { cumul = 0; }, 150);
      if (cumul < -300) { bloque = true; cumul = 0; gesteRetour(); }
    };
    router.prefetch("/programme");
    const ancien = document.body.style.overscrollBehaviorX;
    document.body.style.overscrollBehaviorX = "none";
    window.addEventListener("touchstart", debut, { passive: true });
    window.addEventListener("touchmove", bouge, { passive: true });
    window.addEventListener("touchend", fin, { passive: true });
    window.addEventListener("keydown", touche);
    window.addEventListener("wheel", molette, { passive: true });
    return () => {
      document.body.style.overscrollBehaviorX = ancien;
      window.removeEventListener("touchstart", debut);
      window.removeEventListener("touchmove", bouge);
      window.removeEventListener("touchend", fin);
      window.removeEventListener("keydown", touche);
      window.removeEventListener("wheel", molette);
      clearTimeout(minuterie);
    };
  }, [moduleId, router]);
  const [cours,setCours]=useState<{id:number;data:ModuleData}|null>(null);
  const moduleData=cours?.id===moduleId ? cours.data : undefined;
  const [erreur,setErreur]=useState(false);
  const [completed, setCompleted] = useState<number[]>([]);
  const [userId, setUserId] = useState("");
  const [authChecked, setAuthChecked] = useState(false);
  const [chapitreActif, setChapitreActif] = useState(0);

  useEffect(() => {
    const controller=new AbortController();
    const {signal}=controller;
    setAuthChecked(false);
    setErreur(false);
    setCompleted([]);
    setChapRestaure(null);
    setChapitreActif(0);
    async function ouvrir(){
      const {data:{session}}=await supabase.auth.getSession();
      if(signal.aborted)return;
      if(!session)return window.location.replace("/auth");
      const res=await fetch("/api/module?id="+moduleId,{
        headers:{Authorization:"Bearer "+session.access_token},cache:"no-store",signal
      });
      if(signal.aborted)return;
      if(res.status===401)return window.location.replace("/auth");
      if(res.status===403)return window.location.replace("/bloque");
      if(res.status===404)return window.location.replace("/programme");
      if(!res.ok)throw Error();
      const data:ModuleData=await res.json();
      if(signal.aborted)return;
      setCours({id:moduleId,data});
      setUserId(session.user.id);
      setAuthChecked(true);
      const prog=await supabase.from("progression").select("chapitre_id").eq("user_id",session.user.id).eq("module_id",moduleId).eq("completed",true);
      if(!signal.aborted && prog.data)setCompleted(prog.data.map(p=>p.chapitre_id));
    }
    void ouvrir().catch(()=>{if(!signal.aborted)setErreur(true)});
    return ()=>controller.abort();
  },[moduleId]);

  const [animKey, setAnimKey] = useState(0);
  const chapitre = moduleData?.chapitres[chapitreActif];

  const [chapRestaure, setChapRestaure] = useState<number | null>(null);
  useEffect(() => {
    try {
      if (!userId || !moduleData) return; const saved = localStorage.getItem("chapitre_actif_" + userId + "_" + moduleId);
      const n = Number(saved);
      const max = moduleData?.chapitres.length ?? 0;
      if (saved !== null && Number.isInteger(n) && n >= 0 && n < max) setChapitreActif(n);
    } catch {}
    setChapRestaure(moduleId);
  }, [moduleId, userId, moduleData]);
  useEffect(() => {
    if (!moduleData || chapRestaure !== moduleId) return;
    try { if (!userId) return; localStorage.setItem("chapitre_actif_" + userId + "_" + moduleId, String(chapitreActif)); } catch {}
  }, [chapitreActif, chapRestaure, moduleId, userId]);
  useEffect(() => {
    if (!moduleData || chapRestaure !== moduleId) return;
    window.scrollTo({ top: 0, behavior: window.innerWidth < 768 ? "auto" : "smooth" });
  }, [chapitreActif]);



  const toggleCompleted = async (chapId: number) => {
    if (completed.includes(chapId)) {
      await supabase.from("progression").delete().eq("user_id",userId).eq("module_id",moduleId).eq("chapitre_id",chapId);
      setCompleted(prev => prev.filter(id => id !== chapId));
    } else {
      await supabase.from("progression").upsert({user_id:userId,module_id:moduleId,chapitre_id:chapId,completed:true});
      setCompleted(prev => [...prev, chapId]);
    }
  };

  const suivant = async () => {
    if (!moduleData) return;
    const chap = moduleData.chapitres[chapitreActif];
    if (!completed.includes(chap.id)) {
      await supabase.from("progression").upsert({user_id:userId,module_id:moduleId,chapitre_id:chap.id,completed:true});
      setCompleted(prev => [...prev, chap.id]);
    }
    if (chapitreActif < moduleData.chapitres.length - 1) { setChapitreActif(chapitreActif+1); setAnimKey(k => k + 1); }
    else { window.location.href="/programme#module-"+moduleId; }
  };

  if(erreur)return <button className="m-auto text-white" onClick={()=>location.reload()}>Module indisponible · Réessayer</button>;
  if(!authChecked || !moduleData || !chapitre)return <p role="status" className="m-auto text-white">Chargement…</p>;
  const progression = Math.min(100, Math.round((completed.filter((cid:any) => moduleData.chapitres.some((c:any) => c.id === cid)).length/moduleData.chapitres.length)*100));
  const estDernier = chapitreActif === moduleData.chapitres.length-1;

  if (!authChecked) return <div className="min-h-screen bg-gray-950 flex items-center justify-center"><div className="text-white text-sm">Chargement...</div></div>;

  return (
    <div className="flex min-h-screen bg-gray-950 text-white">
      <main className="flex-1 md:ml-64 p-8 pt-4 md:pt-8 module-enter-page">
        <button onClick={() => { try { sessionStorage.setItem("programme_cible", "module-"+moduleId); sessionStorage.setItem("programme_retour", "1"); } catch {} router.push("/programme#module-"+moduleId, { scroll: false }); }} className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-xl border-2 border-blue-500 text-blue-400 hover:bg-blue-500/10 text-sm font-semibold transition-colors">← Retour au programme</button>
        <h1 className="text-2xl font-bold text-white mb-2">{moduleData.titre}</h1>
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 bg-gray-800 rounded-full h-2">
            <div className="h-2 rounded-full transition-all" style={{width:`${progression}%`, background:progression===100?"#22c55e":progression>=50?"#f97316":"#ef4444"}} />
          </div>
          <span className="text-sm text-gray-400">{progression}%</span>
        </div>
        <div className="flex flex-col md:flex-row gap-8">
          <div key={animKey} className="flex-1 chapitre-enter">
            <div className="relative rounded-2xl video-box mb-6 overflow-hidden" style={{aspectRatio: ratios[chapitre.videoId] || "1.54"}}>
              
              {chapitre.videoId ? (
                <iframe onLoad={ecouterVideo}
                  src={`https://www.youtube.com/embed/${chapitre.videoId}?rel=0&modestbranding=1&showinfo=0&iv_load_policy=3&enablejsapi=1`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-900">
                  <p className="text-gray-500 text-sm">🎬 Vidéo à venir</p>
                </div>
              )}
            </div>
            {chapitre.titre.trim().toLowerCase() !== moduleData.titre.trim().toLowerCase() && <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">{chapitre.titre}</h2>}
            {Number(moduleId) === 1 && (
              <a href="https://youtube.com/@cooked_dog67?si=lKeVqqNENmvJmYY1" target="_blank" rel="noopener noreferrer" className="block text-center w-full bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl py-3.5 px-5 mb-6 transition-colors no-underline">
                ▶ Découvre ma chaîne YouTube
              </a>
            )}
            {chapitre.description && chapitre.description !== "Contenu à venir." && (
            <div className="flex flex-col gap-4 mb-6">
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                  <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line" dangerouslySetInnerHTML={{__html: chapitre.description}} />
              </div>
            </div>
            )}
            {chapitre.liens && chapitre.liens.length > 0 && (
            <div className="flex flex-col gap-4 mb-6">
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <h3 className="text-white font-bold mb-3">🔗 Liens et outils</h3>
                <div className="flex flex-col gap-2">
                  {chapitre.liens.map((l, i) => (
                    <a key={i} href={l.url} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-400 px-4 py-2 rounded-xl text-sm font-semibold transition-all">
                      🔗 {l.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
            )}
            {chapitre.id === 2 && moduleId === 1 && (
            <div className="flex flex-col gap-4 mb-6">
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <h3 className="text-white font-bold mb-3">🔗 Lien du jeu ⬇️</h3>
                {chapitre.lien && (
                  <a href={chapitre.lien} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 mt-4 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-400 px-4 py-2 rounded-xl text-sm font-semibold transition-all">
                    {chapitre.lienlabel || "🔗 Lien"}
                  </a>
                )}
              </div>
            </div>
            )}

          </div>
          <div className="w-full md:w-72 shrink-0 flex flex-col gap-6">
            <div>
              <h3 className="font-bold text-white mb-4">Chapitres</h3>
              <div className="flex flex-col gap-2">
                {moduleData.chapitres.map((chap,i) => (
                  <div key={chap.id} onClick={() => { setChapitreActif(i); setAnimKey(k => k + 1); }}
                    className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${i===chapitreActif?"glass-card glass-active":"glass-card glass-hover"}`}>
                    <button onClick={(e) => {e.stopPropagation();toggleCompleted(chap.id);}}
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${completed.includes(chap.id)?"bg-green-500 border-green-500":"border-gray-600"}`}>
                      {completed.includes(chap.id) && <span className="text-xs text-white">✓</span>}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm font-medium min-w-0 break-words ${i===chapitreActif?"text-blue-400":"text-gray-300"}`}>{chap.titre}</p>
                        {i===chapitreActif && <button onClick={(e) => { e.stopPropagation(); suivant(); }} className="shrink-0 bg-blue-600 text-white px-2.5 py-1 rounded-lg text-xs font-bold hover:bg-blue-700 transition-all">{estDernier?"🎉 Terminer":"Suivant →"}</button>}
                      </div>
                      <p className="text-xs text-gray-500">{chap.duree}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="glass-card rounded-2xl p-5 flex-1 flex flex-col">
              <h3 className="text-white font-bold mb-3">📝 Mes notes</h3>
              <textarea
                placeholder="Écris tes notes ici..."
                onChange={e => localStorage.setItem(`note-${moduleId}-${chapitre.id}`, e.target.value)}
                defaultValue={typeof window !== "undefined" ? localStorage.getItem(`note-${moduleId}-${chapitre.id}`) || "" : ""}
                className="w-full flex-1 min-h-[300px] bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500 resize-none"
              />
              <p className="text-xs text-gray-600 mt-1">Tes notes sont sauvegardées automatiquement sur cet appareil</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
