import { useEffect, useState } from "react";
import { Panneau, Ancre } from "./Panneau";

const key = process.env.NEXT_PUBLIC_KLIPY_APP_KEY?.trim();
export const actif = Boolean(key);
const api = "https://api.klipy.com/api/v1/" + encodeURIComponent(key || "") + "/gifs/";
const categories = [
  ["TikTok","tiktok memes"],["Fou rire","laughing reaction meme"],["Speed","ishowspeed meme"],
  ["Khaby","khaby lame"],["Choqué","shocked reaction meme"],["Regard","bombastic side eye"],
  ["Bravo","standing ovation meme"],["Pleurs","crying meme"],["Danse","tiktok dance meme"],
  ["Victoire","celebration meme"],["Gênant","awkward reaction"],["Perdu","confused reaction meme"],
  ["Cinéma","absolute cinema"],["Foot","football celebration"],["Respect","respect reaction"],
  ["Singes","thinking monkey"],["Chats","cat meme"],["Chiens","dog meme"]
];
type Files = Record<string,{url:string}>;
type Gif = {slug:string; title:string; file:Record<string, Files>; username?:string; source?:string};
const slugOK = /^[a-zA-Z0-9_-]{1,200}$/;
export function lireGif(texte:string|null) {
  const match = texte?.match(/^\[KLIPY:([a-zA-Z0-9_-]{1,200})\]$/);
  return match?.[1];
}
function media(g:Gif, petit=false) {
  for (const taille of petit ? ["xs","sm","md","hd"] : ["md","hd","sm","xs"]) {
    const f = g.file?.[taille];
    const url = f?.webp?.url || f?.gif?.url;
    if (url && /^https:\/\/([a-z0-9-]+\.)*klipy\.com\//i.test(url)) return url;
  }
}
function identifiant() {
  try {
    const id = localStorage.getItem("nz-gif-id") || crypto.randomUUID();
    localStorage.setItem("nz-gif-id",id);
    return id;
  } catch { return crypto.randomUUID(); }
}
async function charger(type:string, params:Record<string,string>, signal:AbortSignal) {
  const r = await fetch(api + type + "?" + new URLSearchParams(params),{signal,cache:"no-store",referrerPolicy:"no-referrer"});
  if(!r.ok) throw Error();
  const result = await r.json();
  if(!Array.isArray(result?.data?.data)) throw Error();
  return result.data as {data:Gif[];has_next:boolean};
}
function Credit({g}:{g:Gif}) {
  return <small>{[g.username,g.source].filter(v=>typeof v==="string").join(" · ")}</small>;
}
export function Galerie({cible,fermer,choisir}:{cible:Ancre;fermer:()=>void;choisir:(code:string)=>Promise<boolean>}) {
  const [texte,ecrire]=useState("");
  const [q,rechercher]=useState(categories[0][1]);
  const [page,paginer]=useState(1);
  const [lot,afficher]=useState<{data:Gif[];has_next:boolean} | null>(null);
  const [erreur,signaler]=useState(false);
  const [essai,retenter]=useState(0);
  function aller(mot:string,n=1) {
    afficher(null); signaler(false); rechercher(mot); paginer(n); retenter(v=>v+1);
  }
  useEffect(()=>{
    const abort = new AbortController();
    charger("search",{q,locale:"fr",customer_id:identifiant(),per_page:"24",page:String(page),content_filter:"high"},abort.signal)
      .then(data=>{ if(!abort.signal.aborted) afficher(data); })
      .catch(()=>{if(!abort.signal.aborted) signaler(true);});
    return ()=>abort.abort();
  },[q,page,essai]);
  async function envoyer(g:Gif) {
    if(!slugOK.test(g.slug)) return;
    if(await choisir("[KLIPY:"+g.slug+"]")) {
      void fetch(api+"share/"+g.slug,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({customer_id:identifiant(),q}),referrerPolicy:"no-referrer"}).catch(()=>{});
    }
  }
  return <Panneau cible={cible} fermer={fermer} titre="GIFs · Powered by KLIPY">
    <form className="nz-gif-search" onSubmit={e=>{e.preventDefault();aller(texte.trim()||categories[0][1]);}}>
      <input type="search" aria-label="Rechercher un GIF" placeholder="Cherche un mème…" maxLength={80} value={texte} onChange={e=>ecrire(e.target.value)}/>
      <button>OK</button>
    </form>
    <div className="nz-gif-tags">{categories.map(([label,mot])=>
      <button key={mot} aria-pressed={mot===q} onClick={()=>{ecrire("");aller(mot);}}>{label}</button>)}</div>
    {erreur ? <button className="nz-avant" onClick={()=>aller(q,page)}>GIFs indisponibles · Réessayer</button> :
      !lot ? <p role="status">Chargement…</p> : <>
        {!lot.data.length && <p>Aucun résultat. Essaie un autre mot.</p>}
        <div className="nz-gif-grid">{lot.data.map((g,i)=>
          <button key={g.slug+i} disabled={!media(g,true)||!slugOK.test(g.slug)} aria-label={"Envoyer "+g.title} onClick={()=>void envoyer(g)}>
            <img src={media(g,true)} alt={g.title} loading="lazy" referrerPolicy="no-referrer"/><Credit g={g}/>
          </button>)}</div>
        <div className="nz-choix">
          {page>1 && <button onClick={()=>aller(q,page-1)}>Précédents</button>}
          {lot.has_next && <button onClick={()=>aller(q,page+1)}>Voir la suite</button>}
        </div>
      </>}
  </Panneau>;
}

export function GifMessage({slug,agrandir}:{slug:string;agrandir:(url:string)=>void}) {
  const [gif,definir]=useState<Gif|null>();
  const [essai,retenter]=useState(0);
  useEffect(()=>{
    if(!actif || !slugOK.test(slug)) return;
    const abort=new AbortController();
    charger("items",{slugs:slug},abort.signal).then(res=>{
      if(!abort.signal.aborted) definir(res.data.find(g=>g.slug===slug) || null);
    }).catch(()=>{if(!abort.signal.aborted) definir(null);});
    return ()=>abort.abort();
  },[slug,essai]);
  if(!actif) return <small>GIF KLIPY</small>;
  if(gif===undefined) return <small>Chargement du GIF…</small>;
  const src=gif && media(gif);
  if(!gif || !src) return <button onClick={()=>retenter(v=>v+1)}>GIF indisponible · Réessayer</button>;
  return <><button className="nz-photo" aria-label="Agrandir le GIF" onClick={()=>agrandir(src)}>
    <img alt={gif.title} src={src} referrerPolicy="no-referrer" loading="lazy"/>
  </button><small className="nz-info">KLIPY · </small><Credit g={gif}/></>;
}
