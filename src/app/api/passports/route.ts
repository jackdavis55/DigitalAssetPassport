import { identity } from "@/lib/access";
import { csvResponse } from "@/lib/csv";
import { coverage, supplierScope } from "@/lib/domain";
import { openIssues } from "@/lib/read-model";
import { register } from "@/services/register";
export async function GET(request:Request) {
  const user=await identity();
  if(!user) return Response.json({error:"UNAUTHENTICATED"},{status:401});
  const query=Object.fromEntries(new URL(request.url).searchParams);
  const membership=query.project?user.memberships.find(item=>item.project.code===query.project):user.memberships[0];
  if(!membership) return Response.json({error:"FORBIDDEN"},{status:403});
  const assets=await register({projectId:membership.projectId,...supplierScope(membership.role,membership.supplierId)},query);
  const items=assets.map(asset=>({id:asset.id,code:asset.code,title:asset.title,tag:asset.tag,serial:asset.serial,stage:asset.stage,supplier:asset.supplier?.name,revision:asset.referenceRevision,...coverage(asset.requirements),issues:openIssues(asset).length,updatedAt:asset.updatedAt.toISOString()}));
  if(query.format==="csv") return csvResponse("assetpassport-demo-register",[["Dataset","Passport","Title","Asset tag","Serial","Stage","Supplier","Reference revision","Accepted","Required","Open issues","Updated UTC"],...items.map(item=>["DEMONSTRATION DATA",item.code,item.title,item.tag,item.serial,item.stage,item.supplier,item.revision,item.accepted,item.required,item.issues,item.updatedAt])]);
  const page=Math.max(1,Math.floor(Number(query.page)||1));
  const pageSize=Math.min(100,Math.max(1,Math.floor(Number(query.pageSize)||20)));
  return Response.json({items:items.slice((page-1)*pageSize,page*pageSize),total:items.length,page,pageSize});
}
