"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {supabase} from "../lib/supabase";

export default function Bienvenue(){
  const router=useRouter();
  const [first,setFirst]=useState<boolean|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    async function check(){
      const {data:{session}}=await supabase.auth.getSession();
      if(!active)return;
      if(!session)return router.replace("/auth");
      const {data,error}=await supabase.rpc("accueil_nezro");
      if(!active)return;
      if(error)throw error;
      if(data===null)return router.replace("/bloque");
      setFirst(data===true);
    }
    void check().catch(()=>{if(active)setFailed(true)});
    return ()=>{active=false};
  },[router]);
  useEffect(()=>{
    if(first===null || failed)return;
    const timer=window.setTimeout(()=>router.replace("/programme"),first ? 3200 : 1600);
    const fallback=window.setTimeout(()=>{
      if(window.location.pathname==="/bienvenue")window.location.replace("/programme");
    },first ? 5300 : 3700);
    return ()=>{window.clearTimeout(timer);window.clearTimeout(fallback)};
  },[first,failed,router]);
  return <main className="nz-visible fixed inset-0 grid place-items-center px-5 py-10 text-center text-white overflow-y-auto"
    style={{background:"radial-gradient(ellipse at 50% 32%,#143875 0%,#091733 36%,#050916 78%)"}}>
    <style>{`@keyframes nzLever{from{opacity:0;transform:translateY(12px)}}
      @keyframes nzHalo{from{opacity:.75;transform:scale(.75)}to{opacity:0;transform:scale(1.7)}}
      @keyframes nzReflet{from{transform:translateX(-160%) skewX(-20deg)}to{transform:translateX(300%) skewX(-20deg)}}
      @media(prefers-reduced-motion:no-preference){
        .nz-arrivee>*{animation:nzLever .52s cubic-bezier(.2,.8,.2,1) backwards}
        .nz-arrivee h1{animation-delay:.1s}.nz-arrivee p{animation-delay:.17s}
        .nz-arrivee a{animation-delay:.24s}
        .nz-arrivee i{animation:nzHalo 1.15s ease-out .12s both}
        .nz-arrivee .nz-reflet{animation:nzReflet 1s ease-in-out .1s both}
        .nz-retour>*{animation-duration:.32s}
        .nz-retour .nz-reflet{animation-duration:.72s}
      }`}</style>
    {failed ? <button onClick={()=>location.reload()}>Accueil indisponible · Réessayer</button> :
    first===null ? <span className="sr-only" role="status">Ouverture de l’académie</span> :
    <section className={first?"nz-arrivee":"nz-arrivee nz-retour"}>
      <div aria-hidden="true" className="relative mx-auto mb-8 size-20">
        <div className="absolute -inset-2 bg-blue-500 blur-xl opacity-50 rounded-full"/>
        {first && <i className="absolute inset-0 rounded-[17px] border border-sky-200/50"/>}
        <div className="relative size-full overflow-hidden rounded-[17px] bg-gradient-to-br from-blue-400 to-blue-700 grid place-items-center text-white shadow-lg shadow-blue-600/50">
          <span className="font-bold text-[48px] leading-none">N</span>
          <span className="nz-reflet absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent" style={{transform:"translateX(-160%)"}}/>
        </div>
      </div>
      <span className="text-xs font-semibold tracking-[.22em] uppercase text-blue-300">Nezro Academy</span>
      <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight">{first?"Bienvenue à bord !":"Bon retour !"}</h1>
      <p className="mx-auto mt-4 mb-8 max-w-sm leading-6 text-slate-300">{first?"Commence par l’introduction, puis avance à ton rythme.":"Prêt pour la suite ? Retrouve tes modules et ta progression."}</p>
      <a href="/programme" className="inline-block bg-blue-600 hover:bg-blue-500 px-6 py-3.5 rounded-2xl font-semibold shadow-lg shadow-blue-900/40">{first?"Découvrir le programme":"Reprendre mon programme"} <span className="ml-3" aria-hidden="true">→</span></a>
    </section>}
  </main>
}
