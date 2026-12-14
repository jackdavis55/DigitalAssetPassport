import { notFound, redirect } from "next/navigation";
import { accessPassport, identity } from "@/lib/access";
import { PrintButton } from "@/components/print";
export default async function IdentityLabel({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if(!await identity()) redirect("/login?next="+encodeURIComponent("/passports/"+id));
  const access=await accessPassport(id);
  if(!access) notFound();
  const {passport,membership}=access;
  return <main className="label-page panel stack"><div className="eyebrow">AssetPassport · Demonstration Data</div><h1>{passport.title}</h1><div className="mono">{passport.code} · {passport.tag}</div><div className="mono">{passport.serial??"Serial not recorded"} · {passport.id}</div><div>{membership.project.name} · {membership.project.unit} · Rev {passport.referenceRevision}</div><div role="img" aria-label={"QR for "+passport.code} className="qr-code" style={{backgroundImage:`url("/api/passports/${passport.id}/qr")`}}/><div className="no-print"><PrintButton/></div></main>;
}
