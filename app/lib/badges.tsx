"use client";
import {createContext,useContext,useEffect,useState} from "react";
import {supabase} from "./supabase";

type Totaux={annonces:number;calendrier:number;communaute:number;prives:Record<string,number>};
const vide:Totaux={annonces:0,calendrier:0,communaute:0,prives:{}};
const Contexte=createContext({...vide,ia:0});
export const useBadges=()=>useContext(Contexte);

export function useLecture(compte:string,rubrique:string,lignes:{created_at?:string}[]){
  const fin=lignes.reduce((max,item)=>item.created_at && item.created_at>max ? item.created_at:max,"");
  useEffect(()=>{
    if(!compte||!fin)return;
    const lire=()=>{
      if(!document.hidden)window.dispatchEvent(new CustomEvent("nz:lecture",{detail:{compte,rubrique,fin}}));
    };
    const initial=setTimeout(lire,0);
    document.addEventListener("visibilitychange",lire);
    return ()=>{clearTimeout(initial);document.removeEventListener("visibilitychange",lire)};
  },[compte,rubrique,fin]);
}

export function Badges({id,children}:{id:string;children:React.ReactNode}){
  const [nb,maj]=useState(vide);
  const [ia,assistant]=useState(0);
  useEffect(()=>{
    let actif=true,occupe=false,demande=false;
    const file=new Map<string,string>();
    async function actualiser(){
      assistant(Number(sessionStorage.getItem("nz:ia:"+id))||0);
      demande=true;
      if(occupe)return;
      occupe=true;
      try{
        while(actif && (demande||file.size)){
          demande=false;
          const [rubrique,fin]=file.entries().next().value||[null,null];
          const {data,error}=await supabase.rpc("nz_badges",{compte:id,rubrique_lue:rubrique,jusqua:fin});
          if(!actif||error||!data)return;
          if(rubrique && file.get(rubrique)===fin)file.delete(rubrique);
          if(!demande&&!file.size)maj(data);
        }
      }catch{ /* Conserver les lectures pour la prochaine tentative. */ }
      finally{occupe=false}
    }
    function lecture(e:Event){
      const {compte,rubrique,fin}=(e as CustomEvent).detail;
      if(compte!==id)return;
      if(fin>(file.get(rubrique)||""))file.set(rubrique,fin);
      void actualiser();
    }
    const retour=()=>{if(!document.hidden)void actualiser()};
    const canal=supabase.channel("badges-"+crypto.randomUUID());
    for(const table of ["messages","community_messages","annonces"]){
      canal.on("postgres_changes",{schema:"public",table,event:"*"},()=>void actualiser());
    }
    canal.subscribe(etat=>{if(etat==="SUBSCRIBED")retour()});
    // Laisser les effets des pages enregistrer les lectures dès le montage.
    window.addEventListener("nz:lecture",lecture);
    window.addEventListener("nz:ia",actualiser);
    document.addEventListener("visibilitychange",retour);
    window.addEventListener("focus",retour);
    const timer=setInterval(retour,10000);
    void actualiser();
    return ()=>{
      actif=false;
      clearInterval(timer);
      window.removeEventListener("nz:lecture",lecture);
      window.removeEventListener("nz:ia",actualiser);
      document.removeEventListener("visibilitychange",retour);
      window.removeEventListener("focus",retour);
      void supabase.removeChannel(canal);
    };
  },[id]);
  return <Contexte.Provider value={{...nb,ia}}>{children}</Contexte.Provider>;
}
