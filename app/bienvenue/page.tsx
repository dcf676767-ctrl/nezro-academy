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
  return <main className="fixed inset-0 grid place-items-center px-5 py-10 text-center text-white overflow-y-auto"
    style={{background:"radial-gradient(ellipse at 50% 32%,#143875 0%,#091733 36%,#050916 78%)"}}>
    <style>{`@keyframes nzLever{from{opacity:0;transform:translateY(12px)}}
      @keyframes nzHalo{from{opacity:.75;transform:scale(.75)}to{opacity:0;transform:scale(1.7)}}
      @keyframes nzTrace{from{stroke-dashoffset:100}}
      @media(prefers-reduced-motion:no-preference){
        .nz-arrivee>*{animation:nzLever .52s cubic-bezier(.2,.8,.2,1) backwards}
        .nz-arrivee h1{animation-delay:.1s}.nz-arrivee p{animation-delay:.17s}
        .nz-arrivee button{animation-delay:.24s}
        .nz-arrivee i{animation:nzHalo 1.15s ease-out .12s both}
        .nz-arrivee path{stroke-dasharray:100;animation:nzTrace .85s ease-out both}
        .nz-retour>*{animation-duration:.32s}
        .nz-retour path{animation-duration:.48s}
      }`}</style>
    {failed ? <button onClick={()=>location.reload()}>Accueil indisponible · Réessayer</button> :
    first===null ? <p role="status">Vérification de ton accès…</p> :
    <section className={first?"nz-arrivee":"nz-arrivee nz-retour"}>
      <div aria-hidden="true" className="relative mx-auto mb-8 grid size-20 place-items-center rounded-3xl bg-gradient-to-br from-sky-400 via-blue-500 to-blue-700 shadow-[0_12px_60px_#2563eb70] ring-1 ring-white/30">
        {first && <i className="absolute inset-0 rounded-3xl border border-sky-200/50"/>}
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none"><path pathLength="100" d="M11 40V8L37 40V8" stroke="white" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </div>
      <span className="text-xs font-semibold tracking-[.22em] uppercase text-blue-300">Nezro Academy</span>
      <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight">{first?"Bienvenue à bord !":"Bon retour !"}</h1>
      <p className="mx-auto mt-4 mb-8 max-w-sm leading-6 text-slate-300">{first?"Commence par l’introduction, puis avance à ton rythme.":"Prêt pour la suite ? Retrouve tes modules et ta progression."}</p>
      <button onClick={()=>router.replace("/programme")} className="bg-blue-600 hover:bg-blue-500 px-6 py-3.5 rounded-2xl font-semibold shadow-lg shadow-blue-900/40">{first?"Découvrir le programme":"Reprendre mon programme"} <span className="ml-3" aria-hidden="true">→</span></button>
    </section>}
  </main>
}
