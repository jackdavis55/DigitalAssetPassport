import { mutation } from "@/services/api";
import { writeRecord } from "@/services/records";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  return mutation(request,async()=>writeRecord(id,await request.json()));
}
