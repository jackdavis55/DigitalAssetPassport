import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { coverage, stages } from "@/lib/domain";
import { openIssues, registerInclude } from "@/lib/read-model";

export async function register(filter: Prisma.PassportWhereInput, query: Record<string,string|undefined>) {
  const q=typeof query.q==="string"?query.q.trim().slice(0,100):"";
  const sort=query.sort==="title"?"title":query.sort==="updatedAt"?"updatedAt":"code";
  const value={contains:q,mode:"insensitive"} as const;
  const list=await db.passport.findMany({
    where:{
      ...filter,
      ...(stages.includes(query.stage??"")?{stage:query.stage}:{}),
      ...(query.supplier?{supplier:{code:query.supplier}}:{}),
      ...(query.parent?{parent:{code:query.parent}}:{}),
      ...(q?{OR:[{code:value},{title:value},{tag:value},{serial:value},{supplier:{name:value}},{parent:{code:value}}]}:{}),
    },include:registerInclude,orderBy:[{[sort]:query.direction==="desc"?"desc":"asc"},{id:"asc"}],
  });
  return list.filter(asset=>{
    if(query.issues&&!openIssues(asset).length) return false;
    if(query.review&&!asset.requirements.some(item=>item.submissions.some(submission=>["SUBMITTED","UNDER_REVIEW"].includes(submission.status)))) return false;
    if(!query.coverage) return true;
    const summary=coverage(asset.requirements);
    if(query.coverage==="complete") return summary.required>0&&summary.accepted===summary.required;
    if(query.coverage==="incomplete") return summary.accepted<summary.required;
    return summary.required===0;
  });
}
