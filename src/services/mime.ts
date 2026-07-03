import { gmail_v1 } from "googleapis";

export function decodeBase64Url(data: string): string {
  const normalized = data.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(normalized, "base64").toString("utf8");
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

/** Walks a Gmail message payload to find the best plain-text representation of the body. */
export function extractPlainTextBody(
  payload?: gmail_v1.Schema$MessagePart
): string {
  if (!payload) return "";

  if (payload.mimeType === "text/plain" && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }

  if (payload.parts && payload.parts.length > 0) {
    const plainPart = payload.parts.find(
      (part) => part.mimeType === "text/plain" && part.body?.data
    );
    if (plainPart?.body?.data) {
      return decodeBase64Url(plainPart.body.data);
    }
    for (const part of payload.parts) {
      const nested = extractPlainTextBody(part);
      if (nested) return nested;
    }
  }

  if (payload.mimeType === "text/html" && payload.body?.data) {
    return stripHtml(decodeBase64Url(payload.body.data));
  }

  return "";
}

export function getHeader(
  payload: gmail_v1.Schema$MessagePart | undefined,
  name: string
): string | undefined {
  return payload?.headers?.find(
    (h) => h.name?.toLowerCase() === name.toLowerCase()
  )?.value ?? undefined;
}

function encodeHeaderValue(value: string): string {
  if (/^[\x00-\x7F]*$/.test(value)) return value;
  return `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

function base64UrlEncode(buffer: Buffer): string {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** Builds a base64url-encoded RFC822 message suitable for Gmail's drafts.create `raw` field. */
export function buildRawMessage(opts: {
  to: string;
  subject: string;
  body: string;
  from?: string;
}): string {
  const encodedBody = Buffer.from(opts.body, "utf8")
    .toString("base64")
    .replace(/(.{76})/g, "$1\r\n");

  const headerLines = [
    opts.from ? `From: ${opts.from}` : undefined,
    `To: ${opts.to}`,
    `Subject: ${encodeHeaderValue(opts.subject)}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
  ].filter((line): line is string => Boolean(line));

  const message = `${headerLines.join("\r\n")}\r\n\r\n${encodedBody}`;
  return base64UrlEncode(Buffer.from(message, "utf8"));
}
