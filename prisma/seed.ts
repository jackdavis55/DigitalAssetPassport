import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import type { EvidenceStatus, Role, Prisma } from "@prisma/client";
import { db } from "../src/lib/db";
import { hashPassword } from "../src/lib/password";
import { storage } from "../src/lib/storage";

const id = (key: string) => {
  const hash = createHash("sha256").update(key).digest("hex");
  return [hash.slice(0,8),hash.slice(8,12),"4"+hash.slice(13,16),"8"+hash.slice(17,20),hash.slice(20,32)].join("-");
};
const date = (value: string) => new Date(value + "T00:00:00.000Z");
const seededAt = date("2032-06-15");
const suppliers = ["Northmere Thermal Fabrication","Fenbridge Structural Systems","Alder Quay Mechanical","Greyhaven Air Systems","Meridian Fen Electrical","Eastmere Instrument Services","Wrenford Industrial Handling","Northshore Heavy Engineering"];
const groups = ["Heat transfer equipment group","Auxiliary mechanical equipment group","Electrical services group","Instrumentation services group","Structural and handling equipment group"];
const components = [
  [1,"Steam generator assembly (illustrative)",1,"B","FACTORY_REVIEW",5,"Missing signed inspection index"],
  [1,"Heat transfer equipment support frame",2,"A","RECEIVED",6,""],
  [2,"Auxiliary pump skid",3,"C","MANUFACTURING",3,"Supplier record revision mismatch"],
  [2,"Service water valve assembly",3,"A","FACTORY_REVIEW",4,"Certificate review pending"],
  [2,"Ventilation equipment skid",4,"B","IN_TRANSIT",6,""],
  [3,"Electrical distribution cabinet",5,"B","RECEIVED",6,""],
  [3,"Cable support assembly",2,"A","INSTALLATION_RECORDS",5,"Installation record pending"],
  [3,"Auxiliary power enclosure",5,"A","FACTORY_REVIEW",4,"Document index incomplete"],
  [4,"Instrument mounting assembly",6,"A","MANUFACTURING",2,""],
  [4,"Monitoring equipment cabinet",6,"C","RECEIVED",6,""],
  [5,"Prefabricated structural frame",2,"B","HANDOVER_REVIEW",6,""],
  [5,"Equipment handling fixture",7,"A","FACTORY_REVIEW",5,"Reviewer response pending"],
  [2,"Utility pipework support assembly",3,"A","REGISTERED",0,""],
  [3,"Lighting distribution assembly",5,"A","INSTALLATION_RECORDS",6,""],
  [5,"Access platform assembly",7,"B","HANDOVER_REVIEW",6,""],
  [1,"Reactor pressure vessel (illustrative identity only)",8,"DEMO-C","STORAGE",10,""],
] as const;
const baseEvidence = ["Approved reference document index","Supplier material/component declaration","Manufacturing record index","Inspection record index","Factory review record","Handover information index"];
const vesselEvidence = ["Source declaration","Heat identity","Certificate","Manufacturing index","Inspection index","Release record","Dispatch condition","Receipt condition","Custody acknowledgement","Preservation plan","Preservation review","Environmental review"];
const generatedCovers: Record<string,string> = {
  "NG-RPV-001":"Generic steel pressure vessel on transport cradles in a fictional warehouse",
  "NG-P003":"Industrial centrifugal pump and motor mounted on a steel skid",
  "NG-P006":"Closed slate-grey electrical distribution cabinet in a workshop",
};
const pad = (number: number, width = 2) => String(number).padStart(width,"0");

