import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync("supabase/templates/link.html", "utf8");

describe("sign-in e-mail template", () => {
  it("links to the app with a token hash, so any browser can open it", () => {
    expect(html).toContain(
      'href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email"',
    );
    expect(html).not.toContain(".ConfirmationURL");
  });
});
