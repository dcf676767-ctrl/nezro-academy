"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

type Point = { x: number; y: number };
type Size = { width: number; height: number };
type Stroke = { color: string; points: string };
type View = Point & { zoom: number };

const CENTER = { x: 0, y: 0 };
const RESET = { ...CENTER, zoom: 1 };
const MAX_ZOOM = 8;
const COLORS = [
  ["Rouge", "#ff475d"], ["Jaune", "#ffd43b"], ["Vert", "#38e5a0"],
  ["Bleu", "#43b5ff"], ["Blanc", "#ffffff"],
];
const BUTTON = "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl cursor-pointer text-slate-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blue-400 disabled:opacity-30 disabled:cursor-default disabled:hover:bg-transparent";
const icons = {
  close: "M6 6l12 12M6 18L18 6",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  pen: "M15 5l4 4M3 21l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16z",
  undo: "M9 5l-6 6 6 6M3 11h11a7 7 0 0 1 7 7v1",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7",
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  );
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const clamp = (n: number, max: number) => Math.max(-max, Math.min(n, max));

// Coordinates are relative to the centre of the viewport. Keep the point under
// the cursor (or between two fingers) fixed, without panning beyond the edges.
function transform(view: View, factor: number, from: Point, to: Point, fitted: Size, area: Size): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, view.zoom * factor));
  if (zoom === 1) return RESET;
  const ratio = zoom / view.zoom;
  return {
    zoom,
    x: clamp(to.x + (view.x - from.x) * ratio, Math.max(0, (fitted.width * zoom - area.width) / 2)),
    y: clamp(to.y + (view.y - from.y) * ratio, Math.max(0, (fitted.height * zoom - area.height) / 2)),
  };
}

function relativePoint(element: HTMLElement, event: MouseEvent) {
  const box = element.getBoundingClientRect();
  return { x: event.clientX - box.left - box.width / 2, y: event.clientY - box.top - box.height / 2 };
}

