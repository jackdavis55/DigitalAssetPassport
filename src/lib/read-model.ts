import type { Prisma } from "@prisma/client";
import { db } from "./db";
export const registerInclude = {
  supplier:true, parent:true,
  files:{where:{kind:"HERO"},orderBy:{createdAt:"desc"},take:1},
  requirements:{include:{submissions:true}},
  records:{where:{kind:"issues"},include:{revisions:{orderBy:{version:"desc"},take:1}}},
} satisfies Prisma.PassportInclude;
export type RegisterAsset=Prisma.PassportGetPayload<{include:typeof registerInclude}>;
export const data = (value: Prisma.JsonValue): Prisma.JsonObject => value && typeof value === "object" && !Array.isArray(value) ? value : {};
export const openIssues = (passport: RegisterAsset) => passport.records.filter(record=>data(record.revisions[0]?.payload).status==="OPEN");
export async function latestRecords(passportId:string, filters?:{effective?: Date; knowledge?:Date}) {
  const records=await db.record.findMany({where:{passportId},include:{revisions:{
    orderBy:{version:"desc"},
  }}});
  return records.flatMap(record=>{
    const revision = record.revisions.find(item=>(!filters?.knowledge || item.recordedAt<=filters.knowledge)&&(!filters?.effective || !item.effectiveAt || item.effectiveAt<=filters.effective));
    return revision && !revision.tombstone ? [{...record,revision,payload:data(revision.payload)}] : [];
  });
}
