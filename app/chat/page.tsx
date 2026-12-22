"use client";
import { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabase";

const ADMIN_ID = "cc055cc7-0c49-44e4-a81b-bd3f7dc74f55";

export default function Chat() {
  const [messages, setMessages] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any>({});
  const [membres, setMembres] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [vueMobile, setVueMobile] = useState<"liste"|"conversation">("liste");
  const [newMsg, setNewMsg] = useState("");
  const [moiId, setMoiId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [imageOuverte, setImageOuverte] = useState("");
  const apercuRef = useRef<HTMLDialogElement>(null);
  const [msgsLoaded, setMsgsLoaded] = useState(false);
  const [pageReady, setPageReady] = useState(false);
  const [nonLusParMembre, setNonLusParMembre] = useState<any>({});
  const [reactions, setReactions] = useState<any[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const toggleReaction = async (messageId: string, emoji: string) => {
    const existe = reactions.find(r => r.message_id === messageId && r.user_id === moiId && r.emoji === emoji);
    if (existe) {
      await supabase.from("message_reactions").delete().eq("id", existe.id);
      setReactions(prev => prev.filter(r => r.id !== existe.id));
    } else {
      const { data } = await supabase.from("message_reactions").insert({ message_id: messageId, user_id: moiId, emoji }).select().single();
      if (data) setReactions(prev => [...prev, data]);
    }
  };
  const deleteMessage = async (messageId: string) => {
    await supabase.from("messages").delete().eq("id", messageId);
    setMessages(prev => prev.filter(m => m.id !== messageId));
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const isAdmin = moiId === ADMIN_ID;

  const dejaCharge = useRef(false);
  useEffect(() => {
    if (dejaCharge.current) return;
    dejaCharge.current = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { window.location.replace("/auth"); return; }
      const uid = session.user.id;
      setMoiId(uid);
      supabase.from("chat_vu").select("derniere_visite").eq("user_id", uid).single().then((resVu) => {
        const dateVu = resVu.data ? resVu.data.derniere_visite : "2000-01-01";
        supabase.from("messages").select("sender_id").eq("receiver_id", uid).gt("created_at", dateVu).then((resMsg) => {
          const counts: any = {};
          (resMsg.data || []).forEach((m: any) => { counts[m.sender_id] = (counts[m.sender_id] || 0) + 1; });
          setNonLusParMembre(counts);
        });
        supabase.from("chat_vu").upsert({ user_id: uid, derniere_visite: new Date().toISOString() }, { onConflict: "user_id" }).then(() => {
          sessionStorage.setItem("badge_chat", "0");
          window.dispatchEvent(new Event("badge_chat_update"));
        });
      });
      supabase.from("profiles").select("*").then(({ data }) => {
        const map: any = {};
        (data || []).forEach((x: any) => map[x.id] = x);
        setProfiles(map);
        const autres = (data || []).filter((x: any) => x.id !== uid);
        setMembres(autres);
        if (uid !== ADMIN_ID) {
          const admin = (data || []).find((x: any) => x.id === ADMIN_ID);
          if (admin) {
            setSelectedUser(admin);
            setVueMobile("conversation");
          }
        }
        setPageReady(true);
      });
    });
  }, []);

  useEffect(() => {
    if (!moiId || !selectedUser) return;
    const otherId = selectedUser.id;
    setMsgsLoaded(false);
    supabase.from("messages")
      .select("*")
      .or(`and(sender_id.eq.${moiId},receiver_id.eq.${otherId}),and(sender_id.eq.${otherId},receiver_id.eq.${moiId})`)
      .order("created_at", { ascending: true })
      .then(({ data }) => { setMessages(data || []); setMsgsLoaded(true); });
    supabase.from("message_reactions").select("*").then(({ data }) => setReactions(data || []));

    const channel = supabase.channel(`chat-${moiId}-${otherId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const m = payload.new as any;
        if ((m.sender_id === moiId && m.receiver_id === otherId) || (m.sender_id === otherId && m.receiver_id === moiId)) {
          setMessages(prev => [...prev, m]);
        }
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [moiId, selectedUser]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const envoyer = async () => {
    if (!newMsg.trim() || !selectedUser) return;
    await supabase.from("messages").insert({ sender_id: moiId, receiver_id: selectedUser.id, content: newMsg.trim() });
    setNewMsg("");
  };

  const envoyerPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedUser) return;
    setUploading(true);
    const path = `chat/${Date.now()}-${file.name}`;
    await supabase.storage.from("chat-images").upload(path, file);
    const { data } = supabase.storage.from("chat-images").getPublicUrl(path);
    await supabase.from("messages").insert({ sender_id: moiId, receiver_id: selectedUser.id, content: "", image_url: data.publicUrl });
    setUploading(false);
  };

  const formatHeure = (ts: string) => new Date(ts).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex bg-transparent text-white overflow-hidden w-full" style={{height:"100dvh", touchAction:"pan-y", overscrollBehaviorX:"none"}}>
      <main className="flex-1 md:ml-64 flex flex-col md:flex-row overflow-hidden module-enter-page" style={{height:"100dvh"}} >
        {isAdmin && (
          <div className={`${vueMobile === "conversation" ? "hidden" : "flex"} md:flex w-full md:w-72 border-r border-gray-800 flex-col shrink-0 pt-3 md:pt-0`} style={{height: vueMobile === "liste" ? "100%" : "auto"}}>
            <div className="px-4 pt-1 pb-4 md:pt-8 border-b border-gray-800">
              <h1 className="text-3xl md:text-2xl font-bold text-white mb-2 text-center">💬 Conversations</h1>
              <p className="text-gray-400 text-center">{membres.length} membres</p>
            </div>
            <div className="flex-1 overflow-y-scroll pb-20" style={{WebkitOverflowScrolling:"touch"}}>
              {membres.map(m => (
                <button key={m.id} onClick={() => { setSelectedUser(m); setVueMobile("conversation"); setNonLusParMembre((prev: any) => { const n = {...prev}; delete n[m.id]; return n; }); }}
                  className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-800 transition-all text-left ${selectedUser?.id === m.id ? "bg-gray-800 border-l-2 border-blue-500" : ""}`}>
                  <div className="w-10 h-10 rounded-full bg-blue-700 flex items-center justify-center font-bold shrink-0 overflow-hidden">
                    {m.avatar_url ? <img src={m.avatar_url} className="w-full h-full object-cover" /> : m.nom?.[0]?.toUpperCase() || "?"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-white text-sm font-semibold truncate">{m.nom || "Sans nom"}</p>
                    <p className="text-gray-400 text-xs">{m.role || "Membre"}</p>
                  </div>
                  {nonLusParMembre[m.id] > 0 && (
                    <span className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">{nonLusParMembre[m.id] > 9 ? "9+" : nonLusParMembre[m.id]}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className={`${vueMobile === "liste" ? "hidden" : "flex"} md:flex flex-1 flex-col overflow-hidden`} style={{height:"100%"}}>
          {selectedUser ? (
            <>
              <div className="border-b border-gray-800 px-4 py-4 flex items-center gap-3 pl-3 pr-16 md:pl-4 md:pr-4">
                {moiId === ADMIN_ID && <button onClick={() => setVueMobile("liste")} className="md:hidden text-gray-400 hover:text-white mr-3 text-xl font-bold">←</button>}
                <div className="w-10 h-10 rounded-full bg-blue-700 flex items-center justify-center font-bold overflow-hidden">
                  {selectedUser.avatar_url ? <img src={selectedUser.avatar_url} className="w-full h-full object-cover" /> : selectedUser.nom?.[0]?.toUpperCase() || "?"}
                </div>
                <div>
                  <p className="font-bold text-white">{selectedUser.nom || "Sans nom"}</p>
                  <p className="text-xs text-gray-400">{selectedUser.id === ADMIN_ID ? "👑 Admin" : "Membre"}</p>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 md:px-6 py-4 flex flex-col gap-3">
                {msgsLoaded && messages.length === 0 && (
                  <div className="text-center py-16 text-gray-500">
                    <p className="text-4xl mb-3">💬</p>
                    <p>Aucun message pour l'instant</p>
                    <p className="text-sm mt-1">Dis bonjour !</p>
                  </div>
                )}
                {messages.map((msg, i) => {
                  const isMe = msg.sender_id === moiId;
                  return (
                    <div key={msg.id || i} className={`group flex items-end gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
                      <div className="w-7 h-7 rounded-full bg-blue-700 flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden">
                        {profiles[msg.sender_id]?.avatar_url ? <img src={profiles[msg.sender_id].avatar_url} className="w-full h-full object-cover" /> : profiles[msg.sender_id]?.nom?.[0]?.toUpperCase() || "?"}
                      </div>
                      <div className={`relative max-w-[78%] md:max-w-sm min-w-0 flex flex-col gap-1 ${isMe ? "items-end" : "items-start"}`}>
                        <div className={`flex items-center gap-1 ${isMe ? "flex-row-reverse" : ""}`}>
                          {msg.image_url ? (
                            <button
                              type="button"
                              aria-label="Agrandir la photo"
                              aria-haspopup="dialog"
                              className="cursor-zoom-in rounded-2xl"
                              onClick={() => {
                                setImageOuverte(msg.image_url);
                                apercuRef.current?.showModal();
                              }}
                            >
                              <img src={msg.image_url} alt="" className="max-w-[200px] max-h-64 object-cover md:max-w-xs rounded-2xl border border-gray-700" />
                            </button>
                          ) : (
                            <div className={`px-4 py-2 rounded-2xl text-[13px] md:text-sm [overflow-wrap:anywhere] min-w-0 ${isMe ? "bg-blue-600 rounded-br-sm" : "bg-gray-800 rounded-bl-sm"}`}>
                              {msg.content}
                            </div>
                          )}
                          {isMe && (
                            <button onClick={() => deleteMessage(msg.id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 hover:text-red-400 text-xs">🗑️</button>
                          )}
                        </div>
                        <div className="flex gap-1">
                          {["❤️","🔥","👍","🎉"].map(emoji => {
                            const ceux = reactions.filter(r => r.message_id === msg.id && r.emoji === emoji);
                            if (ceux.length === 0) return null;
                            const jAiReagi = ceux.some(r => r.user_id === moiId);
                            return (
                              <button key={emoji} onClick={() => toggleReaction(msg.id, emoji)}
                                className={`text-xs px-1.5 py-0.5 rounded-full border flex items-center gap-1 ${jAiReagi ? "bg-blue-600/30 border-blue-500" : "bg-gray-800 border-gray-700"}`}>
                                <span>{emoji}</span><span>{ceux.length}</span>
                              </button>
                            );
                          })}
                          <div className={`absolute -top-7 ${isMe ? "right-0" : "left-0"} z-10 hidden group-hover:flex gap-1`}>
                            {["❤️","🔥","👍","🎉"].filter(emoji => !reactions.some(r => r.message_id === msg.id && r.emoji === emoji)).map(emoji => (
                              <button key={emoji} onClick={() => toggleReaction(msg.id, emoji)} className="text-xs px-1.5 py-0.5 rounded-full border bg-gray-800 border-gray-700 hover:bg-gray-700">{emoji}</button>
                            ))}
                          </div>
                        </div>
                        <span className="text-xs text-gray-600">{formatHeure(msg.created_at)}</span>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
              <div className="border-t border-gray-800 px-6 py-4 flex gap-3 items-center">
                <button onClick={() => fileRef.current?.click()} className="text-gray-400 hover:text-white transition-all text-xl">📷</button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={envoyerPhoto} />
                <input value={newMsg} onChange={e => setNewMsg(e.target.value)} onKeyDown={e => e.key === "Enter" && envoyer()}
                  placeholder={uploading ? "Upload en cours..." : "Écris un message..."}
                  disabled={uploading}
                  className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500" style={{fontSize:"16px"}} />
                <button onClick={envoyer} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl font-bold transition-all">➤</button>
              </div>
            </>
          ) : (
            pageReady && (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <p className="text-5xl mb-4">💬</p>
                <p className="font-semibold">Sélectionne un membre</p>
                <p className="text-sm mt-1">pour démarrer une conversation</p>
              </div>
            </div>
            )
          )}
        </div>
      </main>
      <dialog
        ref={apercuRef}
        aria-label="Aperçu de la photo"
        className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none items-center justify-center overflow-hidden overscroll-contain bg-black/90 px-4 py-16 open:flex backdrop:bg-transparent"
        onClose={() => setImageOuverte("")}
        onClick={e => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <button
          type="button"
          aria-label="Fermer"
          className="absolute top-4 right-4 h-11 w-11 rounded-full bg-gray-800 text-xl text-white hover:bg-gray-700 cursor-pointer"
          onClick={() => apercuRef.current?.close()}
        >
          ✕
        </button>
        {imageOuverte && (
          <img src={imageOuverte} alt="Photo du chat privé" className="max-h-full max-w-full object-contain rounded-lg" />
        )}
      </dialog>
    </div>
  );
}
