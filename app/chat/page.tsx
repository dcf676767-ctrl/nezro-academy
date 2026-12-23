"use client";
import Entete from "../components/Entete";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Discussion, { Avatar } from "../components/discussion/Discussion";
import { ADMIN_ID, nom, Profil } from "../components/discussion/model";
import { Icone } from "../components/discussion/Icone";

function normaliser(valeur:string) {
  return valeur.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
}

export default function Chat() {
  const [moi, connecter] = useState("");
  const [membres, lister] = useState<Profil[]>([]);
  const [recherche, chercher] = useState("");
  const [autre, choisir] = useState<Profil | null>(null);
  const [nonLus, compter] = useState<Record<string,number>>({});
  const [erreur, signaler] = useState(false);
  const admin = moi === ADMIN_ID;

  useEffect(()=>{
    let actif = true;
    async function ouvrir() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!actif) return;
      if (!session) { window.location.replace("/auth"); return; }
      const id = session.user.id;
      const requete = supabase.from("profiles").select("id,nom,avatar_url,role");
      if (id !== ADMIN_ID) requete.eq("id", ADMIN_ID);
      const { data, error } = await requete;
      if (!actif) return;
      if (error || !data || (id!==ADMIN_ID && !data[0])) { signaler(true); return; }
      connecter(id);
      if (id === ADMIN_ID) lister(data.filter(p => p.id !== id));
      else choisir(data[0]);

      const date = new Date().toISOString();
      const vu = await supabase.from("chat_vu").select("derniere_visite").eq("user_id",id).maybeSingle();
      if (!actif || vu.error) return;
      if (id === ADMIN_ID) {
        const { data } = await supabase.from("messages").select("sender_id").eq("receiver_id",id)
          .gt("created_at", vu.data?.derniere_visite || "2000-01-01").lte("created_at",date);
        if (!actif) return;
        const nb: Record<string,number> = {};
        for (const m of data || []) nb[m.sender_id] = (nb[m.sender_id] || 0)+1;
        compter(nb);
      }
      const res = await supabase.from("chat_vu").upsert({ user_id:id, derniere_visite:date }, {onConflict:"user_id"});
      if (!res.error) {
        try { sessionStorage.setItem("badge_chat","0"); } catch {}
        window.dispatchEvent(new Event("badge_chat_update"));
      }
    }
    void ouvrir();
    return () => { actif = false; };
  },[]);

  const visibles = membres.filter(m=>normaliser(nom(m)).includes(normaliser(recherche)))
    .sort((a,b)=>Number(!!nonLus[b.id])-Number(!!nonLus[a.id]));
  return <main className={"nz-chat module-enter-page" + (autre ? " nz-ouvert" : "")}>
    {admin && <section className="nz-contacts" aria-label="Conversations">
      <div className="nz-entete"><Entete titre="Chat privé">{membres.length} membres</Entete></div>
      <label className="nz-recherche"><Icone type="recherche" taille={17}/>
        <input type="search" aria-label="Rechercher un membre" placeholder="Rechercher un membre" value={recherche} onChange={e=>chercher(e.target.value)}/>
      </label>
      <div className="yma-fil-mobile nz-scroll">
        {visibles.map(m=><button type="button" key={m.id} aria-current={autre?.id===m.id} onClick={()=>{
          if (autre?.id===m.id) window.dispatchEvent(new Event("nezro:derniers"));
          choisir(m);
          compter(n=>({...n,[m.id]:0}));
        }}>
          <Avatar profil={m}/><strong>{nom(m)}</strong>
          {nonLus[m.id] > 0 && <span className="nz-badge">{nonLus[m.id]>99 ? "99+" : nonLus[m.id]}</span>}
        </button>)}
        {!visibles.length && <p className="nz-info">Aucun membre trouvé</p>}
      </div>
    </section>}
    {autre ? <Discussion key={autre.id} moi={moi} autre={autre} retour={admin ? ()=>choisir(null) : undefined}/> :
      <div className="nz-vide" role="status">
        <Icone type="prive" taille={30}/>
        {erreur ? <button onClick={()=>window.location.reload()}>Connexion impossible. Réessayer</button> :
          admin ? <><strong>Chat privé</strong><p>Sélectionne un membre pour discuter.</p></> : "Chargement…"}
      </div>}
  </main>;
}
