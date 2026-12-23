import { useLayoutEffect, useState, useRef } from "react";
import { Icone } from "./Icone";
import { Panneau, Ancre } from "./Panneau";
import { emojis } from "./model";
import { stickers, Sticker } from "./Stickers";

type Mode = "Stickers" | "Émojis";
export function Composition({prive, envoyer, signaler}: {
  prive: boolean; envoyer: (texte:string, fichier?:File) => Promise<void>; signaler: (s:string) => void;
}) {
  const [texte, ecrire] = useState("");
  const [enCours, patienter] = useState(false);
  const [menu, ouvrir] = useState<{ cible: Ancre; mode: Mode } | null>(null);
  const zone = useRef<HTMLTextAreaElement>(null);
  const photo = useRef<HTMLInputElement>(null);
  const verrou = useRef(false);

  useLayoutEffect(() => {
    if (!zone.current) return;
    zone.current.style.height = "auto";
    zone.current.style.height = zone.current.scrollHeight + "px";
  }, [texte]);

  function inserer(emoji: string) {
    const t = zone.current!;
    const i = t.selectionStart;
    ecrire(texte.slice(0, i) + emoji + texte.slice(t.selectionEnd));
    ouvrir(null);
    requestAnimationFrame(() => {
      t.focus({preventScroll:true});
      t.setSelectionRange(i + emoji.length, i + emoji.length);
    });
  }

  async function poster(sticker?: string, fichier?: File) {
    if (fichier?.type.startsWith("video/")) {
      if (fichier.size > 25*1024*1024) return signaler("Vidéo trop lourde. Maximum 25 Mo.");
      if (!["video/mp4","video/quicktime","video/webm"].includes(fichier.type)) return signaler("Choisis un MP4, MOV ou WebM.");
    }
    const contenu = fichier ? "" : sticker || texte.trim();
    if ((!contenu && !fichier) || verrou.current) return;
    verrou.current = true;
    ouvrir(null);
    patienter(true);
    try {
      await envoyer(contenu, fichier);
      if (!sticker && !fichier) ecrire(t => t === texte ? "" : t);
    } catch {
      signaler(fichier ? "Fichier non envoyé. Vérifie le fichier et réessaie." : "Envoi impossible. Réessaie.");
    } finally { patienter(false); verrou.current = false; }
  }

  return <div className="nz-compose">
    <div className="nz-champ">
      <input ref={photo} type="file" accept="image/*,video/mp4,video/webm,video/quicktime" hidden onChange={e=>{
        const fichier = e.currentTarget.files?.[0];
        e.currentTarget.value = "";
        if (fichier) void poster(undefined, fichier);
      }}/>
      <button type="button" className="nz-outil" aria-label="Joindre une photo ou une vidéo" title="Joindre une photo ou une vidéo"
        disabled={enCours} onClick={()=>photo.current?.click()}><Icone type="joint" taille={22}/></button>
      <textarea rows={1} aria-label="Écris un message" ref={zone} value={texte} onChange={e=>ecrire(e.target.value)}
        placeholder={enCours ? "Envoi…" : prive ? "Message privé…" : "Écris un message…"}
        onKeyDown={e=>{
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
            e.preventDefault();
            void poster();
          }
        }}/>
      {(["Stickers","Émojis"] as const).map(mode =>
        <button type="button" aria-label={mode} title={mode} key={mode} aria-haspopup="dialog"
          className={"nz-outil" + (mode === "Émojis" ? " nz-smiley" : "")}
          onClick={e=>ouvrir({cible:e.currentTarget.getBoundingClientRect(), mode})}>
          <Icone type={mode === "Stickers" ? "sticker" : "sourire"} taille={22}/>
        </button>
      )}
      <button className="nz-envoi" type="button" aria-label="Envoyer" disabled={enCours || !texte.trim()} onClick={()=>void poster()}>
        <Icone type="envoi"/>
      </button>
    </div>
    {menu && <Panneau titre="Expressions" cible={menu.cible} fermer={()=>ouvrir(null)}>
      <div className="nz-onglets">{(["Stickers","Émojis"] as const).map(mode =>
        <button type="button" key={mode} aria-pressed={menu.mode===mode} onClick={()=>ouvrir({...menu, mode})}>{mode}</button>
      )}</div>
      {menu.mode === "Stickers" ? <><div className="nz-pack">
        {stickers.map(item=><button type="button" key={item.code} aria-label={"Envoyer le sticker " + item.texte}
          disabled={enCours} onClick={()=>void poster(item.code)}><Sticker item={item}/></button>)}
      </div><small className="nz-credit"><a href="/animaux/credits.txt" target="_blank" rel="noopener">Animaux · Google Noto Emoji · CC BY 4.0</a></small></> : <div className="nz-emojis">
        {emojis.map(e=><button type="button" key={e} onClick={()=>inserer(e)} aria-label={"Insérer " + e}>{e}</button>)}
      </div>}
    </Panneau>}
  </div>;
}
