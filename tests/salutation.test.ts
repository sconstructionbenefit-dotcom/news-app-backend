import { describe, expect, it } from "vitest";
import { extractSalutation } from "../src/services/salutation";

describe("extractSalutation", () => {
  it("extracts a Japanese honorific salutation", () => {
    const body = "田中様\n\nいつもお世話になっております。";
    const result = extractSalutation(body);
    expect(result).toEqual({ line: "田中様", name: "田中" });
  });

  it("extracts a 各位 salutation", () => {
    const result = extractSalutation("関係者各位\n\nお疲れ様です。");
    expect(result?.line).toBe("関係者各位");
    expect(result?.name).toBe("関係者");
  });

  it("extracts an English Dear salutation", () => {
    const result = extractSalutation("Dear Mr. Smith,\n\nThanks for reaching out.");
    expect(result).toEqual({ line: "Dear Mr. Smith,", name: "Mr. Smith" });
  });

  it("extracts an English Hi salutation", () => {
    const result = extractSalutation("Hi Jane,\nHope you're well.");
    expect(result?.name).toBe("Jane");
  });

  it("skips leading blank lines and finds the greeting", () => {
    const result = extractSalutation("\n\n  \n佐藤様\n本文です。");
    expect(result?.line).toBe("佐藤様");
  });

  it("returns null when no salutation pattern is found", () => {
    const result = extractSalutation("これは通常の本文です。挨拶なし。");
    expect(result).toBeNull();
  });

  it("only looks at the first few lines", () => {
    const body = Array.from({ length: 10 }, (_, i) => `line ${i}`).join("\n") + "\n田中様";
    const result = extractSalutation(body);
    expect(result).toBeNull();
  });
});
