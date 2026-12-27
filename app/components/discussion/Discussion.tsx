import { supabase } from "../../lib/supabase";
import { useFilMobile } from "../../lib/useFilMobile";
import { lireGif, GifMessage } from "./Gifs";
import { Video } from "./Video";
import Entete from "../Entete";
import { useEffect, useLayoutEffect, useRef, useState, Fragment, type PointerEvent } from "react";
import VisionneusePhoto from "../VisionneusePhoto";
import { ADMIN_ID, Id, Profil, auteur, nom, participants, reactions, heure, jour } from "./model";
import { useReactions } from "./useReactions";
import { useMessages } from "./useMessages";
import { Composition } from "./Composition";
import { Icone } from "./Icone";
import { Panneau, Ancre } from "./Panneau";
import { Sticker, stickers } from "./Stickers";
import "./discussion.css";

export function Avatar({profil}: {profil?: Profil}) {
  const [erreur, echec] = useState("");
  const url = profil?.avatar_url;
  return <span aria-hidden="true" className="nz-avatar">
    {url && erreur !== url ? <img src={url} alt="" onError={()=>echec(url)}/> : Array.from(nom(profil))[0].toUpperCase()}
  </span>;
}

type Carte = Profil & {created_at:string|null};
function Fiche({id,moi}:{id:string;moi:string}){
  const [membre,afficher]=useState<Carte|null>(null);
  const [erreur,echec]=useState(false);
  const [essai,relire]=useState(0);
  useEffect(()=>{
    let actif=true;
    async function lire(){
      const {data,error}=await supabase.from("profiles")
        .select("id,nom,avatar_url,created_at").eq("id",id).eq("statut","accepte").maybeSingle();
      if(error || !data)throw Error();
      if(actif)afficher(data);
    }
    void lire().catch(()=>{if(actif)echec(true)});
    return ()=>{actif=false};
  },[id,essai]);
  if(erreur)return <div className="nz-choix"><button type="button" onClick={()=>{echec(false);relire(x=>x+1)}}>Profil indisponible · Réessayer</button></div>;
  if(!membre)return <p className="nz-info" role="status">Chargement du profil…</p>;
  const date=membre.created_at?.slice(0,10);
  return <div className="nz-fiche">
    <Avatar profil={membre}/>
    <h2>{nom(membre)}</h2>
    <p>{id===ADMIN_ID?"Admin":"Membre"}{id===moi?" · Toi":""}</p>
    {date && Number.isFinite(Date.parse(date)) && <div>
      Membre depuis le <time dateTime={date}>{new Date(date).toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})}</time>
    </div>}
  </div>;
}

type Menu = {cible:Ancre;fiche:string} | { cible: Ancre; id: Id; confirmation?: boolean } | { cible: Ancre; participants: true };
type Props = { moi:string; autre?:Profil; retour?:()=>void };

