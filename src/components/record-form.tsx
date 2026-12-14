import { MutationForm } from "./mutation-form";
import { label } from "@/lib/domain";
import { recordKinds } from "@/services/records";
export function RecordForm({id,kind,files=[]}:{id:string;kind:string;files?:{id:string;name:string}[]}) {
  const kinds=kind==="quality"?["inspection","tests","certificates","condition"]:kind==="storage"?["storage","preservation","condition"]:kind==="transport"?["transport","custody"]:[kind];
  if(!kinds.every(value=>recordKinds.some(item=>item===value))) return null;
  return <details className="panel"><summary>Record {label(kind).toLowerCase()} entry</summary><MutationForm url={"/api/passports/"+id+"/records"} submit="Save record">
    <label>Record type<select name="kind">{kinds.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></label>
    <label>Reference<input name="reference" required/></label><label>Title<input name="title" required/></label><label>Effective date<input type="date" name="effective"/></label>
    {["transport","storage","manufacturing"].includes(kind)&&<label>End date<input type="date" name="end"/></label>}
    {["issues","preservation","storage"].includes(kind)&&<><label>Due date<input type="date" name="due"/></label><label>Owner<input name="owner"/></label></>}
    {["transport","custody"].includes(kind)&&<><label>From party / facility<input name="from"/></label><label>To party / facility<input name="to"/></label></>}
    {kind==="storage"&&<label>Facility<input name="facility" placeholder="DEMO-F02"/></label>}
    {kind==="quality"&&<><label>Property<input name="property"/></label><label>Reported value / text<input name="value"/></label><label>Unit<input name="unit"/></label><label>Sample reference<input name="sample"/></label><label>Laboratory<input name="laboratory"/></label></>}
    {kind==="issues"&&<label>Blocks administrative handover<select name="blocking"><option value="no">No</option><option value="yes">Yes</option></select></label>}
    <label>Status<select name="status">{["RECORDED","OPEN","CLOSED","PENDING","VERIFIED","DISPUTED"].map(value=><option value={value} key={value}>{label(value)}</option>)}</select></label>
    <label>Organisation<input name="organisation"/></label><label>External source reference<input name="source"/></label>
    {files.length>0&&<label>Source file<select name="fileId"><option value="">No attachment</option>{files.map(file=><option key={file.id} value={file.id}>{file.name}</option>)}</select></label>}
    <label>Notes<input name="notes" maxLength={2000}/></label><label>Expected revision<input name="expected" type="number" min="0" defaultValue="0"/></label>
  </MutationForm></details>;
}
