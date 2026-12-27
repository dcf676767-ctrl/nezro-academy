import "server-only";
import { createClient } from "@supabase/supabase-js";

export function prive(data: unknown, status=200) {
  return Response.json(data,{status,headers:{
    "Cache-Control":"private, no-store, max-age=0",
    "Vary":"Authorization",
    "X-Content-Type-Options":"nosniff"
  }});
}

export async function verifier(req: Request): Promise<Response | null> {
  const refus=()=>prive({error:"Connexion requise"},401);
  const token=req.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return refus();
  try {
    const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
      global:{headers:{Authorization:"Bearer "+token},fetch:(url,init)=>fetch(url,{...init,cache:"no-store"})}
    });
    const {data:{user},error}=await db.auth.getUser(token);
    if(error || !user)return refus();
    const result=await db.from("profiles").select("statut").eq("id",user.id).maybeSingle();
    if(result.error)throw result.error;
    return result.data?.statut==="accepte"?null:prive({error:"Accès refusé"},403);
  } catch {
    return prive({error:"Vérification indisponible"},503);
  }
}
