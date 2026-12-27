"use client";
import { Barlow_Condensed } from "next/font/google";
const fontTitre = Barlow_Condensed({ subsets: ["latin"], weight: "800" });
import { useState, useEffect, useLayoutEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase, lireSession } from "../lib/supabase";
const modules = [
  { id: 10, titre: "Introduction", label: "Intro", description: "Bienvenue dans le programme.", image: "/introduction.jpg", chapitres: 1, customThumb: true },
  { id: 11, titre: "Mind-set et organisation", label: "Mindset", description: "Développe le mindset et l'organisation d'un créateur qui réussit.", image: "/module-mindset.webp", chapitres: 2, customThumb: true },
  { id: 12, titre: "Réseaux et monétisation", label: "Réseaux", description: "Comprends les réseaux sociaux et les critères de monétisation.", image: "", chapitres: 2, customThumb: false },
  { id: 18, titre: "Outils d'argent et de productivité", label: "Outils", description: "Les meilleurs outils pour être plus productif et rentable.", image: "", chapitres: 1, customThumb: false },
  { id: 14, titre: "Trouver sa niche et être efficace", label: "Niche", description: "Trouve ta niche et apprends à être efficace.", image: "", chapitres: 5, customThumb: false },
  { id: 26, titre: "Présentation de CapCut tél et PC", label: "CapCut", description: "Présentation de CapCut sur téléphone et sur PC.", image: "", chapitres: 2, customThumb: false },
  { id: 15, titre: "30 exemples de niches à faire", label: "Exemples", description: "30 exemples concrets de niches à exploiter.", image: "", chapitres: 2, customThumb: false },
  { id: 13, titre: "Contenu 100% anonyme", label: "Anonyme", description: "Apprends à créer du contenu sans montrer ton visage ni ta voix.", image: "", chapitres: 13, customThumb: false },
  { id: 16, titre: "Montage CapCut sur téléphone et PC", label: "Montage", description: "Un exemple complet de montage sur CapCut, sur téléphone et sur PC.", image: "", chapitres: 3, customThumb: false },
  { id: 17, titre: "Commencer à poster", label: "Poster", description: "Chauffe ton compte et importe tes premières vidéos.", image: "", chapitres: 3, customThumb: false },
  { id: 24, titre: "Bien maîtriser sa chaîne YouTube", label: "YouTube", description: "Personnalise ta chaîne et construis ta communauté sur YouTube.", image: "", chapitres: 5, customThumb: false },
  { id: 25, titre: "Analyser pourquoi une vidéo a percé", label: "Analyse", description: "Comprends ce qui fait vraiment percer une vidéo.", image: "", chapitres: 3, customThumb: false },
  { id: 19, titre: "Problèmes de monétisation", label: "Monétisation", description: "Résous les problèmes de monétisation sur TikTok et YouTube.", image: "", chapitres: 4, customThumb: false },
  { id: 20, titre: "Augmenter son RPM", label: "RPM", description: "Comment augmenter son RPM sur les réseaux.", image: "", chapitres: 2, customThumb: false },
  { id: 21, titre: "Astuces pour percer", label: "Astuces", description: "Toutes les astuces pour aller plus vite et plus loin.", image: "/module-astuces.webp", chapitres: 9, customThumb: true },
  { id: 22, titre: "Déclaration et compte AdSense", label: "AdSense", description: "Comment gérer son compte AdSense et retirer son argent.", image: "", chapitres: 2, customThumb: false },
  { id: 8, titre: "Niche GTA 6", label: "GTA 6", description: "Découvre comment te lancer sur la niche GTA 6.", image: "/gta6.jpg", chapitres: 4, customThumb: true },
  { id: 1, titre: "Niche Roblox", label: "Roblox", description: "Le programme complet pour percer sur la niche Roblox.", image: "/roblox.jpg", chapitres: 7, customThumb: true },
];
const getColor = (pct: number) => pct === 100 ? "#22c55e" : pct >= 50 ? "#f97316" : "#ef4444";
const glowStyle = `
@keyframes glowPulse {
  0%, 100% { text-shadow: 0 0 10px rgba(96,165,250,0.6), 0 0 25px rgba(59,130,246,0.4), 0 0 50px rgba(37,99,235,0.2); }
  50% { text-shadow: 0 0 25px rgba(147,197,253,1), 0 0 50px rgba(96,165,250,0.9), 0 0 100px rgba(59,130,246,0.6), 0 0 150px rgba(37,99,235,0.3); }
}
@keyframes glowPulseSub {
  0%, 100% { text-shadow: 0 0 6px rgba(147,197,253,0.4); }
  50% { text-shadow: 0 0 14px rgba(147,197,253,0.9), 0 0 28px rgba(96,165,250,0.5); }
}
.glow-num { animation: glowPulse 2.5s ease-in-out infinite; }
.glow-sub { animation: glowPulseSub 2.5s ease-in-out infinite; }
`;

