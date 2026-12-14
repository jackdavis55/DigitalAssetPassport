import Link from "next/link";
import { AlertCircle, CheckCircle2, Circle, ChevronRight } from "lucide-react";
import { label } from "@/lib/domain";
export function Status({ value }: {value:string}) {
  const good=["ACCEPTED","VERIFIED","CLOSED","READY_FOR_REVIEW"].includes(value);
  const warning=["OPEN","CORRECTION_REQUESTED","DISPUTED","UNDER_REVIEW","STORAGE"].includes(value);
  const Icon=good?CheckCircle2:warning?AlertCircle:Circle;
  return <span className={"status "+(good?"good":warning?"warn":"neutral")}><Icon size={13}/>{label(value)}</span>;
}
export function Crumb({ project, section, detail }: {project:string;section:string;detail?:string}) {
  return <div className="crumb"><Link href={"/dashboard?project="+project}>North Gare SMR</Link><ChevronRight size={13}/>{section}{detail&&<><ChevronRight size={13}/><span className="mono">{detail}</span></>}</div>;
}
export function Empty({children}:{children:React.ReactNode}) {
  return <div className="empty">{children}</div>;
}
export function FileImage({id,alt,className}:{id?:string;alt:string;className?:string}) {
  return id ? <div className={"asset-image "+(className??"")} role="img" aria-label={alt} style={{backgroundImage:`url("/api/files/${id}/download?inline=1")`}}/> : <div className="asset-image placeholder">Image not recorded</div>;
}
