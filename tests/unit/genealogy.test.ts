import { expect,it } from "vitest";
import { createsCycle } from "../../src/lib/genealogy";
it("rejects direct and transitive cycles, and tolerates already cyclic input",()=>{
  const edges=[{fromId:"a",toId:"b"},{fromId:"b",toId:"c"}];
  expect(createsCycle(edges,"c","a")).toBe(true);
  expect(createsCycle(edges,"a","a")).toBe(true);
  expect(createsCycle(edges,"a","c")).toBe(false);
  expect(createsCycle([...edges,{fromId:"c",toId:"a"}],"d","a")).toBe(false);
});
