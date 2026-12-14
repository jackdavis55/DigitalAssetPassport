import { describe, expect, it } from "vitest";
import { coverage, supplierScope } from "../../src/lib/domain";

describe("project evidence and supplier scope", () => {
  it("counts only accepted applicable mandatory records", () => {
    const item = { mandatory: true, applicability: "APPLICABLE", submissions: [{ status: "ACCEPTED" }] };
    expect(coverage([item, { ...item, applicability: "UNKNOWN" }, { ...item, mandatory: false }, { ...item, submissions: [{ status: "SUPERSEDED" }] }])).toEqual({ accepted: 1, required: 2 });
    expect(coverage([])).toEqual({ accepted: 0, required: 0 });
  });
  it("requires a supplier assignment and fails closed for missing assignments", () => {
    expect(supplierScope("SUPPLIER", "s1")).toEqual({ supplierId: "s1" });
    expect(supplierScope("SUPPLIER", null)).toHaveProperty("supplierId");
    expect(supplierScope("AUDITOR", null)).toEqual({});
  });
});