const MOTS_MINIATURE: {[id:number]:string} = {10:"Introduction", 11:"Mindset", 12:"Bases", 18:"Outils", 14:"Niche", 15:"30 niches", 26:"CapCut", 13:"Anonyme", 16:"Montage", 17:"Poster", 24:"Chaîne", 25:"Analyse", 19:"Monétisation", 20:"RPM", 21:"Astuces", 22:"Fiscalité"};

export default function Programme() {
  const router = useRouter();
  // inject glow style
  if (typeof document !== "undefined" && !document.getElementById("glow-style")) { const s = document.createElement("style"); s.id = "glow-style"; s.textContent = glowStyle; document.head.appendChild(s); }
  const [erreurSession,setErreurSession]=useState(false);
  const [pret, setPret] = useState(false);
  const [progression, setProgression] = useState<{[key:number]:number}>({});
  const [userId, setUserId] = useState("");
  const loadProgression = useCallback(async (uid: string) => {
    const { data } = await supabase.from("progression").select("*").eq("user_id", uid).eq("completed", true);
    if (!data) return;
    const prog: {[key:number]:number} = {};
    modules.forEach(m => {
      const completed = data.filter((p:any) => p.module_id === m.id).length;
      prog[m.id] = Math.min(100, Math.round((completed / m.chapitres) * 100));
    });
    setProgression(prev => JSON.stringify(prev) === JSON.stringify(prog) ? prev : prog);
  }, []);
  useEffect(() => {
    let actif=true;
    lireSession().then(session=>{
      if(!actif)return;
      if(!session){router.replace("/auth");return}
      setUserId(session.user.id);
      setPret(true);
      loadProgression(session.user.id);
    }).catch(()=>{if(actif)setErreurSession(true)});
    return ()=>{actif=false};
  }, []);
  useEffect(() => {
    if (!userId) return;
    const interval = setInterval(() => loadProgression(userId), 20000);
    return () => clearInterval(interval);
  }, [userId]);
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>, id: number) => {
    const btn = e.currentTarget;
    const inner = btn.querySelector(".card-inner") as HTMLElement;
    const rect = inner.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2.5;
    const ripple = document.createElement("span");
    ripple.style.cssText = `position:absolute;width:${size}px;height:${size}px;border-radius:50%;background:rgba(99,179,255,0.35);left:${e.clientX-rect.left-size/2}px;top:${e.clientY-rect.top-size/2}px;transform:scale(0);animation:ripple 0.8s ease-out forwards;pointer-events:none;z-index:99;`;
    inner.appendChild(ripple);
    setTimeout(() => ripple.remove(), 800);
    try { sessionStorage.setItem("programme_scroll", String(window.scrollY)); } catch {}
    router.push(`/module/${id}`);
  };
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    let cible = window.location.hash;
    try {
      const sauve = sessionStorage.getItem("programme_cible");
      sessionStorage.removeItem("programme_cible");
      if (!cible && sauve) cible = "#" + sauve;
    } catch {}
    if (!cible) return;
    const hash = "#" + (cible.split("#").filter(Boolean).pop() || "");
    const aller = () => {
      const el = document.querySelector(hash) as HTMLElement | null;
      if (!el) return false;
      let y = 0;
      let n: HTMLElement | null = el;
      while (n) { y += n.offsetTop; n = n.offsetParent as HTMLElement | null; }
      window.scrollTo(0, Math.max(0, y - window.innerHeight / 2 + el.offsetHeight / 2));
      return true;
    };
    if (aller()) return;
    let essais = 0;
    const timer = setInterval(() => {
      essais++;
      if (aller() || essais >= 20) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, []);

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    let y = NaN;
    try {
      const retour = sessionStorage.getItem("programme_retour");
      const s = sessionStorage.getItem("programme_scroll");
      sessionStorage.removeItem("programme_retour");
      sessionStorage.removeItem("programme_scroll");
      if (retour === "1" && s !== null) y = parseInt(s, 10);
    } catch {}
    if (isNaN(y)) return;
    const cible = y;
    window.scrollTo(0, cible);
    const ids = [50, 150, 300, 600].map(d => window.setTimeout(() => window.scrollTo(0, cible), d));
    const arreter = () => ids.forEach(t => window.clearTimeout(t));
    if (!window.matchMedia("(min-width: 48rem)").matches) {
      window.addEventListener("touchstart", arreter, { once: true, passive: true });
    }
    return () => {
      arreter();
      window.removeEventListener("touchstart", arreter);
    };
  }, []);
  useLayoutEffect(() => {
    try {
      const s = sessionStorage.getItem("programme_progression");
      if (s) setProgression(JSON.parse(s));
    } catch {}
  }, []);
  useEffect(() => {
    if (Object.keys(progression).length === 0) return;
    try { sessionStorage.setItem("programme_progression", JSON.stringify(progression)); } catch {}
  }, [progression]);
  if(erreurSession)return <button className="m-auto text-white" onClick={()=>location.reload()}>Session indisponible · Réessayer</button>;
  return (
    <div className="yma-page-mobile flex min-h-screen bg-gray-950 text-white">
      <main className="flex-1 md:ml-64 p-8 pt-4 md:pt-8 module-enter-page">
        <div className="flex flex-col items-center mb-8">
          <div className="glow-title-wrap">
            <div className="glow-title-inner px-10 py-6">
              <h2 className="text-6xl font-bold text-white text-center">YMA</h2>
              <p className="text-gray-400 text-center mt-2">YouTube Money Academy</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {modules.map((mod, modIndex) => (
            <button key={mod.id} id={`module-${mod.id}`} onClick={(e) => { if ((mod as any).locked) return; handleClick(e, mod.id); }}
              className="relative group text-left rounded-2xl transition-all duration-300 md:hover:-translate-y-2 md:hover:scale-105 md:active:scale-95 card-frame"
              style={{
                padding:"2px",
                boxShadow:"0 0 25px rgba(59,130,246,0.6), 0 0 60px rgba(59,130,246,0.2)",
                borderRadius:"16px"
              }}>
              <div className="card-inner relative rounded-2xl overflow-hidden w-full h-full transition-all duration-300">
                <div className="relative h-72 md:h-60">
                  {(mod.id === 1 || mod.id === 8) ? (
                    <div className="w-full h-full relative overflow-hidden">
                      <img src={mod.image} alt={mod.titre} className="absolute inset-0 w-full h-full object-cover" style={{objectPosition:"center center", filter: (mod as any).locked ? "grayscale(80%) brightness(0.4)" : "none"}} />
                      {(mod as any).locked && <div className="absolute inset-0 flex items-center justify-center"><span style={{fontSize:"7rem", fontWeight:"900", color:"rgba(255,255,255,0.9)", textShadow:"0 4px 30px rgba(0,0,0,0.9)", lineHeight:"1"}}>?</span></div>}
                    </div>
                  ) : (
                    <div className="absolute inset-0 flex flex-col justify-between" style={{background:"linear-gradient(135deg,#1a3a6b 0%,#1e4fad 60%,#2563eb 100%)", backgroundImage:"linear-gradient(135deg,#1a3a6b 0%,#1e4fad 60%,#2563eb 100%)",backgroundSize:"cover"}}>
                      {MOTS_MINIATURE[mod.id] && (
                        <div data-yma="yma-mini-test" style={{position:"absolute", inset:0, overflow:"hidden", pointerEvents:"none"}}>
                          <div className={"yma-num" + (String(modIndex + 1).endsWith("1") ? " yma-num-un" : "")}>{String(modIndex + 1).padStart(2,"0")}</div>
                          {mod.id === 26 && <img data-yma="yma-capcut-logo" src="/capcut-logo.png" alt="" style={{position:"absolute", top:"27%", left:"-8px", width:"155px", height:"auto", opacity:1, transform:"translateY(-50%) rotate(12deg)", zIndex:0, pointerEvents:"none"}} />}
                          <img className="yma-mini-img" src={"/miniatures/module-" + mod.id + ".png"} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                          <div style={{position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center"}}>
                            <span className={fontTitre.className + " yma-word" + (MOTS_MINIATURE[mod.id].length > 10 ? " yma-word-long" : "")}>{MOTS_MINIATURE[mod.id]}</span>
                          </div>
                        </div>
                      )}
                      <div style={{position:"absolute", top:"14px", left:"18px", display: MOTS_MINIATURE[mod.id] ? "none" : "flex", alignItems:"flex-end", gap:"10px", zIndex:1}}>
                        <span className="glow-num" style={{fontSize:"2.6rem", fontWeight:"900", color:"#ffffff", lineHeight:"1"}}>{String(modIndex + 1).padStart(2,"0")}</span>
                        <span className="glow-sub" style={{fontSize:"0.6rem", fontWeight:"800", color:"#93c5fd", letterSpacing:"5px", marginBottom:"5px"}}>MODULE</span>
                      </div>

                      


                    </div>
                  )}
                  {!(mod.id === 1 || mod.id === 8) && (
                    <div style={{position:"absolute", top:"12px", right:"12px", width:"32px", height:"32px", borderRadius:"8px", background:"linear-gradient(135deg,#6366f1,#3b82f6)", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 0 12px rgba(99,102,241,0.6)", zIndex:3}}>
                      <span style={{color:"#fff", fontWeight:"900", fontSize:"1rem", lineHeight:1}}>N</span>
                    </div>
                  )}
                  
                  {mod.id === 10 && Object.keys(progression).length > 0 && progression[10] !== 100 && (
                    <div style={{position:"absolute", inset:0, overflow:"hidden", zIndex:1, pointerEvents:"none"}}>
                      {[...Array(28)].map((_,i) => {
                        const colors = ["#f472b6","#facc15","#34d399","#60a5fa","#f87171","#a78bfa","#fb923c","#ffffff"];
                        const col = colors[i % colors.length];
                        const left = (i * 37 + 5) % 95;
                        const delay = (i * 0.18) % 2.5;
                        const size = 6 + (i % 5) * 2;
                        const dur = 2 + (i % 4) * 0.4;
                        const rotate = i * 47;
                        return (
                          <div key={i} style={{position:"absolute",left:`${left}%`,top:"-10px",width:`${size}px`,height:`${size*0.5}px`,background:col,borderRadius:i%3===0?"50%":"2px",transform:`rotate(${rotate}deg)`,animation:`cFall${i%4} ${dur}s ${delay}s infinite linear`,opacity:0.9}}/>
                        );
                      })}
                      <style>{`@keyframes cFall0{0%{transform:translateY(-10px) rotate(0deg);opacity:1}100%{transform:translateY(250px) rotate(360deg);opacity:0}}@keyframes cFall1{0%{transform:translateY(-10px) rotate(45deg);opacity:1}100%{transform:translateY(250px) rotate(180deg);opacity:0}}@keyframes cFall2{0%{transform:translateY(-10px) rotate(90deg);opacity:1}100%{transform:translateY(250px) rotate(270deg);opacity:0}}@keyframes cFall3{0%{transform:translateY(-10px) rotate(20deg);opacity:1}100%{transform:translateY(250px) rotate(400deg);opacity:0}}`}</style>
                    </div>
                  )}
                </div>
                <div className="px-4 py-3 glass-bottom">
                  {progression[mod.id] === 100 && <span className="yma-badge-fin">✓ Terminé</span>}
                  <h3 className="font-bold text-white text-lg mb-1 leading-snug">{mod.titre}</h3>
                  <p className="text-xs text-gray-400 mb-2.5 leading-snug">{mod.description}</p>
                  <p className="text-[10px] uppercase tracking-widest text-gray-400 mb-2">{mod.chapitres} chapitre{mod.chapitres > 1 ? "s" : ""}</p>
                  <div className="w-full bg-white/10 rounded-full h-1.5">
                    <div className="barre-progres h-1.5 rounded-full transition-all duration-500" style={{width:`${progression[mod.id]||0}%`,background:getColor(progression[mod.id]||0)}} />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{progression[mod.id]||0}%</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
