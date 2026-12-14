import { expect,it } from "vitest";
import { parseMonitoring } from "../../src/lib/monitoring";
it("retains missing readings and flags duplicate keys and invalid units",()=>{
  const result=parseMonitoring("timestamp,device,metric,value,unit\n2031-12-12,QA,humidity,,%RH\n2031-12-12,QA,humidity,39,%RH\n2031-12-13,QA,humidity,43,bad");
  expect(result.rows.map(row=>row.value)).toEqual([null]);
  expect(result.errors).toHaveLength(2);
});
