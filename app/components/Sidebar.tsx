"use client";
import {Badges,useBadges} from "../lib/badges";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { supabase, lireSession } from "../lib/supabase";
export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const pagesSansSidebar = ["/auth", "/bienvenue", "/bloque", "/attente"];
  const cacherSidebar = pagesSansSidebar.some(p => pathname.startsWith(p)) || pathname.startsWith("/legal");
  const active = pathname.startsWith("/module") ? "/programme" : pathname;

  if (cacherSidebar) return null;
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useEffect(() => { setSidebarOpen(false); setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!sidebarOpen || window.innerWidth >= 768) return;
    const scrollY = window.scrollY;
    const b = document.body;
    const prev = { position: b.style.position, top: b.style.top, width: b.style.width, overflow: b.style.overflow };
    b.style.position = "fixed";
    b.style.top = "-" + scrollY + "px";
    b.style.width = "100%";
    b.style.overflow = "hidden";
    return () => {
      b.style.position = prev.position;
      b.style.top = prev.top;
      b.style.width = prev.width;
      b.style.overflow = prev.overflow;
      window.scrollTo(0, scrollY);
    };
  }, [sidebarOpen]);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [nom, setNom] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [stats, setStats] = useState({ membres: 0, admins: 0, enligne: 0, avatars: [] as string[] });

  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [sidebarOpen]);
  const {annonces:annoncesNonLues,calendrier:calendrierNonVu,communaute:communauteNonLu,prives,ia}=useBadges();
  const chatNonLus=Object.values(prives).reduce((a,b)=>a+b,0);
  useLayoutEffect(() => {
    const s = sessionStorage.getItem("sidebar_stats");
    if (s) setStats(JSON.parse(s));
  }, []);
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    if (menuOpen) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  useEffect(() => {
    let actif = true;
    let hb: ReturnType<typeof setInterval> | undefined;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session || !actif) return;
      supabase.from("profiles").select("avatar_url,nom,role,email").eq("id", session.user.id).single().then(({ data }) => {
        if (!data) return;
        setAvatarUrl(data.avatar_url||"");
        setNom(data.nom||"");
        setIsAdmin(data.email === "dcf676767@gmail.com");
        sessionStorage.setItem("sidebar_profile", JSON.stringify({avatar_url:data.avatar_url||"",nom:data.nom||"",isAdmin:data.email==="dcf676767@gmail.com"}));
      });
      supabase.from("profiles").update({ last_seen: new Date().toISOString() }).eq("id", session.user.id);
      hb = setInterval(() => supabase.from("profiles").update({ last_seen: new Date().toISOString() }).eq("id", session.user.id), 20000);
    });
    const chargerStats = () => {
      supabase.from("profiles").select("avatar_url,role,statut,last_seen").then(({ data }) => {
        if (!data) return;
        const membres = data.filter((p:any) => p.statut === "accepte");
        const admins = data.filter((p:any) => p.role === "admin").length;
        const maintenant = new Date();
        const seed = maintenant.getDate() + maintenant.getMonth() * 31 + maintenant.getHours() * 7;
        const pourcentage = 0.02 + ((seed % 4) / 100);
        const enligne = Math.max(1, Math.min(membres.length, Math.round(membres.length * pourcentage)));
        const avatars = (() => {
          const avec = membres.filter((p:any) => p.avatar_url).sort((a:any, b:any) => String(a.avatar_url).localeCompare(String(b.avatar_url)));
          const pool = avec.length >= 4 ? avec : membres;
          let seed = Math.floor(Date.now() / 3600000);
          const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
          const tab = [...pool];
          for (let i = tab.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            [tab[i], tab[j]] = [tab[j], tab[i]];
          }
          return tab.slice(0, 4).map((p:any) => p.avatar_url || "");
        })();
        const s = { membres: membres.length, admins, enligne, avatars };
        setStats(s); sessionStorage.setItem("sidebar_stats", JSON.stringify(s));
      });
    };
    chargerStats();
    const si = setInterval(chargerStats, 15000);
    return () => { actif = false; clearInterval(hb); clearInterval(si); };
  }, []);

  const logout = async () => { await supabase.auth.signOut(); router.push("/auth"); };

  const links = [
    { href: "/programme", label: "Programme", emoji: "📚" },
    { href: "/dashboard", label: "Dashboard", emoji: "📊" },
    { href: "/annonces", label: "Annonces", emoji: "📢", badge: annoncesNonLues },
    { href: "/ressources", label: "Ressources", emoji: "🛠️" },
    { href: "/classement", label: "Classement", emoji: "🏆" },
    { href: "/calendrier", label: "Calendrier", emoji: "📅", badge: calendrierNonVu },
    { href: "/assistant", label: "Assistant IA", emoji: "🤖", badge: ia },
    { href: "/chat", label: "Chat privé", emoji: "💬", badge: chatNonLus },
    { href: "/communaute", label: "Communauté", emoji: "🌐", badge: communauteNonLu },
  ];

  useEffect(() => {
    links.forEach(l => router.prefetch(l.href));
  }, []);

  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<{[key:string]: HTMLButtonElement | null}>({});
  const [indicatorStyle, setIndicatorStyle] = useState<{top:number;height:number;opacity:number}>({top:0,height:0,opacity:0});
  const [indicatorReady, setIndicatorReady] = useState(false);

  useEffect(() => {
    const activeEl = linkRefs.current[active];
    const navEl = navRef.current;
    if (!activeEl || !navEl) return;
    const navRect = navEl.getBoundingClientRect();
    const activeRect = activeEl.getBoundingClientRect();
    const targetTop = activeRect.top - navRect.top + navEl.scrollTop;
    const targetHeight = activeRect.height;

    const prevHref = typeof window !== "undefined" ? sessionStorage.getItem("sidebar_prev_href") : null;
    if (typeof window !== "undefined") sessionStorage.removeItem("sidebar_prev_href");
    const prevEl = prevHref ? linkRefs.current[prevHref] : null;

    if (prevEl && prevHref !== active) {
      const prevRect = prevEl.getBoundingClientRect();
      const prevTop = prevRect.top - navRect.top + navEl.scrollTop;
      setIndicatorReady(false);
      setIndicatorStyle({ top: prevTop, height: prevRect.height, opacity: 1 });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIndicatorReady(true);
          setIndicatorStyle({ top: targetTop, height: targetHeight, opacity: 1 });
        });
      });
    } else {
      setIndicatorReady(false);
      setIndicatorStyle({ top: targetTop, height: targetHeight, opacity: 1 });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setIndicatorReady(true));
      });
    }
  }, [active]);

  useEffect(() => {
    const placer = () => {
      const a = linkRefs.current[active];
      if (!a) return;
      setIndicatorStyle({ top: a.offsetTop, height: a.offsetHeight, opacity: 1 });
    };
    const t1 = setTimeout(placer, 60);
    const t2 = setTimeout(placer, 450);
    window.addEventListener("resize", placer);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener("resize", placer); };
  }, [active, sidebarOpen]);

    const handleNav = (e: React.MouseEvent<HTMLButtonElement>, href: string) => {
    const btn = e.currentTarget; const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2;
    const r = document.createElement("span");
    r.style.cssText = `position:absolute;width:${size}px;height:${size}px;border-radius:50%;background:rgba(99,179,255,0.3);left:${e.clientX-rect.left-size/2}px;top:${e.clientY-rect.top-size/2}px;transform:scale(0);animation:ripple 0.6s ease-out forwards;pointer-events:none;z-index:99;`;
    btn.appendChild(r); setTimeout(() => r.remove(), 600);
    if (typeof window !== "undefined") sessionStorage.setItem("sidebar_prev_href", active);
    if (active === href && ["/chat","/communaute","/assistant"].includes(href)) window.dispatchEvent(new Event("nezro:derniers"));
    router.push(href); setSidebarOpen(false);
  };

  return (
    <>
      <button onClick={() => setSidebarOpen(!sidebarOpen)} className="md:hidden fixed top-4 right-4 z-[1002] bg-gray-900 border border-gray-700 rounded-xl p-2 text-white text-xl">
        {sidebarOpen ? "✕" : "☰"}
      </button>
      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} className="md:hidden fixed inset-0 bg-black/30 z-[1000] touch-none" />}
      <aside className={`yma-menu-mobile w-64 bg-gray-900 border-r border-gray-800 flex flex-col fixed top-0 bottom-0 left-0 z-[1001] overscroll-contain transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}>
      <div className="relative m-3 mb-2 rounded-2xl p-[2px] overflow-hidden">
        <div className="absolute inset-0 animate-shine-x bg-gradient-to-r from-transparent via-blue-400 to-transparent"></div>
        <div className="relative bg-gray-900 rounded-2xl p-4 flex items-center gap-4 shadow-[0_0_20px_4px_rgba(59,130,246,0.3)]">
          <div className="relative w-14 h-14 flex-shrink-0">
            <div className="absolute -inset-2 bg-blue-500 blur-xl opacity-50 rounded-full" />
            <div className="relative w-14 h-14 bg-gradient-to-br from-blue-400 to-blue-700 rounded-xl flex flex-col items-center justify-center text-white shadow-lg shadow-blue-600/50 gap-0">
              <span className="font-bold text-lg leading-none">N</span>
              
            </div>
          </div>
          <h1 className="text-lg font-bold text-white whitespace-nowrap">Nezro Academy</h1>
        </div>
      </div>
      <nav ref={navRef} className="flex-1 p-3 md:p-4 flex flex-col gap-1 md:gap-2 overflow-y-auto relative md:overscroll-contain" style={{WebkitOverflowScrolling:"touch"}}>
        <div className={`absolute left-3 right-3 md:left-4 md:right-4 bg-blue-600 rounded-xl pointer-events-none ${indicatorReady ? "transition-all duration-300 ease-out" : ""}`} style={{top: indicatorStyle.top, height: indicatorStyle.height, opacity: indicatorStyle.opacity, zIndex: 0}} />
        {links.map(l => (
          <button key={l.href} ref={(el) => { linkRefs.current[l.href] = el; }} onClick={(e) => handleNav(e, l.href)}
            className={`flex items-center gap-3 px-3 py-1.5 md:py-2.5 rounded-xl text-sm font-medium transition-all duration-200 overflow-hidden relative z-10 md:hover:scale-105 md:active:scale-95 ${active===l.href ? "text-white" : "text-gray-400 hover:bg-gray-800 hover:text-white"}`}>
            {l.emoji} <span className={active===l.href ? "" : "bg-gradient-to-r from-blue-300 via-cyan-300 to-blue-400 bg-clip-text text-transparent bg-[length:200%_auto] animate-shine"}>{l.label}</span>
            {(l as any).badge > 0 && (
              <span className="ml-auto w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold">{(l as any).badge > 9 ? "9+" : (l as any).badge}</span>
            )}
          </button>
        ))}
      </nav>
      <div className="relative">
        <div className="p-2 md:p-4 border-t border-gray-800 flex flex-col gap-2 md:gap-3">
          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-3 md:p-4 shadow-[0_0_14px_2px_rgba(59,130,246,0.6)]">
            <p className="text-xs font-bold uppercase tracking-wider mb-3 bg-gradient-to-r from-blue-300 to-blue-500 bg-clip-text text-transparent">La communauté</p>
            <div className="flex gap-1.5 mb-3">
              {stats.avatars.map((av,i) => (
                <div key={i} className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 border-2 border-white/20 shadow-md flex items-center justify-center overflow-hidden">
                  {av ? <img src={av} className="w-8 h-8 object-cover rounded-full" alt="m" /> : <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#e5e7eb" className="w-full h-full" style={{marginTop:"4px"}}><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/></svg>}
                </div>
              ))}
            </div>
            <div className="flex justify-between text-center">
              <div><p className="text-lg font-bold text-white">{stats.membres}</p><p className="text-[11px] text-gray-300 font-medium tracking-wide">Membres</p></div>
              <div><p className="text-lg font-bold text-green-400">{stats.enligne}</p><p className="text-[11px] text-gray-300 font-medium tracking-wide">En ligne</p></div>
              <div><p className="text-lg font-bold text-yellow-500">{stats.admins}</p><p className="text-[11px] text-gray-300 font-medium tracking-wide">Admins</p></div>
            </div>
          </div>
        </div>
        <div className="relative" ref={menuRef} onMouseEnter={() => { if (closeTimer.current) clearTimeout(closeTimer.current); }} onMouseLeave={() => { closeTimer.current = setTimeout(() => setMenuOpen(false), 600); }}>
          {menuOpen && (
            <div className="absolute bottom-full mb-1 mx-2 max-h-[65dvh] overflow-y-auto left-0 right-0 bg-gray-800 border border-gray-700 rounded-2xl shadow-2xl z-50">
              <div className="p-3 border-b border-gray-700">
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Mon compte{isAdmin?" · Admin":""}</p>
                <p className="mt-1 text-sm text-white [overflow-wrap:anywhere]">{nom||"Membre"}</p>
              </div>
              <button onClick={() => { router.push("/profil"); setMenuOpen(false); setSidebarOpen(false); }} className="w-full text-left px-4 py-3 text-sm text-gray-300 hover:bg-gray-700 flex items-center gap-3 transition-colors">
                <span className="text-base">👤</span>
                <div><p className="font-semibold text-white">Mon profil</p><p className="text-xs text-gray-400">Photo, bio, réseaux</p></div>
              </button>
              <button onClick={() => { router.push("/parametres"); setMenuOpen(false); setSidebarOpen(false); }} className="w-full text-left px-4 py-3 text-sm text-gray-300 hover:bg-gray-700 flex items-center gap-3 transition-colors">
                <span className="text-base">⚙️</span>
                <div><p className="font-semibold text-white">Paramètres</p><p className="text-xs text-gray-400">Notifications, compte</p></div>
              </button>
              {isAdmin && (
                <button onClick={() => { router.push("/admin"); setMenuOpen(false); setSidebarOpen(false); }} className="w-full text-left px-4 py-3 text-sm text-gray-300 hover:bg-gray-700 flex items-center gap-3 transition-colors">
                  <span className="text-base">👑</span>
                  <div><p className="font-semibold text-white">Panel Admin</p><p className="text-xs text-gray-400">Gérer les membres</p></div>
                </button>
              )}
              <div className="border-t border-gray-700">
                <button onClick={logout} className="w-full text-left px-4 py-3 text-sm text-red-400 hover:bg-gray-700 flex items-center gap-3 transition-colors">
                  <span className="text-base">🚪</span>
                  <div><p className="font-semibold">Se déconnecter</p><p className="text-xs text-red-400/60">Retour à la page d'accueil</p></div>
                </button>
              </div>
            </div>
          )}
          <div className="mx-2 flex items-center justify-center gap-1 rounded-xl bg-slate-950/35" style={{marginBottom:"max(5px,env(safe-area-inset-bottom))"}}>
            <button type="button" onClick={()=>{router.push("/profil");setMenuOpen(false);setSidebarOpen(false)}} className="min-w-0 flex items-center gap-2 rounded-xl min-h-11 pl-1 text-left hover:bg-white/5">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-600 text-white ring-1 ring-white/20">
                {avatarUrl ? <img src={avatarUrl} className="size-8 object-cover rounded-full" alt=""/> : (nom||"M").slice(0,1).toUpperCase()}
              </span>
              <span title={nom} className="min-w-0 truncate text-[13px] leading-5 font-semibold text-white">{nom||"Membre"}</span>
            </button>
            <button type="button" aria-label="Menu du compte et paramètres" aria-expanded={menuOpen} onClick={()=>setMenuOpen(!menuOpen)} className="size-11 shrink-0 grid place-items-center rounded-xl text-blue-200 hover:bg-white/10 aria-expanded:bg-blue-500/20">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
                {[5,12,19].map((y,i)=><g key={y} transform={"translate(0 "+(y-12)+")"}><path d="M2 12h20"/><circle cx={i===1?16:8} cy="12" r="2.4" fill="#101c33"/></g>)}
              </svg>
            </button>
          </div>
        </div>
      </div>
      <style>{`@keyframes ripple { 0% { transform: scale(0); opacity: 1; } 100% { transform: scale(4); opacity: 0; } }`}</style>
    </aside>
    </>
  );
}
export function Acces({children}:{children:React.ReactNode}){
  const path=usePathname();
  useLayoutEffect(()=>{
    const vv=window.visualViewport;
    const mobile=window.matchMedia("(max-width: 767px)");
    const style=document.documentElement.style;
    let frame=0;
    function reset(){
      style.removeProperty("--nz-height");
      style.removeProperty("--nz-top");
    }
    function measure(){
      frame=0;
      if(!mobile.matches){reset();return}
      if(vv && Math.abs(vv.scale-1)>.02)return;
      const height=vv?.height || window.innerHeight;
      if(height<=0)return;
      style.setProperty("--nz-height",Math.floor(height)+"px");
      style.setProperty("--nz-top",Math.max(0,Math.round(vv?.offsetTop||0))+"px");
    }
    function schedule(){
      if(!frame)frame=requestAnimationFrame(measure);
    }
    measure();
    vv?.addEventListener("resize",schedule);
    vv?.addEventListener("scroll",schedule);
    window.addEventListener("resize",schedule);
    window.addEventListener("pageshow",schedule);
    return ()=>{
      cancelAnimationFrame(frame);
      vv?.removeEventListener("resize",schedule);
      vv?.removeEventListener("scroll",schedule);
      window.removeEventListener("resize",schedule);
      window.removeEventListener("pageshow",schedule);
      reset();
    };
  },[]);
  const libre=["/auth","/bloque","/attente","/bienvenue"].includes(path)||path.startsWith("/legal/");
  const [id,setId]=useState("");
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    if(libre){setId("");setFailed(false);return}
    let active=true, busy=false;
    async function check(){
      if(busy||!active)return;
      busy=true;
      try{
        const session=await lireSession();
        if(!active)return;
        if(!session){setId("");window.location.replace("/auth");return}
        const {data,error}=await supabase.from("profiles").select("statut").eq("id",session.user.id).maybeSingle();
        if(!active)return;
        if(error)throw error;
        if(data?.statut!=="accepte"){setId("");window.location.replace("/bloque");return}
        if(path==="/"){window.location.replace("/bienvenue");return}
        setFailed(false);
        setId(session.user.id);
      }catch{if(active)setFailed(true)}
      finally{busy=false}
    }
    void check();
    const timer=setInterval(check,15000);
    window.addEventListener("focus",check);
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
      if(active && (event==="SIGNED_OUT" || (session && id && session.user.id!==id))){
        setId("");window.location.replace("/auth");
      }
    });
    return ()=>{active=false;clearInterval(timer);window.removeEventListener("focus",check);subscription.unsubscribe()};
  },[libre,path,id]);
  if(libre)return <>{children}</>;
  if(failed)return <button className="m-auto text-white" onClick={()=>location.reload()}>Vérification impossible · Réessayer</button>;
  if(!id||path==="/")return <p className="m-auto text-white">Chargement…</p>;
  return <Badges key={id} id={id}><Sidebar/>{children}</Badges>;
}
