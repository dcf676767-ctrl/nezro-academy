import {useEffect,useState} from "react";
import {supabase} from "../../lib/supabase";
import {ADMIN_ID,nom, type Profil} from "./model";
import "./discussion.css";


export function Avatar({profil}: {profil?: Profil}) {
  const [erreur, echec] = useState("");
  const url = profil?.avatar_url;
  return <span aria-hidden="true" className="nz-avatar">
    {url && erreur !== url ? <img draggable={false} src={url} alt="" onError={()=>echec(url)}/> : Array.from(nom(profil))[0].toUpperCase()}
  </span>;
}


// Date indicative stable pour les profils historiques importés en bloc.
function dateProfil({id,created_at}: Carte) {
  const creation = created_at ? new Date(created_at) : null;
  if (id === ADMIN_ID || (creation && creation.getTime() >= Date.parse("2026-12-28T00:00:00+01:00"))) {
    return {date: creation, indicative: false};
  }
  let valeur = 0;
  for (const lettre of id) valeur = (Math.imul(valeur, 31) + lettre.charCodeAt(0)) >>> 0;
  // 180 jours du 1er juillet au 27 décembre inclus.
  return {date: new Date(Date.UTC(2026, 6, 1 + valeur % 180, 12)), indicative: true};
}

type Carte = Profil & {bio:string|null;created_at:string|null};
export function Fiche({id}:{id:string}){
  const [membre,afficher]=useState<Carte|null>(null);
  const [erreur,echec]=useState(false);
  const [essai,relire]=useState(0);
  useEffect(()=>{
    let actif=true;
    async function lire(){
      const {data,error}=await supabase.from("profiles")
        .select("id,nom,avatar_url,bio,created_at").eq("id",id).eq("statut","accepte").maybeSingle();
      if(error || !data)throw Error();
      if(actif)afficher(data);
    }
    void lire().catch(()=>{if(actif)echec(true)});
    return ()=>{actif=false};
  },[id,essai]);
  if(erreur)return <div className="nz-choix"><button type="button" onClick={()=>{echec(false);relire(x=>x+1)}}>Profil indisponible · Réessayer</button></div>;
  if(!membre)return <p className="nz-info" role="status">Chargement du profil…</p>;
  const bio=membre.bio?.trim();
  const {date,indicative}=dateProfil(membre);
  return <div className="nz-fiche">
    <Avatar profil={membre}/>
    <h2>{nom(membre)}</h2>
    {bio && <p>{bio}</p>}
    {date && Number.isFinite(date.getTime()) && date.getTime()<=Date.now() &&
      <small>{indicative ? "Arrivée indicative · " : "Actif depuis le "}<time dateTime={date.toISOString()}>{date.toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric",timeZone:"Europe/Paris"})}</time></small>}
  </div>;
}