export default function Discussion({moi, autre, retour}: Props) {
  const [alerte, signaler] = useState("");
  const [photo, agrandir] = useState("");
  const [menu, ouvrir] = useState<Menu | null>(null);
  const { messages, profils, pret, anciens, attente, precedent, envoyer, retirer, recharger } = useMessages(moi, autre?.id, signaler);
  const { groupes, basculer } = useReactions(messages, moi, !!autre, signaler);
  const {listeRef, suivreLeBas, contenu, position} = useFilMobile(messages, autre?.id);
  const decalage = useRef<number | null>(null);
  const [remonte, fleche] = useState(false);
  const appui = useRef<{x:number;y:number;timer:number} | null>(null);
  const ignoreClic = useRef(false);
  const membres = participants(messages);
  const cible = menu && "id" in menu ? messages.find(m=>m.id===menu.id) : null;

  useLayoutEffect(() => {
    const liste = listeRef.current!;
    if (decalage.current !== null) {
      liste.scrollTop = liste.scrollHeight - decalage.current;
      decalage.current = null;
    }
  }, [messages, listeRef, suivreLeBas]);

  useEffect(() => {
    if (!alerte || !pret) return;
    const t = setTimeout(()=>signaler(""), 5000);
    return () => clearTimeout(t);
  }, [alerte,pret]);

  function annuler() {
    if (appui.current) window.clearTimeout(appui.current.timer);
    appui.current = null;
  }
  useEffect(()=>annuler, []);
  function maintenir(e: PointerEvent<HTMLElement>, id: Id) {
    annuler();
    ignoreClic.current = false;
    if (e.pointerType === "mouse" || !e.isPrimary || (e.target as Element).closest("video,button:not(.nz-photo)")) return;
    const cible = e.currentTarget.getBoundingClientRect();
    appui.current = { x:e.clientX, y:e.clientY, timer:window.setTimeout(()=>{
      ignoreClic.current = true;
      ouvrir({id,cible});
    },480) };
  }
  function profilBouton(id:string,personne?:Profil){
    return {
      type:"button" as const,
      "aria-haspopup":"dialog" as const,
      "aria-label":"Voir le profil de "+nom(personne),
      onClick:(e:React.MouseEvent<HTMLButtonElement>)=>ouvrir({fiche:id,cible:e.currentTarget.getBoundingClientRect()})
    };
  }
  function bas() {
    suivreLeBas.current = true;
    const liste = listeRef.current!;
    liste.scrollTop = liste.scrollHeight;
    fleche(false);
  }

  return <section className="nz-fil" aria-label={autre ? "Chat privé" : "Communauté"}>
    <header className="nz-entete">
      {autre ? <>
        {retour && <button className="nz-outil nz-retour" aria-label="Retour aux conversations" onClick={retour}><Icone type="retour"/></button>}
        <button className="nz-portrait" {...profilBouton(autre.id,autre)}><Avatar profil={autre}/></button>
        <div className="nz-identite"><h1><button className="nz-nom" {...profilBouton(autre.id,autre)}>{nom(autre)}</button></h1><p><span aria-hidden="true">💬</span> Chat privé</p></div>
      </> : <>
        <Entete titre="Communauté">Nezro Academy</Entete>
        <button className="nz-participants" onClick={e=>ouvrir({participants:true, cible:e.currentTarget.getBoundingClientRect()})}
          aria-haspopup="dialog" aria-label={`Participants récents (${membres.length})`} title="Participants récents">
          <span className="nz-pile">{membres.slice(0,3).map(id=><Avatar key={id} profil={profils[id]}/>)}</span>
          <Icone type="groupe" taille={18}/>{membres.length}<Icone type="bas" taille={14}/>
        </button>
      </>}
    </header>
    <div className="nz-corps">
      <div className="yma-fil-mobile nz-scroll" ref={listeRef} tabIndex={0} aria-label="Messages"
        onScroll={e=>{
          annuler();
          const l = e.currentTarget;
          if (!l.clientHeight) return;
          const distance = l.scrollHeight - l.scrollTop - l.clientHeight;
          position();
          fleche(distance > 180);
        }}>
        <div className="nz-liste" ref={contenu}>
          {anciens && <button className="nz-avant" disabled={attente} onClick={()=>void precedent(()=>{
            const l = listeRef.current!;
            suivreLeBas.current = false;
            decalage.current = l.scrollHeight - l.scrollTop;
          })}>{attente ? "Chargement…" : "Voir les messages précédents"}</button>}
          {!pret && !alerte && <p className="nz-vide" role="status">Chargement…</p>}
          {pret && !messages.length && <div className="nz-vide">
            <Icone type={autre ? "prive" : "salon"} taille={32}/>
            <strong>{autre ? nom(autre) : "Communauté"}</strong>
            <p>Envoie le premier message.</p>
          </div>}
          {messages.map((m,i)=>{
            const id = auteur(m);
            const profil = profils[id];
            const precedent = messages[i-1];
            const date = jour(m.created_at);
            const nouveauJour = !precedent || jour(precedent.created_at) !== date;
            const gif = lireGif(m.content);
            const suite = !gif && !m.image_url && !m.video_path && !nouveauJour && auteur(precedent) === id && Date.parse(m.created_at)-Date.parse(precedent.created_at)<180000;
            const sticker = stickers.find(s=>s.code === m.content);
            const groupe = groupes.get(m.id);
            return <Fragment key={m.id}>
              {nouveauJour && <div className="nz-date">{date}</div>}
              <article className={"nz-message" + (suite ? " nz-suite" : "")}
                onPointerDown={e=>maintenir(e, m.id)} onPointerUp={annuler} onPointerCancel={annuler}
                onPointerMove={e=>{
                  const a = appui.current;
                  if (a && Math.hypot(a.x - e.clientX, a.y - e.clientY)>9) annuler();
                }}
                onContextMenu={e=>{ if (appui.current || ignoreClic.current) e.preventDefault(); }}
                onClickCapture={e=>{ if (ignoreClic.current && e.detail) { ignoreClic.current=false; e.preventDefault(); e.stopPropagation(); } }}>
                {suite ? <time className="nz-petite-heure" dateTime={m.created_at}>{heure(m.created_at)}</time> : <button className="nz-portrait" {...profilBouton(id,profil)}><Avatar profil={profil}/></button>}
                <div className="nz-texte">
                  {!suite && <div className="nz-auteur">
                    <strong className={id===moi ? "nz-moi" : ""}><button className="nz-nom" {...profilBouton(id,profil)}>{nom(profil)}</button></strong>
                    {id === ADMIN_ID && <span>Admin</span>}
                    <time dateTime={m.created_at}>{heure(m.created_at)}</time>
                  </div>}
                  {m.video_path && <Video chemin={m.video_path}/>}
                  {m.image_url && <button className="nz-photo" aria-haspopup="dialog" aria-label="Agrandir la photo" onClick={()=>agrandir(m.image_url!)}>
                    <img alt="" src={m.image_url} draggable={false}/>
                  </button>}
                  {gif ? <GifMessage key={gif} slug={gif} agrandir={agrandir}/> : sticker ? <Sticker item={sticker}/> : m.content && <p>{m.content}</p>}
                  {groupe && <div className="nz-compteurs">
                    {[...groupe].map(([emoji, utilisateurs])=>{
                      const moiAussi = utilisateurs.has(moi);
                      const noms = [...utilisateurs].map(uid=>uid===moi ? "Toi" : nom(profils[uid])).slice(0,8).join(", ");
                      return <button type="button" key={emoji} aria-pressed={moiAussi} title={noms}
                        aria-label={`${emoji} · ${utilisateurs.size} · ${moiAussi ? "Retirer" : "Ajouter"} ma réaction`}
                        onClick={()=>void basculer(m.id,emoji)}><span>{emoji}</span>{utilisateurs.size}</button>;
                    })}
                  </div>}
                </div>
                <div className="nz-actions">
                <button className="nz-outil nz-reagir" title="Réagir et plus" aria-label="Réagir et plus" aria-haspopup="dialog"
                  onClick={e=>ouvrir({id:m.id,cible:e.currentTarget.getBoundingClientRect()})}><Icone type="reagir" taille={19}/></button>
                  {(moi===ADMIN_ID || (autre && id===moi)) &&
                    <button className="nz-outil nz-supprimer" title="Supprimer le message" aria-label="Supprimer le message" aria-haspopup="dialog"
                      onClick={e=>ouvrir({id:m.id,confirmation:true,cible:e.currentTarget.getBoundingClientRect()})}>
                      <Icone type="poubelle" taille={18}/>
                    </button>}
                </div>
              </article>
            </Fragment>;
          })}
        </div>
      </div>
      {remonte && <button className="nz-bas" onClick={bas} aria-label="Revenir en bas"><Icone type="bas"/></button>}
    </div>
    {alerte && <div className="nz-erreur" role="alert">{alerte}
      {!pret ? <button onClick={()=>{signaler(""); recharger();}}>Réessayer</button> :
        <button onClick={()=>signaler("")} aria-label="Fermer"><Icone type="fermer" taille={16}/></button>}
    </div>}
    <Composition prive={!!autre} signaler={signaler} envoyer={async (texte, fichier)=>{
      await envoyer(texte,fichier);
      suivreLeBas.current = true;
      requestAnimationFrame(()=>{ if (listeRef.current) bas(); });
    }}/>
    {menu && "fiche" in menu && <Panneau titre="Profil" cible={menu.cible} fermer={()=>ouvrir(null)}>
      <Fiche key={menu.fiche} id={menu.fiche} moi={moi}/>
    </Panneau>}
    {menu && "participants" in menu && <Panneau titre="Participants récents" cible={menu.cible} fermer={()=>ouvrir(null)}>
      <p className="nz-info">{membres.length ? "Du plus récent au plus ancien" : "Personne n’a encore écrit ici."}</p>
      <ul className="nz-membres">{membres.map(id=><li key={id}><button className="nz-ligne-profil" {...profilBouton(id,profils[id])}><Avatar profil={profils[id]}/>
        <strong>{nom(profils[id])}</strong>{id===moi && <small>Toi</small>}</button></li>)}</ul>
    </Panneau>}
    {menu && "id" in menu && cible && <Panneau titre={menu.confirmation ? "Supprimer ce message ?" : "Réagir"} cible={menu.cible} fermer={()=>ouvrir(null)}>
      {menu.confirmation ? <div className="nz-choix">
        <button onClick={()=>ouvrir(null)}>Annuler</button>
        <button className="nz-danger" onClick={()=>{ouvrir(null);void retirer(cible.id);}}>Supprimer</button>
      </div> : <>
        <div className="nz-emojis">{reactions.map(e=>
          <button key={e} type="button" aria-pressed={!!groupes.get(cible.id)?.get(e)?.has(moi)}
            aria-label={"Réagir avec " + e} onClick={()=>{ouvrir(null);void basculer(cible.id,e);}}>{e}</button>
        )}</div>
        {(moi===ADMIN_ID || (autre && auteur(cible)===moi)) &&
          <button className="nz-danger" onClick={()=>ouvrir({...menu, confirmation:true})}><Icone type="poubelle" taille={16}/>Supprimer le message</button>}
      </>}
    </Panneau>}
    {photo && <VisionneusePhoto src={photo} onClose={()=>agrandir("")}/>}
  </section>;
}
