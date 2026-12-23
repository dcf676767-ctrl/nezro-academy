import type { ReactNode } from "react";
import "./discussion/discussion.css";

const symboles = {
  Programme: "📚", Dashboard: "📊", Annonces: "📢", Ressources: "🛠️",
  Classement: "🏆", Calendrier: "📅", "Assistant YouTube": "🤖",
  "Chat privé": "💬", Communauté: "🌐",
};

export default function Entete({ titre, children }: { titre: keyof typeof symboles; children: ReactNode }) {
  return <>
    <span className="nz-salon nz-symbole" aria-hidden="true">{symboles[titre]}</span>
    <div className="nz-identite"><h1>{titre}</h1><p>{children}</p></div>
  </>;
}
