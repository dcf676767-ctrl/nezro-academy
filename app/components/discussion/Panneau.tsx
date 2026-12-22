import { ReactNode, useLayoutEffect, useRef } from "react";
import { Icone } from "./Icone";

export type Ancre = Pick<DOMRect, "right" | "top" | "bottom">;

export function Panneau({titre, cible, fermer, children}: {
  titre: string; cible: Ancre; fermer: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dlg = ref.current!;
    const place = () => {
      const gauche = Math.max(12, Math.min(cible.right - dlg.offsetWidth, innerWidth - dlg.offsetWidth - 12));
      const haut = cible.top > dlg.offsetHeight + 20 ? cible.top - dlg.offsetHeight - 8 : cible.bottom + 8;
      dlg.style.setProperty("--x", gauche + "px");
      dlg.style.setProperty("--y", Math.max(12, Math.min(haut, innerHeight - dlg.offsetHeight - 12)) + "px");
    };
    dlg.showModal();
    place();
    const mesure = new ResizeObserver(place);
    mesure.observe(dlg);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
      mesure.disconnect();
      dlg.close();
    };
  }, [cible]);

  return <dialog ref={ref} aria-label={titre} className="nz-pop" onCancel={e=>{ e.preventDefault(); fermer(); }}
    onPointerDown={e=>{
      if (e.target !== e.currentTarget) return;
      const r = e.currentTarget.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fermer();
    }}>
    <div className="nz-pop-titre"><strong>{titre}</strong>
      <button className="nz-outil" type="button" onClick={fermer} aria-label="Fermer"><Icone type="fermer" taille={18}/></button>
    </div>
    {children}
  </dialog>;
}