async function seed() {
  const roles = [["admin","Project administrator","ADMIN"],["reviewer","Quality reviewer","REVIEWER"],["supplier","Northshore contributor","SUPPLIER"],["coordinator","Handover coordinator","COORDINATOR"],["auditor","Project auditor","AUDITOR"],["viewer","Project viewer","VIEWER"]] as const;
  for (const [key,name] of roles) await db.user.upsert({ where: { id: id(key) }, update: {}, create: { id: id(key), email: key + "@modulepass.test", name, passwordHash: hashPassword("NorthGare2032!", id(key)) } });
  for (const deployment of ["FOAK","NOAK"]) {
    const projectId = id(deployment);
    const foak = deployment === "FOAK";
    await db.project.upsert({ where: { id: projectId }, update: {}, create: { id: projectId, code: "NG-SMR-" + deployment, name: "North Gare SMR", unit: foak ? "NG-U01" : "NG-U02", deployment } });
    for (const [index,name] of suppliers.entries()) {
      const supplierId = id(deployment + "supplier" + (index + 1));
      await db.supplier.upsert({ where: { id: supplierId }, update: {}, create: { id: supplierId, projectId, name, code: "S" + pad(index + 1) } });
    }
    for (const [key,,role] of roles) {
      const userId = id(key);
      if (!foak && role === "SUPPLIER") continue;
      await db.membership.upsert({ where: { projectId_userId: { projectId,userId } }, update: {}, create: { projectId,userId,role: role as Role, supplierId: role === "SUPPLIER" ? id(deployment + "supplier8") : null } });
    }
    for (const type of ["Module","Pressure equipment","Mechanical","Electrical","Structural","Instrumentation"]) {
      const templateId = id(deployment + type);
      await db.template.upsert({ where: { id: templateId }, update: {}, create: { id: templateId, projectId, type, version: 1, definition: { fields: [{ key: "design", label: "Declared design context", value: "Generic illustrative identity", required: true },{ key: "verification", label: "External verification reference", value: null, required: false, applicable: type !== "Module" }], requirements: type === "Module" ? [] : type === "Pressure equipment" ? vesselEvidence : baseEvidence } } });
    }
    if (foak) for (const [index,title] of groups.entries()) {
      const code = "NG-M" + pad(index + 1);
      const passportId = id(code);
      await db.passport.upsert({ where:{id:passportId}, update:{}, create:{ id:passportId, projectId, templateId:id(deployment+"Module"), code, tag:code, title, type:"Module", stage:"REGISTERED", referenceRevision:"A", createdAt:seededAt, updatedAt:seededAt } });
      await art(passportId, code, index + 20, 0);
    }
    for (const [index,[group,title,supplier,referenceRevision,stage,accepted,issue]] of components.entries()) {
      if (!foak && ![0,2,5,15].includes(index)) continue;
      const vessel = index === 15;
      const originalCode = vessel ? "NG-RPV-001" : "NG-P" + pad(index+1,3);
      const code = foak ? originalCode : originalCode.replace("NG-", "NG-NOAK-");
      const passportId = id(code);
      const type = vessel ? "Pressure equipment" : ["Mechanical","Mechanical","Electrical","Instrumentation","Structural"][group-1];
      await db.passport.upsert({ where: { id:passportId }, update:{}, create:{
        id:passportId, projectId, code, title, type, supplierId:id(deployment+"supplier"+supplier), templateId:id(deployment+type),
        parentId:foak ? id("NG-M"+pad(group)) : null, equivalentId:foak ? null : id(originalCode),
        tag:(foak ? "NG-U01" : "NG-U02")+"-A"+pad(index+1,4),
        serial:foak ? (vessel ? "DEMO-NSH-0041" : "DEMO-SN-"+pad(index+1,4)) : "DEMO-NOAK-"+pad(index+1,4),
        stage:foak ? stage : "REGISTERED", referenceRevision:foak ? referenceRevision : "A", version:foak && vessel ? 6 : 1,
        manufactureDate:foak && vessel ? date("2031-10-14") : null, custodian:foak && vessel ? "North Gare Project (fictional)" : null, createdAt:seededAt,updatedAt:seededAt,
      } });
      await art(passportId,code,index+(foak?0:30),0);
      if (foak && Object.hasOwn(generatedCovers,code)) await generatedCover(passportId,code);
      if (foak && vessel) for (let image=1;image<=4;image++) await art(passportId,code,index,image);
      const requirements = vessel ? vesselEvidence : baseEvidence;
      for (const [offset,title] of requirements.entries()) {
        const requirementCode = "E"+pad(offset+1);
        const requirementId = id(code+requirementCode);
        await db.requirement.upsert({where:{id:requirementId},update:{},create:{id:requirementId,passportId,code:requirementCode,title,dueAt:date(offset%2===0?"2032-06-10":"2032-06-30")}});
        if (!foak || stage === "REGISTERED") continue;
        const covered = index === 0 ? offset !== 3 : offset < accepted;
        const status: EvidenceStatus | null = covered ? "ACCEPTED" : vessel ? "SUBMITTED" : index === 0 ? "CORRECTION_REQUESTED" : [null,"SUBMITTED","CORRECTION_REQUESTED"][(offset+index)%3] as EvidenceStatus | null;
        if (!status) continue;
        const superseded = [2,9].includes(index) && offset === 0;
        if (superseded) await evidence(passportId,code,requirementId,requirementCode,1,"SUPERSEDED");
        await evidence(passportId,code,requirementId,requirementCode,superseded ? 2 : 1,status);
      }
      if (foak && issue) await record(passportId,"issues","NG-ISS-"+pad(index+1,3),"2032-06-08",{ title:issue,status:"OPEN",blocking:true,owner:"Quality reviewer",due:"2032-06-20" });
      if (foak && ["IN_TRANSIT","RECEIVED"].includes(stage)) {
        await record(passportId,"custody",code+"-CT01","2032-05-10",{title:"Recorded dispatch",from:"Fictional supplier",to:"Demo carrier",status:"VERIFIED"});
        if (stage === "RECEIVED") await record(passportId,"custody",code+"-CT02","2032-05-15",{title:"Recorded receipt",from:"Demo carrier",to:"North Gare Project",status:"VERIFIED"});
      }
      if (!foak) {
        const lesson = ["Standardise document naming","Require supplier revision metadata","Verify handover index completeness"][index%3];
        await record(passportId,"learning",code+"-L01","2032-06-12",{title:lesson,status:index===5?"VERIFIED":"PENDING",owner:"Handover coordinator",notes:"Assess applicability for the separate NOAK record."});
      }
      await db.audit.upsert({ where:{id:id(code+"seed")},update:{},create:{ id:id(code+"seed"),projectId,actorId:id("admin"),passportId,entityId:passportId,action:"DEMO_REGISTERED",timestamp:seededAt } });
    }
  }
  await vesselRecords();
  console.log("North Gare demonstration seed complete.");
}

