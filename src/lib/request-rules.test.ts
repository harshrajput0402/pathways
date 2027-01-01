import { describe, expect, it } from "vitest";
import { canAssignProvider, canRemoveProvider, isAllowedTransition } from "./request-rules";

describe("request status transitions", () => {
  it("allows only the next step in the intake lifecycle", () => {
    expect(isAllowedTransition("new", "contacted")).toBe(true);
    expect(isAllowedTransition("contacted", "matched")).toBe(true);
    expect(isAllowedTransition("matched", "closed")).toBe(true);
    expect(isAllowedTransition("new", "matched")).toBe(false);
    expect(isAllowedTransition("closed", "new")).toBe(false);
    expect(isAllowedTransition("closed", "contacted")).toBe(false);
  });
});

describe("advisor assignment rules", () => {
  it("allows active advisors only on open requests", () => {
    expect(canAssignProvider("contacted", true)).toBe(true);
    expect(canAssignProvider("closed", true)).toBe(false);
    expect(canAssignProvider("new", false)).toBe(false);
  });

  it("prevents removing an advisor after a request is matched or closed", () => {
    expect(canRemoveProvider("new")).toBe(true);
    expect(canRemoveProvider("contacted")).toBe(true);
    expect(canRemoveProvider("matched")).toBe(false);
    expect(canRemoveProvider("closed")).toBe(false);
  });
});
