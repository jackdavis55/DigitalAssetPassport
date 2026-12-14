import { Document, Page, StyleSheet, Text, View, Image as PdfImage, renderToBuffer } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { label } from "@/lib/domain";
import type { Manifest } from "./exports";
const styles=StyleSheet.create({
  page:{padding:38,color:"#172436",fontSize:10,fontFamily:"Helvetica"},
  top:{color:"#0369a1",fontSize:10,marginBottom:10},
  title:{fontSize:23,marginBottom:12},
  subtitle:{fontSize:14,marginTop:16,marginBottom:6},
  item:{marginBottom:5,lineHeight:1.35},
  note:{fontSize:9,color:"#475569",marginTop:14},
  panel:{padding:12,backgroundColor:"#edf4f9",marginTop:12},
  footer:{position:"absolute",bottom:20,left:38,right:38,color:"#475569",fontSize:8},
  qr:{width:100,height:100,marginTop:12},
  hero:{width:220,height:134,marginTop:12,objectFit:"contain"},
});
export async function renderPassportPdf(manifest:Manifest,format:string,identityUrl:string,hero?:string){
  const {passport}=manifest;
  const qr=await QRCode.toDataURL(identityUrl,{width:256,margin:2});
  return renderToBuffer(<Document title={passport.code+" · AssetPassport"}><Page size="A4" style={styles.page} wrap>
    <Text style={styles.top}>ASSETPASSPORT / DEMONSTRATION DATA</Text><Text style={styles.title}>{passport.title}</Text>
    <Text style={styles.item}>{passport.code} · {passport.project} · Reference revision {passport.revision}</Text>
    <View style={styles.panel}><Text style={styles.item}>Permanent ID: {passport.id}</Text><Text style={styles.item}>Asset tag: {passport.tag} · Serial: {passport.serial??"Not recorded"}</Text><Text style={styles.item}>Recorded stage: {label(passport.stage)} · Passport revision: {passport.version}</Text><Text style={styles.item}>Issued UTC: {manifest.generatedAt}</Text></View>
    {hero&&<PdfImage src={hero} style={styles.hero}/>}<PdfImage src={qr} style={styles.qr}/>
    {format!=="identity"&&<><Text style={styles.subtitle}>Administrative evidence</Text><Text style={styles.item}>{manifest.coverage.required?`${manifest.coverage.accepted} of ${manifest.coverage.required} applicable mandatory records accepted`:"N/A"} · {label(manifest.status)}</Text>
      <Text style={styles.subtitle}>Open exceptions and prerequisites</Text>{[...manifest.exceptions.map(item=>item.reference+" · "+item.title),...manifest.missing].map((item,index)=><Text key={index} style={styles.item}>{item}</Text>)}
      <Text style={styles.subtitle}>{format==="timeline"?"Recorded events":"Evidence index and revisions"}</Text>
      {format==="timeline"?manifest.records.filter(item=>item.event).map(item=><Text key={item.revisionId} style={styles.item}>{item.effective} · {item.reference} · {item.title} · {item.planned?"Planned":"Actual"} · revision {item.version}</Text>):manifest.evidence.map(item=><View key={item.code} wrap={false}><Text style={styles.item}>{item.code} · {item.title}</Text>{item.revisions.map(revision=><Text key={revision.id} style={styles.item}>R{revision.revision} · {label(revision.status)} · {revision.filename}{"\n"}SHA-256 {revision.sha256}</Text>)}</View>)}
    </>}
    <Text style={styles.note}>Fictional administrative evidence. Recorded dispositions do not constitute nuclear safety approval.</Text>
    <Text fixed style={styles.footer} render={({pageNumber,totalPages})=>`DEMONSTRATION DATA · ${passport.code} · ${pageNumber} / ${totalPages}`}/>
  </Page></Document>);
}