async function file(passportId: string, key: string, name: string, mime: string, kind: string, content: string, metadata: Prisma.InputJsonObject = {}) {
  const data = Buffer.from(content);
  const sha256 = await storage.put(data);
  const fileId = id(key);
  await db.fileObject.upsert({ where:{id:fileId},update:{},create:{ id:fileId,passportId,name,mime,kind,sha256,bytes:data.length,createdAt:seededAt,metadata } });
  return fileId;
}

async function art(passportId:string,code:string,index:number,image:number) {
  const palettes = ["#5bb1c7","#83aebd","#7094bb","#51b3ab","#9f9cc4","#88aabb"];
  const color = palettes[(index+image)%palettes.length];
  const motif = index%6;
  const equipment = index===15 || motif===0
    ? '<path d="M275 132 Q360 68 445 132 L445 299 Q360 365 275 299Z"/><path d="M275 150H445M275 171H445M275 274H445M275 296H445M320 113V82H400V113M320 324V350H400V324"/><path d="M275 210H231V244H275M445 197H487V230H445"/>'
    : motif===1 || motif===4
      ? '<path d="M222 270L294 142H474L516 272L446 329H251Z"/><path d="M222 270H464L516 272M294 142L346 211H501M346 211L251 329M401 142L446 329M263 273L448 148"/>'
      : '<path d="M232 145L446 113L504 153V291L446 323L232 304Z"/><path d="M232 145L446 170L504 153M446 170V323M257 180L417 199V284L257 267Z"/><circle cx="335" cy="231" r="33"/><path d="M256 313V332M475 309V332"/>';
  const illustration = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 440"><defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#243e54" stroke-width="1"/></pattern></defs><path fill="#101e30" d="M0 0h720v440H0z"/><path fill="url(#grid)" d="M0 0h720v440H0z"/><path d="M42 75V42H75M645 42H678V75M42 365V398H75M645 398H678V365" fill="none" stroke="#54718a"/><g transform="translate(${image*9} ${image*-4})" fill="#213c51" stroke="${color}" stroke-width="3" stroke-linejoin="round">${equipment}</g><path d="M180 356H540M360 65V367" stroke="#54718a" stroke-dasharray="5 7"/><text x="51" y="66" fill="#a8b8cc" font-size="13" font-family="monospace">${code} / VIEW ${pad(image+1)}</text><text x="51" y="383" fill="#a8b8cc" font-size="12" font-family="monospace">SYNTHETIC ILLUSTRATION · DEMONSTRATION DATA</text></svg>`;
  await file(passportId,code+"art"+image,code+"-"+pad(image+1)+".svg","image/svg+xml",image===0?"HERO":"GALLERY",illustration,{caption:image===0?"Illustrative asset identity": ["","Supplier record illustration","Condition record illustration","Receipt record illustration","Storage record illustration"][image], alt:"Synthetic industrial silhouette for "+code,takenAt:image===0?null:"2032-01-"+pad(12+image),organisation:"North Gare demonstration team",rights:"Synthetic demonstration asset",review:"ILLUSTRATIVE"});
}

async function generatedCover(passportId:string,code:string) {
  const content=await readFile(new URL("./art/"+code+".webp",import.meta.url));
  const sha256=await storage.put(content);
  const coverId=id(code+"generated-cover");
  const outlineId=id(code+"art0");
  await db.$transaction(async tx=>{
    const existing=await tx.fileObject.findUnique({where:{id:coverId}});
    if(existing) return;
    const customHero=await tx.fileObject.findFirst({where:{passportId,kind:"HERO",id:{not:outlineId}}});
    await tx.fileObject.updateMany({where:{id:outlineId,kind:"HERO"},data:{kind:"GALLERY"}});
    await tx.fileObject.create({data:{
      id:coverId,passportId,name:code+"-generated.webp",mime:"image/webp",sha256,bytes:content.length,
      kind:customHero?"GALLERY":"HERO",createdAt:seededAt,
      metadata:{caption:"AI-generated illustration · Demonstration data",alt:generatedCovers[code],generated:true,organisation:"North Gare demonstration team",rights:"Synthetic demonstration asset",review:"ILLUSTRATIVE"},
    }});
  });
}

async function evidence(passportId:string, code:string, requirementId:string, requirementCode:string, revision:number, status:EvidenceStatus) {
  const reference = code+"-"+requirementCode+"-R"+pad(revision);
  const submissionId = id(reference);
  const fileId = await file(passportId,reference+"file",reference+".txt","text/plain","EVIDENCE",`DEMONSTRATION DATA\n${reference}\nFictional administrative evidence index. No engineering values or safety disposition.\n`);
  await db.submission.upsert({where:{id:submissionId},update:{},create:{id:submissionId,requirementId,fileId,revision,status,authorId:id("supplier"),submittedAt:date("2032-06-02")}});
  if (status !== "SUBMITTED") await db.decision.upsert({where:{id:id(reference+"decision")},update:{},create:{id:id(reference+"decision"),submissionId,reviewerId:id("reviewer"),outcome:status === "SUPERSEDED" ? "ACCEPTED" : status,rationale:status==="CORRECTION_REQUESTED"?"Fictional index metadata correction requested.":"Administrative evidence index checked for the demonstration.",decidedAt:date("2032-06-04")}});
}

async function record(passportId:string,kind:string,reference:string,effective:string|null,payload:Prisma.InputJsonObject,end?:string,fileId?:string) {
  const recordId = id(passportId+kind+reference);
  await db.record.upsert({where:{id:recordId},update:{},create:{id:recordId,passportId,kind,reference}});
  const revisionId = id(recordId+"1");
  await db.revision.upsert({where:{id:revisionId},update:{},create:{id:revisionId,passportId,recordId,version:1,effectiveAt:effective ? date(effective) : null,endAt:end ? date(end) : null,recordedAt:effective ? date(effective) : seededAt,actorId:id("admin"),payload,fileId}});
  return recordId;
}

async function vesselRecords() {
  const passportId = id("NG-RPV-001");
  const certFile = await file(passportId,"NG-CMTR-001file","NG-CMTR-001-R01.txt","text/plain","EVIDENCE","DEMONSTRATION DATA\nFictional certificate placeholder. Engineering values not supplied.\n");
  const actual = [
    ["provenance","NG-SRC-001","2031-02-12","Material origin registered", {}],
    ["certificates","NG-CMTR-001","2031-03-20","Certificate received",{issuer:"Northshore Heavy Engineering",revision:"01",notes:"Engineering values not supplied"}],
    ["manufacturing","NG-MFG-001","2031-06-16","Manufacturing index submitted",{}],
    ["inspection","NG-INSP-001","2031-09-08","Inspection index received",{}],
    ["manufacturing","NG-REL-001","2031-10-14","Factory release record linked",{}],
    ["storage","NG-ST-001","2031-10-18","Supplier storage opened",{facility:"DEMO-F01",custodian:"Northshore Heavy Engineering"},"2032-01-12"],
    ["condition","NG-PI-001","2031-11-18","Preservation inspection recorded",{}],
    ["environment","NG-NCR-014","2031-12-18","Environmental exception reported",{exception:true,status:"CLOSED"}],
    ["environment","NG-NCR-014-R02","2031-12-21","Authorised disposition record linked",{exception:true,status:"CLOSED"}],
    ["transport","NG-SHP-001","2032-01-12","Historical shipment and custody transfer recorded",{from:"DEMO-F01",to:"DEMO-F02",status:"VERIFIED",organisation:"Fictional demo carrier"},"2032-01-16"],
    ["condition","NG-RCPT-001","2032-01-16","Receipt condition recorded",{organisation:"North Gare Project",notes:"Receipt reference queued for indexing."}],
    ["storage","NG-ST-002","2032-01-17","Site storage opened",{facility:"DEMO-F02",custodian:"North Gare Project",exception:true,notes:"Review candidate for the receipt-to-storage interval."}],
  ] as const;
  for (const [kind,reference,effective,title,details,end] of actual) {
    const recordId = await record(passportId,kind,reference,effective,{title,status:"RECORDED",event:true,...details},end,kind==="certificates" ? certFile : undefined);
    if (reference === "NG-RCPT-001") {
      const revisionId = id(recordId+"2");
      await db.$transaction([
        db.record.update({where:{id:recordId},data:{version:2}}),
        db.revision.upsert({where:{id:revisionId},update:{},create:{id:revisionId,recordId,passportId,version:2,effectiveAt:date(effective),recordedAt:date("2032-02-02"),actorId:id("reviewer"),payload:{title,status:"VERIFIED",event:true,organisation:"North Gare Project",notes:"Later correction links the indexed receipt condition reference."}}}),
      ]);
    }
  }
  for (const kind of ["installation","commissioning","operation","retirement"]) await record(passportId,kind,"NG-PLAN-"+kind.toUpperCase(),null,{title:kind.charAt(0).toUpperCase()+kind.slice(1),planned:true,event:true,status:"PLANNED"});
  await record(passportId,"issues","NG-NCR-014","2031-12-18",{title:"Historical environmental exception",status:"CLOSED",blocking:false});
  await record(passportId,"preservation","NG-PT-001","2032-06-08",{title:"Review preservation evidence index",due:"2032-06-08",status:"OPEN",owner:"Handover coordinator"});
  await record(passportId,"preservation","NG-PT-002","2032-06-25",{title:"Check environmental review metadata",due:"2032-06-25",status:"OPEN",owner:"Quality reviewer"});
  for (const [index,reading] of [43,45,44,46,48,52,68,58,47,45,44].entries()) {
    const day = "2031-12-"+(index+12);
    await record(passportId,"monitoring","DEMO-WH-"+pad(index+1),day,{title:"Fictional warehouse monitoring",metric:"Relative humidity",unit:"%RH",value:String(reading),device:"DEMO-WH",exception:index===6});
    if (index<4) await record(passportId,"monitoring","DEMO-QA-"+pad(index+1),day,{title:"Synthetic calibration series",metric:"Relative humidity",unit:"%RH",value:index===2?null:String(reading-3),device:"DEMO-QA"});
  }
  const nodes = [["NG-SRC-001","SOURCE","Declared source"],["NG-HT-001","HEAT","Heat identity"],["NG-MAT-001","ITEM","Material item"],["NG-RPV-001","ASSET","Asset identity"]];
  for (const [reference,kind,label] of nodes) {
    const nodeId = id("node"+reference);
    await db.genealogyNode.upsert({where:{id:nodeId},update:{},create:{id:nodeId,passportId,reference,kind,label}});
  }
  for (let index=0;index<nodes.length-1;index++) {
    const edgeId = id("edge"+index);
    await db.genealogyEdge.upsert({where:{id:edgeId},update:{},create:{id:edgeId,passportId,fromId:id("node"+nodes[index][0]),toId:id("node"+nodes[index+1][0]),relation:"DOCUMENTED_ASSOCIATION",organisation:"Northshore Heavy Engineering",status:"VERIFIED",effectiveAt:date("2031-03-20"),sourceRevision:id(id(passportId+"certificates"+"NG-CMTR-001")+"1")}});
  }
  await record(passportId,"tests","DEMO-CAL-001","2032-03-01",{title:"Unrelated synthetic calibration record",property:"Calibration reading",value:"1.0500",unit:"arb",sample:"DEMO-QA-01",laboratory:"Fictional QA laboratory",source:"DEMO-CAL p. 1",status:"RECORDED"});
}

seed().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>db.$disconnect());
