import { useId } from "react";

// Seuls ces messages exacts deviennent des images. Le texte reste lisible
// dans les anciens clients et aucun contenu fourni par le membre n'est exécuté.
const classiques = [
  { texte: "GG !", code: "[Nezro • GG ! 🏆]", couleur: "#3763ff", clair: "#61d9ff", angle: -7 },
  { texte: "ON FIRE", code: "[Nezro • On fire 🔥]", couleur: "#ef313f", clair: "#ffac32", angle: 6 },
  { texte: "MERCI", code: "[Nezro • Merci ❤️]", couleur: "#be329c", clair: "#ff9ccc", angle: -5 },
  { texte: "VALIDÉ", code: "[Nezro • Validé ✅]", couleur: "#048775", clair: "#4df4bd", angle: 5 },
  { texte: "MDR", code: "[Nezro • MDR 😂]", couleur: "#f68324", clair: "#ffe978", angle: -10 },
  { texte: "WOW", code: "[Nezro • Wow 🚀]", couleur: "#6436dc", clair: "#c198ff", angle: 7 },
];
const animaux = [
  ["1f639","Chat mort de rire"], ["1f63b","Chat amoureux"], ["1f640","Chat choqué"],
  ["1f63c","Chat malicieux"], ["1f63f","Chat triste"], ["1f63d","Bisou de chat"],
  ["1f63e","Chat fâché"], ["1f638","Chat ravi"], ["1f63a","Chat souriant"],
  ["1f431","Miaou"], ["1f648","Oups"], ["1f43c","Panda"],
  ["1f438","Grenouille"], ["1f984","Licorne"], ["1f409","Dragon"]
].map(([id,texte])=>({texte,code:"[Nezro • "+texte+"]",src:"/animaux/"+id+".webp"}));
export const stickers = [...animaux, ...classiques];
const etoile = "M0-12 3-4 12-4 5 2 7 11 0 6-7 11-5 2-12-4-3-4Z";
const coeur = "M0 10C-22-3-9-17 0-7 9-17 22-3 0 10Z";
const flamme = "M0 12Q-15 9-9-5L-5 0Q-6-10 2-16C0-5 18 2 6 11Z";

export function Sticker({ item }: {item: typeof stickers[number]}) {
  const id = useId();
  if ("src" in item) return <img className="nz-art" src={item.src} width={160} height={160} alt={item.texte} loading="lazy" draggable={false}/>;
  const i = classiques.indexOf(item);
  const encre = "#141d42";
  return (
    <svg role="img" aria-label={item.texte} width="144" height="136" viewBox="0 0 160 148" className="nz-art">
      <defs>
        <linearGradient id={id} x1="0" x2=".28" y1="0" y2="1">
          <stop stopColor={item.clair}/><stop offset="1" stopColor={item.couleur}/>
        </linearGradient>
      </defs>
      <g transform={`rotate(${item.angle} 80 74)`} strokeLinejoin="round" strokeLinecap="round">
        <path d="M37 102Q22 98 18 88T16 57Q16 45 26 41Q31 22 51 18L56 2 78 13 99 3 107 18Q128 23 134 45Q148 49 145 79Q144 95 125 100L106 114H53Z" stroke="#f8fbff" strokeWidth="9" fill={encre}/>
        <path d="M29 66C24 7 136 7 131 66" fill="none" stroke={item.clair} strokeWidth="6"/>
        <rect x="30" y="33" width="100" height="76" rx="33" fill={`url(#${id})`} stroke={encre} strokeWidth="4"/>
        <path d="M49 44Q60 36 78 38" fill="none" stroke="white" opacity=".58" strokeWidth="4"/>
        <path d="M55 22 52 4 69 14 79 2 89 14 105 5 101 22Z" fill="#ffda59" stroke={encre} strokeWidth="4"/>
        <path d="M76 11 84 15 76 19Z" fill={encre}/>
        {[0,1].map(n => <g key={n} transform={`translate(${n ? 106 : 54} 64)`}>
          <rect x={n ? 20 : -38} y="-12" width="18" height="35" rx="8" fill={item.couleur} stroke={encre} strokeWidth="4"/>
          <path d="M-6 14H5" stroke="#ffaeac" strokeWidth="6"/>
          {i === 0 || i === 1 || i === 2 ? (
            <path d={[etoile, flamme, coeur][i]} fill={i === 2 ? "#ff3256" : "#ffdf43"} stroke={encre} strokeWidth="3"/>
          ) : i === 4 ? (
            <path d={n ? "M5-6-5 0 6 4" : "M-5-6 5 0-6 4"} stroke={encre} strokeWidth="5" fill="none"/>
          ) : i === 5 ? (
            <><ellipse rx="11" ry="14" fill={encre}/><circle cx="-3" cy="-5" r="5" fill="white"/><circle cx="4" cy="5" r="2" fill="white"/></>
          ) : <path d="M-8 2Q0-12 8 2" stroke={encre} strokeWidth="5" fill="none"/>}
        </g>)}
        {i === 3 ? <path d="M68 76 77 84 94 68" stroke="white" strokeWidth="7" fill="none"/> :
          i === 5 ? <ellipse cx="80" cy="81" rx="8" ry="10" fill={encre}/> :
          <><path d="M65 72Q80 76 95 72C92 97 68 97 65 72Z" fill={encre}/><path d="M72 85Q80 80 88 85Q80 93 72 85" fill="#ff819d"/></>}
        <path d="M21 12 24 22 34 25 24 28 21 38 18 28 8 25 18 22ZM135 8l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#ffdc49" stroke="white" strokeWidth="3"/>
      </g>
      <g transform="rotate(-4 80 113)" textAnchor="middle" fontSize={item.texte.length > 4 ? 25 : 34} fontWeight="1000" fontFamily="Arial Black, Arial, sans-serif" fontStyle="italic" strokeLinejoin="round">
        <text x="79" y="128" stroke="#fff" strokeWidth="15" aria-hidden="true">{item.texte}</text>
        <text x="79" y="128" fill="white" stroke={encre} strokeWidth="9" paintOrder="stroke">{item.texte}</text>
      </g>
    </svg>
  );
}
