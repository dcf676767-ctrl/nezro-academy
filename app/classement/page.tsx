"use client";
import Entete from "../components/Entete";
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import { TOTAL_CHAPITRES } from "../lib/modulesData";
export default function Classement() {
  const [classement, setClassement] = useState<any[]>([]);
  useEffect(() => {
    const load = async () => {
      const { data: profiles } = await supabase.from("profiles").select("id,nom,avatar_url").eq("statut","accepte");
      if (!profiles) return;
      const { data: prog } = await supabase.from("progression").select("user_id").eq("completed",true);
      if (!prog) return;
      const scores = profiles.map(p => ({
        ...p,
        completed: prog.filter((x:any) => x.user_id === p.id).length,
        pct: Math.min(100, Math.round((prog.filter((x:any) => x.user_id === p.id).length / TOTAL_CHAPITRES) * 100))
      })).sort((a,b) => b.completed - a.completed).slice(0, 30);
      setClassement(scores);
    };
    load();
  }, []);
  const medals = ["🥇","🥈","🥉"];
  return (
    <div className="yma-page-mobile flex fixed inset-x-0 top-0 h-dvh overflow-hidden bg-transparent text-white">
      <main className="flex-1 md:ml-64 nz-page nz-document module-enter-page">
        <header className="nz-entete"><Entete titre="Classement">Les membres les plus avancés</Entete></header>
        <div className="nz-contenu" tabIndex={0} role="region" aria-label="Contenu du classement">

        <div className="flex flex-col gap-3 max-w-2xl">
          {classement.map((m,i) => (
            <div key={m.id} className={`flex items-center gap-4 max-md:gap-2 bg-gray-900 border rounded-2xl p-4 transition-all ${i===0?"border-yellow-500":i===1?"border-gray-400":i===2?"border-orange-400":"border-gray-800"}`}>
              <span className="text-2xl w-8 text-center">{medals[i]||`${i+1}`}</span>
              <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center overflow-hidden flex-shrink-0">
                {m.avatar_url ? <img src={m.avatar_url} className="w-10 h-10 object-cover rounded-full" alt="avatar" /> : <span className="text-white font-bold">{m.nom?.[0]?.toUpperCase()||"?"}</span>}
              </div>
              <div className="flex-1 max-md:min-w-0">
                <p className="font-semibold text-white mb-1">{m.nom||"Membre"}</p>
                <div className="w-full bg-gray-800 rounded-full h-1.5">
                  <div className="h-1.5 rounded-full transition-all" style={{width:`${Math.min(m.pct,100)}%`, background:m.pct>=100?"#22c55e":m.pct>=50?"#f97316":"#ef4444"}} />
                </div>
              </div>
              <div className="text-blue-400 font-bold text-lg max-md:shrink-0">{m.pct}%</div>
            </div>
          ))}
        </div>
        </div>
      </main>
    </div>
  );
}
