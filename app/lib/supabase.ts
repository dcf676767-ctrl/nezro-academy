import { createClient } from "@supabase/supabase-js";
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Ne pas confondre une restauration en cours avec une déconnexion.
export async function lireSession() {
  let erreur: unknown;
  for (const delai of [0, 150, 400, 800]) {
    if (delai) await new Promise(resolve => setTimeout(resolve,delai));
    const {data,error}=await supabase.auth.getSession();
    if (!error && data.session) return data.session;
    if (error) erreur=error;
  }
  if (erreur) throw erreur;
  return null;
}
