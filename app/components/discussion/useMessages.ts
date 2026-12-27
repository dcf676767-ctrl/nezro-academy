import {useLecture} from "../../lib/badges";
import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";
import { ADMIN_ID, Id, Message, Profil, ajouter, auteur, visible } from "./model";

const PAGE = 100;
export function useMessages(moi: string, autre: string | undefined, signaler: (s: string) => void) {
  const table = autre ? "messages" : "community_messages";
  const [messages, modifier] = useState<Message[]>([]);
  const [profils, definir] = useState<Record<string, Profil>>({});
  const [pret, termine] = useState(false);
  const [anciens, suite] = useState(false);
  const [attente, patienter] = useState(false);
  const [essai, reessayer] = useState(0);
  useLecture(moi,autre ? "chat:"+autre : "communaute",messages);
  const charge = useRef(false);

  useEffect(() => {
    let fini = false;
    let version = 0;
    async function lire() {
      const debut = ++version;
      const requete = supabase.from(table).select("*");
      if (autre) requete.or(`and(sender_id.eq.${moi},receiver_id.eq.${autre}),and(sender_id.eq.${autre},receiver_id.eq.${moi})`);
      const { data, error } = await requete.order("created_at", { ascending:false }).order("id", { ascending:false }).limit(PAGE);
      if (fini || version !== debut) return;
      if (error || !data) { signaler("Impossible de charger la discussion."); return; }
      const page = data.filter(m => visible(m, moi, autre)).reverse();
      const premierChargement = !charge.current;
      if (premierChargement) suite(page.length === PAGE);
      modifier(liste => {
        if (premierChargement || page.length < PAGE) return page;
        const index = liste.findIndex(m => m.id === page[0].id);
        return index > 0 ? [...liste.slice(0,index), ...page] : page;
      });
      charge.current = true;
      termine(true);
    }
    const canal = supabase.channel("fil-" + crypto.randomUUID())
      .on("postgres_changes", { event: "INSERT", schema: "public", table }, ({new: ligne}) => {
        const m = ligne as Message;
        if (fini || !visible(m, moi, autre)) return;
        ++version;
        if (!charge.current) void lire();
        else modifier(liste => ajouter(liste, m));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table }, ({old}) => {
        if (fini) return;
        modifier(liste => liste.some(m => m.id === old.id) ? liste.filter(m => m.id !== old.id) : liste);
      })
      .subscribe(etat => { if (!fini && etat === "SUBSCRIBED") void lire(); });
    void lire();
    const retour = () => { if (!document.hidden) void lire(); };
    document.addEventListener("visibilitychange", retour);
    return () => {
      fini = true;
      document.removeEventListener("visibilitychange", retour);
      void supabase.removeChannel(canal);
    };
  }, [moi, autre, table, signaler, essai]);

  useEffect(() => {
    const ids = [...new Set(messages.map(auteur))].filter(id => !profils[id]);
    if (!ids.length) return;
    let fini = false;
    async function charger() {
      const nouveaux: Record<string, Profil> = {};
      for (let i=0; i<ids.length; i+=100) {
        const lot = ids.slice(i, i+100);
        const { data } = await supabase.from("profiles").select("id,nom,avatar_url").in("id", lot);
        if (fini || !data) return;
        for (const id of lot) nouveaux[id] = {id, nom:null, avatar_url:null};
        for (const p of data) nouveaux[p.id] = p;
      }
      definir(p => ({ ...p, ...nouveaux }));
    }
    void charger();
    return () => { fini = true; };
  }, [messages, profils]);

  async function precedent(avantAjout: () => void) {
    const m = messages[0];
    if (!m || attente) return;
    patienter(true);
    try {
      const requete = supabase.from(table).select("*");
      if (autre) requete.or(`and(sender_id.eq.${moi},receiver_id.eq.${autre}),and(sender_id.eq.${autre},receiver_id.eq.${moi})`);
      const { data, error } = await requete.or(`created_at.lt.${m.created_at},and(created_at.eq.${m.created_at},id.lt.${m.id})`)
        .order("created_at", {ascending:false}).order("id", {ascending:false}).limit(PAGE);
      if (error || !data) throw error;
      const precedents = data.filter(x => visible(x,moi,autre)).reverse();
      avantAjout();
      suite(precedents.length === PAGE);
      modifier(l => [...precedents, ...l]);
    } catch { signaler("Impossible de charger les messages précédents."); }
    finally { patienter(false); }
  }

  async function envoyer(texte: string, fichier?: File) {
    let image_url: string | undefined;
    let video_path: string | undefined;
    if (fichier?.type.startsWith("video/")) {
      const ext = new Map([["video/mp4","mp4"],["video/webm","webm"],["video/quicktime","mov"]]).get(fichier.type);
      if (!ext || fichier.size > 25*1024*1024) throw Error("Vidéo incompatible");
      video_path = [moi, autre || "community", crypto.randomUUID()+"."+ext].join("/");
      const { error } = await supabase.storage.from("nezro-videos").upload(video_path, fichier, {contentType:fichier.type});
      if (error) throw error;
    } else if (fichier) {
      if (!fichier.type.startsWith("image/")) throw Error("Image requise");
      const stockage = supabase.storage.from("chat-images");
      const suffixe = fichier.name.split(".").pop()?.toLowerCase();
      const chemin = (autre ? "chat/" : "community/") + crypto.randomUUID()
        + (suffixe && /^[a-z0-9]{1,6}$/.test(suffixe) ? "." + suffixe : "");
      const { error } = await stockage.upload(chemin, fichier);
      if (error) throw error;
      image_url = stockage.getPublicUrl(chemin).data.publicUrl;
    }
    const acteurs = autre ? { sender_id:moi, receiver_id:autre } : { user_id:moi };
    const { data, error } = await supabase.from(table).insert({ ...acteurs, content:texte, image_url, video_path }).select("*").single();
    if (error || !data) {
      if (error?.code && video_path) await supabase.storage.from("nezro-videos").remove([video_path]);
      throw error;
    }
    modifier(l => ajouter(l, data));
  }

  async function retirer(id: Id) {
    const cible = messages.find(m => m.id === id);
    if (!cible || (moi !== ADMIN_ID && (!autre || auteur(cible) !== moi))) return;
    const { data, error } = await supabase.from(table).delete().eq("id",id).select("id");
    if (error || !data?.length) { signaler("Ce message n’a pas pu être supprimé."); return; }
    modifier(l => l.filter(m => m.id !== id));
    if (cible.video_path && (!autre || auteur(cible) === moi)) {
      const res = await supabase.storage.from("nezro-videos").remove([cible.video_path]);
      if (res.error || !res.data?.length) signaler("Message retiré. Suppression du fichier à vérifier.");
    }
  }

  return { messages, profils, pret, anciens, attente, precedent, envoyer, retirer, recharger: () => reessayer(x=>x+1) };
}
