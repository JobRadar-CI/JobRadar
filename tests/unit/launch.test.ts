import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/errors/route";
import { ipFrom, withinWindow } from "@/lib/security/ip-limit";

describe("visitor limits", () => {
  it("refuses past the limit, then lets through once the window has passed", () => {
    const t = 1_000_000;
    expect(withinWindow("k1", 2, 60, t)).toBe(true);
    expect(withinWindow("k1", 2, 60, t + 1)).toBe(true);
    expect(withinWindow("k1", 2, 60, t + 2)).toBe(false);
    expect(withinWindow("k2", 2, 60, t + 2)).toBe(true);
    expect(withinWindow("k1", 2, 60, t + 61_000)).toBe(true);
  });

  it("reads the caller address given by the platform", () => {
    expect(ipFrom(new Headers({ "x-real-ip": "1.2.3.4" }))).toBe("1.2.3.4");
    expect(ipFrom(new Headers({ "x-forwarded-for": "5.6.7.8, 9.9.9.9" }))).toBe(
      "5.6.7.8",
    );
    expect(ipFrom(new Headers())).toBe("unknown");
  });
});

describe("browser error reports", () => {
  const send = (body: string) =>
    POST(new Request("https://x.test/api/errors", { method: "POST", body }));

  it("logs the error without personal data and always answers 204", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await send(
      JSON.stringify({
        where: "/profil",
        name: "TypeError",
        message: "échec pour aya@exemple.ci",
      }),
    );
    expect(res.status).toBe(204);
    expect(log).toHaveBeenCalledOnce();
    expect(String(log.mock.calls[0]?.[0])).not.toContain("aya@exemple.ci");
    expect((await send("not json")).status).toBe(204);
    expect((await send("x".repeat(3000))).status).toBe(204);
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});
