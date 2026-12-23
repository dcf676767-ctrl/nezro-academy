import { useEffect, useRef, useState } from "react";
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
  if(texte?.startsWith("[KLIPY2:") && texte.endsWith("]") && texte.length<8192) {
    try {
      const g = JSON.parse(texte.slice(8,-1));
      if(typeof g.slug==="string" && slugOK.test(g.slug) && typeof g.url==="string" &&
         /^https:\/\/([a-z0-9-]+\.)*klipy\.com\//i.test(g.url) && typeof g.title==="string")
        return texte;
    } catch { return; }
  }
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
  if(!r.ok) throw Error(String(r.status));
  const result = await r.json();
  if(type==="items" && Array.isArray(result?.data)) return {data:result.data as Gif[],has_next:false};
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
  const [erreur,signaler]=useState("");
  const grille=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const el=grille.current;
    if(!el) return;
    const vue=new IntersectionObserver(entries=>{
      for(const entree of entries){
        const img=entree.target as HTMLImageElement;
        const url=img.dataset.apercu;
        if(!url) continue;
        if(entree.isIntersecting){
          if(!img.hasAttribute("src")) img.src=url;
        } else {
          img.removeAttribute("src");
        }
      }
    },{root:el.parentElement,rootMargin:"140px 0px"});
    el.querySelectorAll("img[data-apercu]").forEach(img=>vue.observe(img));
    return ()=>vue.disconnect();
  },[lot]);
  const [essai,retenter]=useState(0);
  const fin=useRef<HTMLDivElement>(null);
  const [chargement,attendre]=useState(true);
  function aller(mot:string) {
    if(mot===q && !erreur) {
      grille.current?.parentElement?.scrollTo(0,0);
      return;
    }
    attendre(true);
    afficher(null); signaler(""); rechercher(mot); paginer(1); retenter(v=>v+1);
  }
  useEffect(()=>{
    const abort = new AbortController();
    const delai=setTimeout(()=>{
      abort.abort();
      signaler("KLIPY met trop de temps à répondre");
    },10000);
    charger("search",{q,format_filter:"webp,gif",locale:"fr",customer_id:identifiant(),per_page:"24",page:String(page),content_filter:"high"},abort.signal)
      .then(data=>{ if(!abort.signal.aborted) {
        afficher(prev=>({
          data:page===1 ? data.data : [...(prev?.data || []),...data.data],
          has_next:Boolean(data.has_next && data.data.length)
        }));
        attendre(false);
      } })
      .catch(e=>{if(!abort.signal.aborted) signaler(e.message==="429" ? "Limite KLIPY atteinte, réessaie plus tard" : "GIFs indisponibles");})
      .finally(()=>clearTimeout(delai));
    return ()=>{clearTimeout(delai);abort.abort();};
  },[q,page,essai]);
  useEffect(()=>{
    if(chargement || erreur || !lot?.has_next || !fin.current) return;
    let actif=true;
    const vue=new IntersectionObserver(([entree])=>{
      if(!actif || !entree.isIntersecting) return;
      actif=false;
      vue.disconnect();
      attendre(true);
      paginer(n=>n+1);
    },{root:fin.current.parentElement,rootMargin:"0px 0px 320px"});
    vue.observe(fin.current);
    return ()=>{actif=false;vue.disconnect();};
  },[lot,chargement,erreur]);
  async function envoyer(g:Gif) {
    if(!slugOK.test(g.slug)) return;
    const url=media(g);
    if(!url) return;
    const code="[KLIPY2:"+JSON.stringify({slug:g.slug,url,title:g.title||"GIF",username:g.username,source:g.source})+"]";
    if(await choisir(code.length<8192 ? code : "[KLIPY:"+g.slug+"]")) {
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
    {lot && <>
        {!lot.data.length && <p>Aucun résultat. Essaie un autre mot.</p>}
        <div ref={grille} className="nz-gif-grid">{lot.data.map((g,i)=>
          <button key={g.slug+i} disabled={!media(g,true)||!slugOK.test(g.slug)} aria-label={"Envoyer "+g.title} onClick={()=>void envoyer(g)}>
            <img data-apercu={media(g,true)} alt={g.title} decoding="async" onError={e=>{
              const img=e.currentTarget;
              if(!img.hasAttribute("src")) return;
              const repli=media(g);
              if(repli && img.getAttribute("src")!==repli) img.src=repli;
            }} referrerPolicy="no-referrer"/><Credit g={g}/>
          </button>)}</div>
      </>}
    {erreur ? <button className="nz-avant" onClick={()=>{signaler("");retenter(v=>v+1);}}>{erreur} · Réessayer</button> :
      chargement ? <p role="status">Chargement…</p> :
      lot?.has_next && <div ref={fin} aria-hidden="true" style={{height:2}}/>}
  </Panneau>;
}

export function GifMessage({slug:code,agrandir}:{slug:string;agrandir:(url:string)=>void}) {
  const direct=code.startsWith("[KLIPY2:") ? JSON.parse(code.slice(8,-1)) : null;
  const slug:string=direct?.slug || code;
  const [gif,definir]=useState<Gif|null|undefined>(()=>direct ? {...direct,file:{md:{webp:{url:direct.url}}}} : undefined);
  const [essai,retenter]=useState(0);
  useEffect(()=>{
    if(!actif || !slugOK.test(slug) || (code!==slug && !essai)) return;
    definir(undefined);
    const abort=new AbortController();
    async function retrouver() {
      const trouver=(liste:Gif[])=>liste.find(g=>g.slug===slug && media(g));
      const items=await charger("items",{slugs:slug},abort.signal).catch(()=>null);
      if(abort.signal.aborted) return;
      let choix=trouver(items?.data || []);
      if(!choix) {
        const res=await charger("search",{q:slug.replace(/[-_]/g," "),locale:"fr",customer_id:identifiant(),per_page:"24",page:"1",content_filter:"high"},abort.signal);
        choix=trouver(res.data);
      }
      if(!abort.signal.aborted) definir(choix || null);
    }
    void retrouver().catch(()=>{if(!abort.signal.aborted) definir(null);});
    return ()=>abort.abort();
  },[code,slug,essai]);
  if(!actif) return <small>GIF KLIPY</small>;
  if(gif===undefined) return <small>Chargement du GIF…</small>;
  const src=gif && media(gif);
  if(!gif || !src) return <button onClick={()=>retenter(v=>v+1)}>GIF indisponible · Réessayer</button>;
  return <><button className="nz-photo nz-gif-message" aria-label="Agrandir le GIF" onClick={()=>agrandir(src)}>
    <img onError={()=>essai===0 ? retenter(1) : definir(null)} alt={gif.title} src={src} referrerPolicy="no-referrer" loading="lazy"/>
  </button><Credit g={gif}/></>;
}
