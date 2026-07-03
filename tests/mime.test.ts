import { describe, expect, it } from "vitest";
import {
  buildRawMessage,
  decodeBase64Url,
  extractPlainTextBody,
  getHeader,
} from "../src/services/mime";

function toBase64Url(text: string): string {
  return Buffer.from(text, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

describe("decodeBase64Url", () => {
  it("round-trips UTF-8 text", () => {
    const original = "こんにちは、田中様";
    expect(decodeBase64Url(toBase64Url(original))).toBe(original);
  });
});

describe("getHeader", () => {
  it("finds a header case-insensitively", () => {
    const payload = { headers: [{ name: "Subject", value: "Hello" }] };
    expect(getHeader(payload, "subject")).toBe("Hello");
    expect(getHeader(payload, "Missing")).toBeUndefined();
  });
});

describe("extractPlainTextBody", () => {
  it("reads a top-level text/plain body", () => {
    const payload = {
      mimeType: "text/plain",
      body: { data: toBase64Url("plain body text") },
    };
    expect(extractPlainTextBody(payload)).toBe("plain body text");
  });

  it("prefers text/plain among multipart parts", () => {
    const payload = {
      mimeType: "multipart/alternative",
      parts: [
        { mimeType: "text/html", body: { data: toBase64Url("<p>hi</p>") } },
        { mimeType: "text/plain", body: { data: toBase64Url("hi plain") } },
      ],
    };
    expect(extractPlainTextBody(payload)).toBe("hi plain");
  });

  it("falls back to stripped HTML when no text/plain part exists", () => {
    const payload = {
      mimeType: "text/html",
      body: { data: toBase64Url("<p>田中様</p><br>本文") },
    };
    expect(extractPlainTextBody(payload)).toContain("田中様");
  });

  it("returns empty string when payload is undefined", () => {
    expect(extractPlainTextBody(undefined)).toBe("");
  });
});

describe("buildRawMessage", () => {
  it("produces a base64url RFC822 message containing headers and body", () => {
    const raw = buildRawMessage({
      to: "tanaka@example.com",
      subject: "件名テスト",
      body: "田中様\n\nお世話になっております。",
    });

    const decoded = Buffer.from(
      raw.replace(/-/g, "+").replace(/_/g, "/"),
      "base64"
    ).toString("utf8");

    expect(decoded).toContain("To: tanaka@example.com");
    expect(decoded).toContain("Subject: =?UTF-8?B?");
    expect(decoded).toContain("Content-Transfer-Encoding: base64");

    const bodyBase64 = decoded.split("\r\n\r\n")[1];
    const decodedBody = Buffer.from(
      bodyBase64.replace(/\r\n/g, ""),
      "base64"
    ).toString("utf8");
    expect(decodedBody).toBe("田中様\n\nお世話になっております。");
  });
});
