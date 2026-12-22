"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Discussion from "../components/discussion/Discussion";
import { supabase } from "../lib/supabase";

export default function Communaute() {
  const router = useRouter();
  const [moi, connecter] = useState("");
  const [erreur, signaler] = useState(false);

  useEffect(() => {
    let actif = true;
    async function ouvrir() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!actif) return;
      if (!session) { router.replace("/auth"); return; }
      const { data, error } = await supabase.from("profiles").select("statut").eq("id", session.user.id).maybeSingle();
      if (!actif) return;
      if (error) { signaler(true); return; }
      if (data?.statut !== "accepte") { router.replace("/bloque"); return; }
      connecter(session.user.id);
    }
    void ouvrir();
    return () => { actif = false; };
  },[router]);

  return <main className="nz-chat module-enter-page">
    {moi ? <Discussion moi={moi}/> : <div className="nz-vide" role="status">{erreur ?
      <button onClick={()=>window.location.reload()}>Connexion impossible. Réessayer</button> : "Chargement…"}</div>}
  </main>;
}