export default function VisionneusePhoto({ src, onClose }: { src: string; onClose: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const touches = useRef(new Map<number, Point>());
  const gesture = useRef<"photo" | "background" | "move" | "draw">("move");
  const start = useRef(CENTER);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [size, setSize] = useState<Size | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState(RESET);
  const [pen, setPen] = useState(false);
  const [color, setColor] = useState(COLORS[0][1]);
  const [lines, setLines] = useState<Stroke[]>([]);

  const dessin = useRef<Stroke | null>(null);
  const [apercu, montrer] = useState<Stroke | null>(null);
  function tracer(trait: Stroke | null) {
    dessin.current = trait;
    montrer(trait);
  }
  function terminer(garderPoint: boolean) {
    const trait = dessin.current;
    if (!trait) return;
    if (garderPoint || trait.points.split(" ").length > 2) {
      setLines(old => [...old, trait]);
    }
    tracer(null);
  }

  const fit = size ? Math.min(area.width / size.width, area.height / size.height, 1) : 0;
  const width = (size?.width ?? 0) * fit;
  const height = (size?.height ?? 0) * fit;
  const ready = width > 0 && height > 0;
  const undo = () => setLines(old => old.slice(0, -1));

  useEffect(() => {
    const dialog = modal.current!;
    const surface = stage.current!;
    dialog.showModal();
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setArea({ width, height });
      setView(RESET);
    });
    observer.observe(surface);
    return () => {
      observer.disconnect();
      dialog.close();
    };
  }, []);

  const change = useCallback((factor: number, from = CENTER, to = from) => {
    if (!width || !height) return;
    setView(prev => transform(prev, factor, from, to, { width, height }, area));
  }, [width, height, area]);

  useEffect(() => {
    const surface = stage.current!;
    function wheel(event: WheelEvent) {
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode ? 16 : 1);
      const factor = Math.exp(-clamp(delta * (event.ctrlKey ? 0.01 : 0.0025), 0.5));
      change(factor, relativePoint(surface, event));
    }
    surface.addEventListener("wheel", wheel, { passive: false });
    return () => surface.removeEventListener("wheel", wheel);
  }, [change]);

  // Store the lines in the photo's own coordinates, never in screen pixels.
  function onPhoto(point: Point) {
    const scale = fit * view.zoom;
    return {
      x: (point.x - view.x + width * view.zoom / 2) / scale,
      y: (point.y - view.y + height * view.zoom / 2) / scale,
    };
  }

  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    const active = touches.current;
    if (!ready || e.button !== 0 || active.size >= 2) return;
    const point = relativePoint(e.currentTarget, e.nativeEvent);
    if (pen) e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    active.set(e.pointerId, point);
    if (active.size === 2) {
      // A pinch can start while the pencil is selected. Discard its first dot.
      if (gesture.current === "draw") terminer(false);
      gesture.current = "move";
      return;
    }
    start.current = point;
    const { x, y } = onPhoto(point);
    if (!size || x < 0 || x > size.width || y < 0 || y > size.height) {
      gesture.current = "background";
    } else if (pen) {
      gesture.current = "draw";
      const p = x.toFixed(2) + "," + y.toFixed(2);
      tracer({ color, points: p + " " + p });
    } else {
      gesture.current = "photo";
    }
  }

  function pointerMove(e: PointerEvent<HTMLDivElement>) {
    const active = touches.current;
    const previous = active.get(e.pointerId);
    if (!previous || !ready) return;
    const next = relativePoint(e.currentTarget, e.nativeEvent);
    active.set(e.pointerId, next);
    if (active.size === 2) {
      const other = Array.from(active.entries()).find(([id]) => id !== e.pointerId)![1];
      const factor = Math.max(1, distance(next, other)) / Math.max(1, distance(previous, other));
      change(factor, midpoint(previous, other), midpoint(next, other));
    } else if (gesture.current === "draw") {
      const { x, y } = onPhoto(next);
      const suffix = " " + x.toFixed(2) + "," + y.toFixed(2);
      const trait = dessin.current;
      if (trait && distance(previous, next) > 0) tracer({...trait, points: trait.points + suffix});
    } else if (gesture.current === "move" || distance(next, start.current) > 5) {
      const from = gesture.current === "move" ? previous : start.current;
      gesture.current = "move";
      change(1, from, next);
    }
  }

  function pointerEnd(e: PointerEvent<HTMLDivElement>) {
    if (!touches.current.delete(e.pointerId)) return;
    if (e.type === "pointerup") {
      if (gesture.current === "background") modal.current?.close();
      if (gesture.current === "photo") {
        if (view.zoom > 1) setView(RESET);
        else change(2, start.current);
      }
    }
    if (gesture.current === "draw") terminer(e.type === "pointerup");
    gesture.current = "move";
  }

  function keyDown(e: KeyboardEvent<HTMLDialogElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (!touches.current.size) undo();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === "+" || e.key === "=") change(1.5);
      if (e.key === "-") change(1 / 1.5);
      if (e.key === "0") setView(RESET);
    }
  }

  return (
    <dialog
      ref={modal}
      aria-label="Aperçu de la photo"
      onKeyDown={keyDown}
      onClose={e => { if (!e.currentTarget.open) onClose(); }}
      className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none flex-col overflow-hidden overscroll-contain bg-[#05070d]/95 p-0 text-white open:flex backdrop:bg-transparent"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-2 sm:px-5"
        onClick={e => { if (e.target === e.currentTarget) modal.current?.close(); }}>
        <div className="flex items-center" role="group" aria-label="Couleur du crayon">
          {pen && COLORS.map(([label, value]) => (
            <button type="button" key={value} title={label} aria-label={label} aria-pressed={color === value}
              onClick={() => setColor(value)} className={BUTTON}>
              <span className={`size-5 rounded-full ${color === value ? "ring-2 ring-white ring-offset-2 ring-offset-slate-950" : ""}`}
                style={{ backgroundColor: value }} />
            </button>
          ))}
          {pen && <span className="ml-3 hidden text-sm text-slate-300 sm:block">Dessins temporaires</span>}
        </div>
        <button type="button" className={BUTTON + " bg-white/10"} title="Fermer (Échap)" aria-label="Fermer"
          onClick={() => modal.current?.close()}><Icon name="close" /></button>
      </div>
      <div ref={stage}
        className="relative flex min-h-0 flex-1 touch-none select-none items-center justify-center overflow-hidden"
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd}
        onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
        onDragStart={e => e.preventDefault()} onContextMenu={e => e.preventDefault()}
        style={{ cursor: pen ? "crosshair" : view.zoom > 1 ? "grab" : "zoom-in" }}
      >
        {!ready && <p role="status" className="absolute text-sm text-slate-300">{failed ? "Photo indisponible" : "Chargement…"}</p>}
        <div className="pointer-events-none relative shrink-0 overflow-hidden rounded-lg"
          style={{ width: width * view.zoom, height: height * view.zoom, transform: `translate(${view.x}px, ${view.y}px)` }}>
          <img src={src} alt="Photo de la conversation" draggable={false} className="block h-full w-full"
            onLoad={e => setSize({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
            onError={() => setFailed(true)} />
          {size && (lines.length > 0 || apercu !== null) && (
            <svg aria-hidden="true" className="absolute inset-0 h-full w-full"
              viewBox={`0 0 ${size.width} ${size.height}`} fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              {(apercu ? [...lines, apercu] : lines).map((line, i) => <polyline key={i} points={line.points} stroke={line.color} vectorEffect="non-scaling-stroke" />)}
            </svg>
          )}
        </div>
      </div>
      <div className="flex shrink-0 justify-center px-1 py-3"
        onClick={e => { if (e.target === e.currentTarget) modal.current?.close(); }}>
        <div role="group" aria-label="Outils photo"
          className="flex items-center gap-0.5 rounded-2xl border border-white/10 bg-[#151c2a] p-1 shadow-xl sm:gap-1">
          <button type="button" className={BUTTON} title="Zoom arrière (−)" aria-label="Zoom arrière"
            disabled={view.zoom <= 1} onClick={() => change(1 / 1.5)}><Icon name="minus" /></button>
          <button type="button" title="Recentrer (0)" aria-label="Réinitialiser le zoom"
            className="h-10 w-14 cursor-pointer rounded-xl text-sm font-medium tabular-nums hover:bg-white/10"
            onClick={() => setView(RESET)}>{Math.round(view.zoom * 100)} %</button>
          <button type="button" className={BUTTON} title="Zoom avant (+)" aria-label="Zoom avant"
            disabled={!ready || view.zoom >= MAX_ZOOM} onClick={() => change(1.5)}><Icon name="plus" /></button>
          <span className="mx-1 h-5 w-px bg-white/15" />
          <button type="button" aria-label="Dessiner" aria-pressed={pen} title={pen ? "Déplacer la photo" : "Dessiner"}
            disabled={!ready} onClick={() => setPen(value => !value)}
            className={BUTTON + " gap-2 sm:w-auto sm:px-3 aria-pressed:bg-blue-600 aria-pressed:hover:bg-blue-500"}>
            <Icon name="pen" /><span className="hidden text-sm font-medium sm:inline">Dessiner</span>
          </button>
          <button type="button" className={BUTTON} title="Annuler le dernier trait" aria-label="Annuler le dernier trait"
            disabled={!lines.length} onClick={undo}><Icon name="undo" /></button>
          <button type="button" className={BUTTON} title="Effacer tous les traits" aria-label="Effacer tous les traits"
            disabled={!lines.length} onClick={() => { tracer(null); setLines([]); }}><Icon name="trash" /></button>
        </div>
      </div>
    </dialog>
  );
}
