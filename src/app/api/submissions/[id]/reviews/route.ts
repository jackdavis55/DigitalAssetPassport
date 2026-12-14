import { mutation } from "@/services/api";
import { reviewEvidence } from "@/services/evidence";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  return mutation(request,async()=>reviewEvidence(id,await request.json()));
}
