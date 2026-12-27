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
  return <main className="fixed inset-0 grid place-items-center px-6 text-center text-white overflow-y-auto"
    style={{background:"radial-gradient(ellipse at 50% 32%,#173b78 0%,#0b1429 44%,#060912 85%)"}}>
    <style>{`@keyframes arriveNz{from{opacity:0;transform:translateY(14px) scale(.96)}}
      @keyframes retourNz{from{opacity:0;transform:translateX(-12px)}}
      @media(prefers-reduced-motion:no-preference){
        .premiereNz>*{animation:arriveNz .55s ease-out backwards}
        .retourNz>*{animation:retourNz .32s ease-out backwards}
        .premiereNz h1{animation-delay:.14s}.premiereNz p{animation-delay:.23s}
      }`}</style>
    {failed ? <button onClick={()=>location.reload()}>Accueil indisponible · Réessayer</button> :
    first===null ? <p role="status">Vérification de ton accès…</p> :
    <section className={first?"premiereNz":"retourNz"}>
      <div className="mx-auto mb-7 grid place-items-center size-20 rounded-3xl bg-gradient-to-br from-sky-400 to-blue-700 text-5xl font-black shadow-xl shadow-blue-500/30">N</div>
      <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">{first?"Bienvenue dans Nezro Academy !":"Content de te revoir !"}</h1>
      <p className="mt-4 mb-8 text-blue-100">{first?"Découvre ton programme et commence par l’introduction.":"Ton programme t’attend. On reprend ? "}</p>
      <button onClick={()=>router.replace("/programme")} className="bg-blue-600 hover:bg-blue-500 px-6 py-3 rounded-xl font-semibold">{first?"Découvrir le programme":"Retrouver mon programme"} →</button>
    </section>}
  </main>
}
