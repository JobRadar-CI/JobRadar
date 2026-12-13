import { expect, test } from "@playwright/test";

test.describe("Tâches planifiées", () => {
  test("la collecte des offres refuse un appel sans secret", async ({
    request,
  }) => {
    for (const method of ["get", "post"] as const) {
      const response = await request[method]("/api/cron/jobs", {
        headers: { authorization: "Bearer mauvais-secret-de-test-1234" },
      });
      expect(response.status()).toBe(401);
    }
  });

  test("le calcul des correspondances refuse un appel sans secret", async ({
    request,
  }) => {
    for (const method of ["get", "post"] as const) {
      const response = await request[method]("/api/cron/matches", {
        headers: { authorization: "Bearer mauvais-secret-de-test-1234" },
      });
      expect(response.status()).toBe(401);
    }
  });
});
