import QRCode from "qrcode";
import { accessPassport } from "@/lib/access";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if (!await accessPassport(id)) return new Response(null,{status:404});
  const url=new URL("/passports/"+id,process.env.APP_URL??request.url);
  const svg=await QRCode.toString(url.toString(),{type:"svg",margin:2,width:224,errorCorrectionLevel:"M"});
  return new Response(svg,{headers:{"Content-Type":"image/svg+xml","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
