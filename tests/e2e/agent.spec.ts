import { expect, test } from "@playwright/test";

test.describe("Radar et candidatures", () => {
  test("Radar ne répond qu’aux personnes connectées", async ({ request }) => {
    const response = await request.post("/api/agent", {
      data: { message: "Bonjour" },
    });
    expect(response.status()).toBe(401);
    expect((await response.json()).error).toContain("Connecte-toi");
  });

  test("le CV adapté n’est jamais servi à un visiteur", async ({ request }) => {
    const response = await request.get(
      "/api/cv/pdf?candidature=00000000-0000-4000-8000-000000000000",
      { maxRedirects: 0 },
    );
    // To the login page, or to an error page when the database is not configured (CI):
    // never to a file.
    expect(response.status()).toBe(303);
    const location = response.headers().location ?? "";
    expect(location).not.toContain("/storage/");
    expect(location).toMatch(/\/connexion|erreur=/);
  });
});
