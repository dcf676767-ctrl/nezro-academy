export const ADMIN_ID = "cc055cc7-0c49-44e4-a81b-bd3f7dc74f55";
export type Profil = { id: string; nom: string | null; avatar_url: string | null; role?: string };
export type Id = string | number;
export type Message = {
  id: Id;
  created_at: string;
  content: string | null;
  image_url?: string | null;
  video_path?: string | null;
  sender_id?: string;
  receiver_id?: string;
  user_id?: string;
};
export const auteur = (m: Message) => m.sender_id || m.user_id || "";
export const nom = (p?: Profil) => p?.nom?.trim() || "Membre";
export const reactions = ["🔥","❤️","👏","😂","👍","🎉","🚀","💪","👀","😮","💯","🙏"];
export const emojis = [...reactions, "🤣","😍","🥳","😎","😭","🤯","😅","😊","🤝","🫡","🙌","🫶","✅","💡","📈","🎬","🏆","⭐"];

export function visible(m: Message, moi: string, autre?: string) {
  return autre
    ? (m.sender_id === moi && m.receiver_id === autre) || (m.sender_id === autre && m.receiver_id === moi)
    : Boolean(m.user_id);
}

export function ajouter(liste: Message[], m: Message) {
  if (liste.some(x => x.id === m.id)) return liste;
  const i = liste.findIndex(x => Date.parse(x.created_at) > Date.parse(m.created_at));
  return i === -1 ? [...liste, m] : [...liste.slice(0, i), m, ...liste.slice(i)];
}

export function participants(messages: Message[]) {
  return [...new Set(messages.slice(-100).reverse().map(auteur))];
}

const heureFR = new Intl.DateTimeFormat("fr-FR", { hour:"2-digit", minute:"2-digit" });
const jourFR = new Intl.DateTimeFormat("fr-FR", { day:"numeric", month:"long", year:"numeric" });
export const heure = (iso: string) => heureFR.format(new Date(iso));
export function jour(iso: string) {
  const d = new Date(iso);
  const date = new Date();
  if (date.toDateString() === d.toDateString()) return "Aujourd’hui";
  date.setDate(date.getDate() - 1);
  return date.toDateString() === d.toDateString() ? "Hier" : jourFR.format(d);
}
