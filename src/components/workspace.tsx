import { workspace } from "@/lib/access";
import { Shell } from "./shell";
export async function Workspace({ project, current, children }: { project?:string;current:string;children:React.ReactNode }) {
  const {user,membership}=await workspace(project);
  return <Shell code={membership.project.code} projects={user.memberships.map(item=>item.project)} user={user.name} current={current}>{children}</Shell>;
}
