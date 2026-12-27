"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase, lireSession } from "../lib/supabase";
export default function Auth() {
  const router = useRouter();
  const [mode, setMode] = useState<"login"|"signup">("signup");
  const [step, setStep] = useState<"auth"|"profil">("auth");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nom, setNom] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [userId, setUserId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [accepte, setAccepte] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const uploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    setUploading(true);
    const ext = file.name.split(".").pop();
    const path = `${userId}.${ext}`;
    await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    setAvatarUrl(data.publicUrl);
    setUploading(false);
  };

  const [connected,setConnected] = useState(false);
  const [retard,setRetard] = useState(false);
  useEffect(() => {
    if (!connected) return;
    router.replace("/bienvenue");
    const timer=window.setTimeout(()=>setRetard(true),5000);
    return ()=>window.clearTimeout(timer);
  }, [connected,router]);

  const handleSubmit = async (form: HTMLFormElement) => {
    if (loading || (mode === "signup" && !accepte)) return;
    const fields = new FormData(form);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    if (!email || !password) { setMessage("Renseigne ton e-mail et ton mot de passe."); return; }
    setLoading(true); setMessage("");
    if (mode === "signup") {
      if (!nom.trim()) { setMessage("Entre ton prénom !"); setLoading(false); return; }
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) { setMessage("Erreur : " + error.message); setLoading(false); return; }
      const uid = data.user?.id;
      if (!uid) { setMessage("Erreur inattendue."); setLoading(false); return; }
      setUserId(uid);
      const {error: creation} = await supabase.from("profiles").insert({ id: uid, email, nom, statut: "en_attente", role: "membre" });
      if (creation) { setMessage("Profil non enregistré. Vérifie ton e-mail ou contacte l’équipe."); setLoading(false); return; }
      setStep("profil");
      setLoading(false);
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) { setMessage("Email ou mot de passe incorrect."); setLoading(false); return; }
      if (!data.session) { setMessage("Session introuvable. Réessaie de te connecter."); setLoading(false); return; }
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      const current=await lireSession();
      if(current?.user.id!==data.session.user.id){
        setMessage("La session n’a pas pu être conservée. Vérifie que le navigateur autorise le stockage du site.");
        setLoading(false);
        return;
      }
      setConnected(true);
    }
  };

  const finaliserProfil = async () => {
    if (!nom.trim()) { setMessage("Le nom est obligatoire !"); return; }
    if (!avatarUrl) { setMessage("La photo de profil est obligatoire !"); return; }
    setLoading(true);
    await supabase.from("profiles").update({ nom, bio, avatar_url: avatarUrl }).eq("id", userId);
    router.push("/bloque");
  };

  if (retard) return <main className="nz-auth min-h-dvh grid place-items-center text-white">
    <button onClick={()=>router.replace("/bienvenue")}>Ouverture lente · Réessayer sans ressaisir tes identifiants</button>
  </main>;

  if (step === "profil") {
    return (
      <main className="nz-auth min-h-dvh bg-gray-950 flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center mb-8">
            <div className="relative mb-4">
              <div className="absolute -inset-8 bg-blue-500 blur-3xl opacity-50 rounded-full" />
              <div className="relative w-20 h-20 bg-gradient-to-br from-blue-400 to-blue-700 rounded-2xl flex flex-col items-center justify-center text-white shadow-lg shadow-blue-600/50 gap-0">
                <span className="font-bold text-5xl leading-none">N</span>
              </div>
            </div>
            <h1 className="text-xl font-bold text-white mt-2">Complète ton profil</h1>
            <p className="text-gray-400 text-xs mt-1">Avant de rejoindre la communauté</p>
          </div>

          <div className="relative">
            <div className="absolute -inset-1 bg-blue-500 blur-2xl opacity-20 rounded-3xl" />
            <div className="relative bg-gray-900 border border-gray-800 rounded-2xl p-8 flex flex-col gap-5">

              {/* Photo obligatoire */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative cursor-pointer" onClick={() => fileRef.current?.click()}>
                  <div className="w-24 h-24 rounded-full overflow-hidden bg-blue-900 border-4 border-blue-500/40 flex items-center justify-center">
                    {avatarUrl
                      ? <img src={avatarUrl} className="w-full h-full object-cover" />
                      : <span className="text-4xl">📷</span>
                    }
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-blue-600 rounded-full w-8 h-8 flex items-center justify-center text-sm border-2 border-gray-900">+</div>
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadAvatar} />
                <p className="text-xs text-gray-400">
                  {uploading ? "Upload en cours..." : <span>Photo de profil <span className="text-red-400">*obligatoire</span></span>}
                </p>
              </div>

              {/* Nom obligatoire */}
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Ton prénom / nom <span className="text-red-400">*</span></label>
                <input value={nom} onChange={e => setNom(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500"
                  placeholder="Ton prénom ou ton pseudo" />
              </div>

              {/* Bio facultative */}
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Bio <span className="text-gray-400">(facultatif)</span></label>
                <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} maxLength={200}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-blue-500 resize-none"
                  placeholder="Parle de toi en quelques mots..." />
                <p className="text-xs text-gray-600 text-right">{bio.length}/200</p>
              </div>

              {message && <p className="text-red-400 text-sm text-center">{message}</p>}

              <button onClick={finaliserProfil} disabled={loading || uploading}
                className="bg-gradient-to-r from-blue-500 to-blue-700 text-white py-3 rounded-xl font-bold hover:from-blue-400 hover:to-blue-600 transition-all disabled:opacity-50 shadow-lg shadow-blue-600/30">
                {loading ? "Envoi..." : "✅ Envoyer ma demande"}
              </button>

              <p className="text-xs text-gray-500 text-center">Ta demande sera examinée par l'admin. Tu recevras accès sous peu.</p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="nz-auth min-h-dvh bg-gray-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-4">
            <div className="absolute -inset-8 bg-blue-500 blur-3xl opacity-50 rounded-full" />
            <div className="absolute -inset-4 bg-blue-400 blur-2xl opacity-30 rounded-full" />
            <div className="relative w-24 h-24 bg-gradient-to-br from-blue-400 to-blue-700 rounded-2xl flex flex-col items-center justify-center text-white shadow-lg shadow-blue-600/50 gap-1">
              <span className="font-bold text-6xl leading-none">N</span>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white mt-2">Nezro Academy</h1>
        </div>
        <div className="relative">
          <div className="absolute -inset-1 bg-blue-500 blur-2xl opacity-20 rounded-3xl" />
          <div className="relative bg-gray-900 border border-gray-800 rounded-2xl p-8">
            <div className="flex bg-gray-800 rounded-xl p-1 mb-6">
              <button disabled={loading} onClick={() => { setMode("signup"); setMessage(""); }} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${mode==="signup"?"bg-blue-600 text-white":"text-gray-400"}`}>S'inscrire</button>
              <button disabled={loading} onClick={() => { setMode("login"); setMessage(""); }} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${mode==="login"?"bg-blue-600 text-white":"text-gray-400"}`}>Se connecter</button>
            </div>
            <form method="post" className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); void handleSubmit(e.currentTarget).catch(() => { setMessage("Connexion interrompue. Réessaie."); setLoading(false); }); }}>
              {mode === "signup" && (
                <input type="text" placeholder="Ton prénom *" value={nom} onChange={e => setNom(e.target.value)}
                  className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500" />
              )}
              <input name="email" type="email" required autoCapitalize="none" autoComplete="username" placeholder="Ton email" value={email} onChange={e => setEmail(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500" />
              <div className="relative">
                <input name="password" enterKeyHint="go" type={showPassword?"text":"password"} required autoComplete={mode==="signup"?"new-password":"current-password"} placeholder="Mot de passe" value={password} onChange={e => setPassword(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500 pr-12" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white">
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
              {mode === "signup" && (
              <label className="flex items-start gap-3 cursor-pointer">
                <input required type="checkbox" checked={accepte} onChange={(e) => setAccepte(e.target.checked)} className="mt-1 w-4 h-4 accent-blue-500 flex-shrink-0" />
                <span className="text-xs text-gray-400 leading-relaxed">
                  J'ai lu et j'accepte les{" "}
                  <a href="/legal/cgu" target="_blank" className="text-blue-400 hover:underline">Conditions Générales d'Utilisation (CGU)</a>{" "}
                  ainsi que la{" "}
                  <a href="/legal/confidentialite" target="_blank" className="text-blue-400 hover:underline">Politique de confidentialité</a>{" "}
                  de Nezro Academy.
                </span>
              </label>
            )}
            <button type="submit" disabled={loading || (mode==="signup" && !accepte)}
                className="bg-gradient-to-r from-blue-500 to-blue-700 text-white py-3 rounded-xl font-bold hover:from-blue-400 hover:to-blue-600 transition-all disabled:opacity-50 shadow-lg shadow-blue-600/30">
                {loading ? "Chargement..." : mode==="signup" ? "Faire ma demande →" : "Se connecter"}
              </button>
            </form>
            {message && <p className="mt-4 text-center text-sm text-red-400">{message}</p>}
            <div className="flex justify-center gap-4 mt-6 text-xs text-gray-500">
              <a href="/legal/mentions-legales" target="_blank" className="hover:text-gray-300 underline">Mentions légales</a>
              <a href="/legal/confidentialite" target="_blank" className="hover:text-gray-300 underline">Confidentialité</a>
              <a href="/legal/cgu" target="_blank" className="hover:text-gray-300 underline">CGU</a>
            </div>
          </div>
<div className="flex justify-center gap-4 mt-4 text-xs text-gray-600">
</div>
        </div>
      </div>
    </main>
  );
}
