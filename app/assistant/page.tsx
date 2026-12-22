"use client";
import { surMobile, useFilMobile } from "../lib/useFilMobile";
import { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabase";


declare global {
}

const MESSAGE_INITIAL = { role: "assistant" as const, content: "Salut ! Je suis ton assistant YouTube 🎯 Je suis là pour t'aider avec le montage, les miniatures, l'algo... Pose-moi n'importe quelle question !" };

export default function Assistant() {
  const [messages, setMessages] = useState<{role:"user"|"assistant", content:string}[]>([MESSAGE_INITIAL]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [pret, setPret] = useState(false);
  const [userId, setUserId] = useState("");
  const [monAvatar, setMonAvatar] = useState("");
  const [monNom, setMonNom] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const { listeRef, suivreLeBas } = useFilMobile(messages, userId);
  const racineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const chargerPourUtilisateur = (id: string) => {
      setUserId(id);
      if (id !== "anonyme") {
        supabase.from("profiles").select("avatar_url,nom").eq("id", id).single().then(({ data }) => {
          if (data) { setMonAvatar(data.avatar_url || ""); setMonNom(data.nom || ""); }
        });
      } else { setMonAvatar(""); setMonNom(""); }
      const saved = sessionStorage.getItem("assistant_messages_" + id);
      if (saved) {
        try { setMessages(JSON.parse(saved)); } catch { setMessages([MESSAGE_INITIAL]); }
      } else {
        setMessages([MESSAGE_INITIAL]);
      }
      setPret(true);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      chargerPourUtilisateur(session?.user.id || "anonyme");
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      chargerPourUtilisateur(session?.user.id || "anonyme");
    });

    return () => { listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const l = listeRef.current; if (l && !surMobile()) l.scrollTo({ top: l.scrollHeight, behavior: "smooth" });
    if (pret && userId) sessionStorage.setItem("assistant_messages_" + userId, JSON.stringify(messages));
  }, [messages, pret, userId]);

  useEffect(() => {
    const vv = window.visualViewport;
    const r = racineRef.current;
    if (!vv || !r) return;
    const ajuster = () => {
      r.style.bottom = "auto";
      r.style.height = vv.height + "px";
      r.style.top = vv.offsetTop + "px";
      if (window.scrollY !== 0) window.scrollTo(0, 0);
      const l = listeRef.current;
      if (l && (!surMobile() || suivreLeBas.current)) l.scrollTop = l.scrollHeight;
    };
    ajuster();
    vv.addEventListener("resize", ajuster);
    vv.addEventListener("scroll", ajuster);
    return () => {
      vv.removeEventListener("resize", ajuster);
      vv.removeEventListener("scroll", ajuster);
      r.style.height = "";
      r.style.top = "";
      r.style.bottom = "";
    };
  }, []);

  const envoyer = async () => {
    if (!input.trim() || loading) return;
    suivreLeBas.current = true;
    const userMsg = input.trim();
    setInput("");
    const newMessages = [...messages, { role: "user" as const, content: userMsg }];
    setMessages(newMessages);
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });
      const data = await res.json();
      const reply = data.content?.[0]?.text || "Desole, je n'ai pas pu repondre.";
      setMessages(prev => [...prev, { role: "assistant", content: reply }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: "Erreur de connexion. Reessaie !" }]);
    }
    setLoading(false);
  };

  return (
    <div ref={racineRef} className="bg-transparent text-white flex fixed inset-0" style={{overflow:"hidden"}}>
      <main className="flex-1 max-md:min-w-0 md:ml-64 flex flex-col overflow-hidden h-full pt-2 md:pt-0 module-enter-page" style={{paddingBottom:"env(safe-area-inset-bottom)"}}>
        <div className="border-b border-gray-800 px-4 pt-2 pb-4 md:px-8 md:pt-8">
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-2 text-center max-md:px-10 max-md:text-2xl">🤖 Assistant YouTube</h1>
          <p className="text-gray-400 text-center">Ton coach IA pour tout ce qui est YouTube</p>
        </div>

        <div ref={listeRef} className="yma-fil-mobile flex-1 overflow-y-auto overscroll-contain px-4 md:px-8 py-6 flex flex-col gap-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
              <div className={`w-8 h-8 flex items-center justify-center text-sm font-bold shrink-0 ${msg.role === "assistant" ? "rounded-lg bg-gradient-to-br from-blue-400 to-blue-700 shadow-md shadow-blue-600/40" : "rounded-full bg-gray-700 overflow-hidden"}`}>
                {msg.role === "assistant" ? "N" : (monAvatar ? <img src={monAvatar} className="w-full h-full object-cover" alt="moi" /> : (monNom?.[0]?.toUpperCase() || "?"))}
              </div>
              <div className={`max-w-2xl max-md:min-w-0 px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${msg.role === "assistant" ? "bg-gray-800 text-white rounded-bl-sm" : "bg-blue-600 text-white rounded-br-sm"}`}>
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-400 to-blue-700 shadow-md shadow-blue-600/40 flex items-center justify-center text-sm font-bold">N</div>
              <div className="bg-gray-800 px-4 py-3 rounded-2xl rounded-bl-sm">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:"0ms"}}/>
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:"150ms"}}/>
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:"300ms"}}/>
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-gray-800 px-4 md:px-8 py-4 flex gap-3 max-md:shrink-0">
          <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && envoyer()}
            placeholder="Pose ta question sur YouTube, le montage, les miniatures..."
            className="flex-1 max-md:min-w-0 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-base md:text-sm focus:outline-none focus:border-blue-500" />
          <button onClick={envoyer} disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-3 rounded-xl font-bold transition-all">
            ➤
          </button>
        </div>
      </main>
    </div>
  );
}
