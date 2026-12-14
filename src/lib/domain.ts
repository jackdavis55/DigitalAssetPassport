export const demoDate = process.env.DEMO_REFERENCE_DATE ?? "2032-06-15";
export const stages = ["REGISTERED","MANUFACTURING","FACTORY_REVIEW","IN_TRANSIT","RECEIVED","STORAGE","INSTALLATION_RECORDS","COMMISSIONING_RECORDS","HANDOVER_REVIEW","IN_SERVICE","RETIRED"];
export const dateLabel = (value: Date | null) => value?.toISOString().slice(0,10) ?? "Not recorded";
export const label = (value: string) => value.toLowerCase().replaceAll("_"," ").replace(/^./, first => first.toUpperCase());
export function coverage(requirements: { mandatory: boolean; applicability: string; submissions: { status: string }[] }[]) {
  const required = requirements.filter(item => item.mandatory && item.applicability === "APPLICABLE");
  return { accepted: required.filter(item => item.submissions.some(submission => submission.status === "ACCEPTED")).length, required: required.length };
}
export function supplierScope(role: string, supplierId: string | null) {
  return role === "SUPPLIER" ? { supplierId: supplierId ?? "00000000-0000-0000-0000-000000000000" } : {};
}
export function textValue(value: unknown, fallback = "Not recorded") {
  return typeof value === "string" && value ? value : fallback;
}
