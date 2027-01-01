import { describe, expect, it } from "vitest";
import { oauthRedirectTo } from "./oauth";

describe("oauthRedirectTo", () => {
  it("keeps the app path on the site origin", () => {
    expect(oauthRedirectTo("account", "https://eyad16956-ux.github.io", "/salati-v2/")).toBe(
      "https://eyad16956-ux.github.io/salati-v2/account",
    );
  });

  it("returns the app root when no path is given", () => {
    expect(oauthRedirectTo("", "https://eyad16956-ux.github.io", "/salati-v2/")).toBe(
      "https://eyad16956-ux.github.io/salati-v2/",
    );
  });

  it("trims slashes so the URL never doubles up", () => {
    expect(oauthRedirectTo("/account/", "https://x.dev", "salati-v2")).toBe(
      "https://x.dev/salati-v2/account/",
    );
  });

  it("works on a root deployment", () => {
    expect(oauthRedirectTo("account", "https://example.com", "/")).toBe(
      "https://example.com/account",
    );
  });
});
