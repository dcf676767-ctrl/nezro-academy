"use client";
import { ADMIN_ID } from "../components/discussion/model";
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import { useRouter } from "next/navigation";

export default function Admin() {
  const router = useRouter();
  const [membres, setMembres] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [autorise, setAutorise] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState("tous");

  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  async function chargerMembres() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.id !== ADMIN_ID) { router.replace("/programme"); return; }
      setAutorise(true);
      const {data,error} = await supabase.from("profiles").select("id,nom,email,avatar_url,statut").order("created_at",{ascending:false});
      if (error) throw error;
      setMembres(data);
    } catch { setNotice("Chargement impossible. Actualise la page."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void chargerMembres(); }, []);

  async function modifier(m: typeof membres[number], statut: string, action: string) {
    if (busy || m.id === ADMIN_ID || !confirm(action+" "+(m.nom || m.email || "ce membre")+" ?")) return;
    setBusy(m.id);
    setNotice("");
    try {
      const q = supabase.from("profiles").update({statut}).eq("id",m.id);
      const {data,error} = await (m.statut == null ? q.is("statut",null) : q.eq("statut",m.statut)).select("id,statut").single();
      if (error || data?.statut !== statut) throw error;
      setMembres(prev => prev.map(x => x.id===m.id ? {...x,statut} : x));
      setNotice("Modification enregistrée pour "+(m.nom || m.email)+".");
    } catch {
      setNotice("Modification non confirmée. Vérifie le statut avant de réessayer.");
      await chargerMembres();
    } finally { setBusy(""); }
  }

  const filtres = ["tous", "accepte", "en_attente", "refuse", "banni"];
  const membresFiltres = membres.filter(m => {
    const matchRecherche = (m.nom || "").toLowerCase().includes(recherche.toLowerCase()) || (m.email || "").toLowerCase().includes(recherche.toLowerCase());
    const matchFiltre = filtre === "tous" || (m.statut || "en_attente") === filtre;
    return matchRecherche && matchFiltre;
  });

  const badgeStatut = (s: string) => {
    const map: any = {
      accepte: "bg-green-500/20 text-green-400",
      en_attente: "bg-yellow-500/20 text-yellow-400",
      refuse: "bg-red-500/20 text-red-400",
      banni: "bg-purple-500/20 text-purple-400",
    };
    const labels: any = { supprime:"Désactivé", accepte: "✅ Accepté", en_attente: "⏳ En attente", refuse: "❌ Refusé", banni: "⛔ Banni" };
    return <span className={`text-xs font-semibold px-2 py-1 rounded-full ${map[s] || "bg-gray-500/20 text-gray-400"}`}>{labels[s] || s}</span>;
  };

  if (loading) return <div className="min-h-screen bg-gray-950 flex items-center justify-center text-white">Vérification...</div>;
  if (!autorise) return <p role="alert">{notice}</p>;

  return (
    <div className="flex min-h-screen bg-gray-950">
      <main className="flex-1 min-w-0 md:ml-64 p-4 md:p-8 pt-4 md:pt-8 module-enter-page">
        <h1 className="text-2xl sm:text-3xl pr-14 font-bold text-white mb-2">👑 Panel Admin</h1>
        <p className="text-gray-400 mb-6">Nezro Academy — {membres.length} membres au total</p>

        {/* Stats rapides */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total", val: membres.length, color: "text-white", bg: "bg-gray-800" },
            { label: "Acceptés", val: membres.filter(m => m.statut === "accepte").length, color: "text-green-400", bg: "bg-green-500/10" },
            { label: "En attente", val: membres.filter(m => m.statut === "en_attente" || !m.statut).length, color: "text-yellow-400", bg: "bg-yellow-500/10" },
            { label: "Bannis", val: membres.filter(m => m.statut === "banni").length, color: "text-purple-400", bg: "bg-purple-500/10" },
          ].map((s, i) => (
            <div key={i} className={`${s.bg} border border-gray-800 rounded-2xl p-4 text-center`}>
              <p className={`text-2xl font-bold ${s.color}`}>{s.val}</p>
              <p className="text-xs text-gray-400 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Barre de recherche + filtres */}
        <div className="flex gap-3 mb-6 flex-wrap">
          <input value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="🔍 Rechercher un membre..." className="flex-1 min-w-48 bg-gray-900 border border-gray-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500" />
          <div className="flex gap-2 flex-wrap justify-center w-full lg:w-auto">
            {filtres.map(f => (
              <button key={f} onClick={() => setFiltre(f)} className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${filtre === f ? "bg-blue-600 text-white" : "bg-gray-900 border border-gray-700 text-gray-400 hover:text-white"}`}>
                {f === "tous" ? "Tous" : f === "accepte" ? "✅ Acceptés" : f === "en_attente" ? "⏳ Attente" : f === "refuse" ? "❌ Refusés" : "⛔ Bannis"}
              </button>
            ))}
          </div>
        </div>

        {notice && <p role="status" className="sticky top-2 z-10 rounded-xl bg-slate-800 p-3 text-white mb-3">{notice} <button onClick={()=>setNotice("")} aria-label="Fermer">×</button></p>}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-gray-800 flex items-center justify-between">
            <h2 className="font-bold text-white">👥 Membres ({membresFiltres.length})</h2>
          </div>
          {membresFiltres.length === 0 && <p className="p-6 text-gray-400 text-center">Aucun membre trouvé.</p>}
          {membresFiltres.map((m) => (
            <div key={m.id} className={`flex flex-col gap-3 lg:flex-row lg:items-center justify-between p-4 border-b border-gray-800 hover:bg-gray-800/30 transition-colors ${m.statut === "banni" ? "bg-purple-500/5" : ""}`}>
              <div className="flex items-center gap-3 min-w-0 break-all">
                <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center overflow-hidden flex-shrink-0">
                  {m.avatar_url ? <img src={m.avatar_url} className="w-10 h-10 object-cover rounded-full" alt="" /> : <span className="text-white text-sm font-bold">{(m.nom || "?")[0].toUpperCase()}</span>}
                </div>
                <div>
                  <p className="font-semibold text-white">{m.nom || "Sans nom"}</p>
                  <p className="text-xs text-gray-400">{m.email}</p>
                  <div className="mt-1">{badgeStatut(m.statut || "en_attente")}</div>
                </div>
              </div>
              {m.id===ADMIN_ID ? <span className="text-blue-300">Administrateur</span> :
                <div className="flex w-full flex-wrap justify-center gap-2 lg:w-auto lg:justify-end lg:items-center">
                  {busy===m.id && <span className="w-full text-center" role="status">Enregistrement…</span>}
                  {[
                    ...(m.statut==="banni" ? [["accepte","Débannir","bg-blue-600"]] : [
                      ...(m.statut!=="accepte" ? [["accepte","Accepter","bg-emerald-700"]] : []),
                      ...(m.statut!=="refuse" ? [["refuse","Refuser","bg-red-900"]] : []),
                      ["banni","Bannir","bg-purple-800"]
                    ]),
                    ...(m.statut!=="supprime" && m.statut!=="banni" ? [["supprime","Désactiver","bg-slate-700"]] : [])
                  ].map(([value,label,color]) => <button key={value} disabled={!!busy}
                    onClick={()=>modifier(m,value,label==="Débannir"?"Débannir et rétablir l’accès de":label)}
                    className={color+" text-white rounded-xl min-h-11 px-2 py-2 text-xs sm:text-sm sm:px-4 max-lg:flex-1 max-lg:basis-[5.25rem] max-lg:max-w-48 max-[360px]:basis-[40%] font-medium hover:brightness-125 disabled:opacity-50"}>{label}</button>)}
                </div>}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
