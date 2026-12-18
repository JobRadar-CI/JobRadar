import { describe, expect, it } from "vitest";
import {
  ADMIN_NAV,
  canOpen,
  isStaffRole,
  STAFF_ROLES,
} from "@/lib/admin/roles";

describe("back-office roles (M10)", () => {
  it("admins open every section", () => {
    for (const item of ADMIN_NAV)
      expect(canOpen("admin", item.section)).toBe(true);
  });

  it("a moderator moderates offers and companies, nothing about money", () => {
    expect(canOpen("moderator", "dashboard")).toBe(true);
    expect(canOpen("moderator", "jobs")).toBe(true);
    expect(canOpen("moderator", "companies")).toBe(true);
    expect(canOpen("moderator", "payments")).toBe(false);
    expect(canOpen("moderator", "plans")).toBe(false);
    expect(canOpen("moderator", "system")).toBe(false);
    expect(canOpen("moderator", "team")).toBe(false);
    expect(canOpen("moderator", "settings")).toBe(false);
    expect(canOpen("moderator", "users")).toBe(false);
  });

  it("support handles messages and reads users, nothing else to change", () => {
    expect(canOpen("support", "messages")).toBe(true);
    expect(canOpen("support", "users")).toBe(true);
    expect(canOpen("support", "team")).toBe(false);
    expect(canOpen("support", "testimonials")).toBe(false);
    expect(canOpen("support", "payments")).toBe(false);
    expect(canOpen("support", "waitlist")).toBe(false);
    expect(canOpen("support", "compliance")).toBe(false);
  });

  it("a viewer only reads", () => {
    const open = ADMIN_NAV.filter((i) => canOpen("viewer", i.section)).map(
      (i) => i.section,
    );
    expect(open).toEqual(["dashboard", "users", "journal"]);
  });

  it("only the four back-office roles are staff", () => {
    expect(STAFF_ROLES).toEqual(["admin", "moderator", "support", "viewer"]);
    expect(isStaffRole("candidate")).toBe(false);
    expect(isStaffRole("recruiter")).toBe(false);
    expect(isStaffRole(undefined)).toBe(false);
  });
});
