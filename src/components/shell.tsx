import Link from "next/link";
import { Archive, Boxes, ChevronRight, ClipboardCheck, Factory, Fingerprint, FlaskConical, GitBranch, Handshake, History, Images, LayoutDashboard, Network, Package, Search, ShieldCheck, Thermometer, Truck, Users, Warehouse, Wrench, ScanSearch, PanelLeft } from "lucide-react";
import { signOut } from "@/lib/auth";
import { demoDate } from "@/lib/domain";
import { Theme } from "./theme";

const navigation = [
  ["Project", [["Overview","dashboard",LayoutDashboard],["Passports","passports",Fingerprint],["Module hierarchy","modules",Boxes]]],
  ["Provenance", [["Genealogy","provenance",GitBranch],["Certificates & tests","certificates",FlaskConical],["Manufacturing","manufacturing",Factory],["Inspection","inspection",ScanSearch]]],
  ["Logistics", [["Transport","transport",Truck],["Custody","custody",Handshake],["Storage","storage",Warehouse],["Preservation","preservation",Wrench],["Monitoring","monitoring",Thermometer]]],
  ["Assurance", [["Timeline","timeline",History],["Gallery","gallery",Images],["Evidence / LTQR","evidence",Archive],["Issues","issues",ShieldCheck],["Handover","handover",ClipboardCheck]]],
  ["Fleet", [["Learning","learning",Network],["Comparison","comparison",Package]]],
  ["Admin", [["Suppliers","suppliers",Factory],["Templates","templates",Boxes],["Users","users",Users],["Audit","audit",History]]],
] as const;

export function Shell({ children, code, projects, user, current }: { children: React.ReactNode; code: string; projects: {code:string;unit:string}[]; user:{name:string;isGuest:boolean}; current:string }) {
  return <div className="workspace">
    <input id="collapse" className="nav-toggle" type="checkbox" aria-label="Collapse navigation" />
    <aside className="sidebar">
      <Link className="brand" href={"/dashboard?project="+code}><Fingerprint size={24}/><span>AssetPassport</span></Link>
      <nav aria-label="Workspace">{navigation.map(([group,links])=><div className="nav-group" key={group}><div className="nav-label">{group}</div>{links.map(([label,path,Icon])=><Link title={label} aria-current={current===path?"page":undefined} key={path} href={"/"+path+"?project="+code}><Icon size={18}/><span>{label}</span></Link>)}</div>)}</nav>
    </aside>
    <div className="workspace-main">
      <header className="topbar">
        <label htmlFor="collapse" className="button compact" title="Toggle sidebar"><PanelLeft size={17}/></label>
        <details className="project-select"><summary>{code} <ChevronRight size={13}/></summary><div className="popover">{projects.map(project=><Link key={project.code} href={"/dashboard?project="+project.code}>{project.code} · {project.unit}</Link>)}</div></details>
        <form className="global-search" action="/passports"><input name="project" type="hidden" value={code}/><Search size={16}/><input aria-label="Global passport search" name="q" placeholder="Search passports, tags or serials"/></form>
        <span className="demo-badge">DEMONSTRATION DATA</span><Theme/>
        <details className="project-select"><summary className="avatar" aria-label="User menu">{user.name.split(" ").map(part=>part[0]).slice(0,2).join("")}</summary><div className="popover right"><span>{user.name}</span>{user.isGuest ? <Link href="/">Back to home</Link> : <form action={async()=>{"use server";await signOut({redirectTo:"/login"});}}><button>Sign out</button></form>}</div></details>
      </header>
      <main id="content" className="content">{children}<footer>Demo clock <span className="mono">{demoDate} UTC</span> <span>·</span> Administrative evidence management</footer></main>
    </div>
  </div>;
}
