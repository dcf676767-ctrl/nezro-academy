import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";
import { Id, Message, reactions } from "./model";

export type Reaction = { id: string; message_id: Id; user_id: string; emoji: string };
export function grouper(lignes: Reaction[]) {
  const groupes = new Map<Id, Map<string, Set<string>>>();
  for (const r of lignes) {
    if (!reactions.includes(r.emoji)) continue;
    const groupe = groupes.get(r.message_id) ?? new Map<string, Set<string>>();
    const membres = groupe.get(r.emoji) ?? new Set<string>();
    membres.add(r.user_id);
    groupe.set(r.emoji, membres);
    groupes.set(r.message_id, groupe);
  }
  return groupes;
}

export function useReactions(messages: Message[], moi: string, prive: boolean, signaler: (s: string) => void) {
  const table = prive ? "message_reactions" : "nezro_community_reactions";
  const [lignes, enregistrer] = useState<Reaction[]>([]);
  const [actif, activer] = useState(false);
  const occupe = useRef(new Set<string>());
  const [revision, relire] = useState(0);
  const serie = useRef(0);

  useEffect(() => {
    let fini = false;
    const ids = messages.map(m => m.id);
    if (!ids.length) return;
    async function lire() {
      const debut = ++serie.current;
      const resultat: Reaction[] = [];
      // Petits lots pour ne pas dépasser la taille d'une URL PostgREST.
      for (let i=0; i<ids.length; i+=100) {
        for (let page=0; ; page++) {
          const { data, error } = await supabase.from(table)
            .select("id,message_id,user_id,emoji").in("message_id", ids.slice(i, i+100))
            .order("id").range(page * 500, page * 500 + 499);
          if (fini || serie.current !== debut) return;
          if (error || !data) {
            signaler("Réactions indisponibles. Réessaie dans un instant.");
            return;
          }
          resultat.push(...data);
          if (data.length < 500) break;
        }
      }
      enregistrer(resultat);
      activer(true);
    }
    void lire();
    return () => { fini = true; };
  }, [messages, table, revision, signaler]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function rafraichir() {
      clearTimeout(timer);
      timer = setTimeout(() => relire(v => v + 1), 180);
    }
    const canal = supabase.channel("reactions-" + crypto.randomUUID())
      .on("postgres_changes", { event: "*", schema: "public", table }, rafraichir)
      .subscribe(etat => { if (etat === "SUBSCRIBED") rafraichir(); });
    window.addEventListener("focus", rafraichir);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", rafraichir);
      void supabase.removeChannel(canal);
    };
  }, [table]);

  const groupes = useMemo(() => grouper(lignes), [lignes]);
  async function basculer(id: Id, emoji: string) {
    if (!actif) { relire(v=>v+1); signaler("Chargement des réactions…"); return; }
    const cle = id + "/" + emoji;
    if (occupe.current.has(cle) || !reactions.includes(emoji) || !messages.some(m => m.id === id)) return;
    occupe.current.add(cle);
    const existe = lignes.find(r => r.message_id === id && r.user_id === moi && r.emoji === emoji);
    try {
      if (existe) {
        const { error } = await supabase.from(table).delete().eq("id", existe.id).eq("user_id", moi);
        if (error) throw error;
        enregistrer(l => l.filter(r => r.id !== existe.id));
      } else {
        const { data, error } = await supabase.from(table)
          .insert({ message_id:id, user_id:moi, emoji }).select("id,message_id,user_id,emoji").single();
        if (error && error.code !== "23505") throw error;
        if (data) enregistrer(l => l.some(r => r.id === data.id) ? l : [...l, data]);
      }
    } catch {
      signaler("Réaction non enregistrée. Réessaie.");
    } finally {
      occupe.current.delete(cle);
      ++serie.current;
      relire(v => v+1);
    }
  }
  return { groupes, basculer };
}
