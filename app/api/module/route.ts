import {modulesData} from "./catalogue";
import {prive,verifier} from "../membre";

export async function GET(req: Request){
  const refus=await verifier(req);
  if(refus)return refus;
  const id=new URL(req.url).searchParams.get("id") || "";
  if(!/^[1-9][0-9]{0,5}$/.test(id) || !Object.hasOwn(modulesData,id))
    return prive({error:"Module introuvable"},404);
  return prive(modulesData[Number(id)]);
}
