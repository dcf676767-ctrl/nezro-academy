import {verifier,prive} from "../membre";
import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const refus=await verifier(req);
  if(refus)return refus;
  if(Number(req.headers.get("content-length"))>131072)return prive({},413);
  const body=await req.json().catch(()=>null);
  const messages=body?.messages;
  if(!Array.isArray(messages)||!messages.length||messages.length>32||
    messages.some(m=>!m||!["assistant","user"].includes(m.role)||typeof m.content!=="string"||m.content.length>12000)
    ||messages[messages.length-1].role!=="user")return prive({},400);

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        reasoning_effort: "low",
        messages: [
          { role: "system", content: "Tu es l'assistant YouTube de Nezro Academy. Reponds TOUJOURS en français. Sois TRÈS concis : maximum 3-4 phrases courtes. Pas de listes à puces. Pas de pavés. Donne un conseil direct et pratique avec 1-2 emojis max." },
          ...messages.map(({role,content})=>({role,content}))
        ],
        max_tokens: 1000,
      })
    });

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || "Desole, je n'ai pas pu repondre.";
    return prive({ content: [{ text: reply }] });
  } catch (e) {
    return prive({ content: [{ text: "Erreur de connexion. Reessaie !" }] });
  }
}
