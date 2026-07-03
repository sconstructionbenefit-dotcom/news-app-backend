import { OAuth2Client } from "google-auth-library";
import { gmailClientFor } from "../lib/googleClient";
import { extractPlainTextBody, getHeader, buildRawMessage } from "./mime";
import { extractSalutation, SalutationResult } from "./salutation";

export interface EmailSummary {
  id: string;
  threadId: string;
  subject?: string;
  to?: string;
  date?: string;
  snippet?: string;
}

export interface ReusableEmailData {
  messageId: string;
  to: string;
  subject: string;
  bodyText: string;
  salutation: SalutationResult | null;
}

export interface CreatedDraft {
  draftId: string;
  messageId?: string;
  composeUrl: string;
}

export async function searchPastEmails(
  auth: OAuth2Client,
  params: { q?: string; scope?: "sent" | "all"; maxResults?: number }
): Promise<EmailSummary[]> {
  const gmail = gmailClientFor(auth);
  const query = [
    params.scope === "all" ? undefined : "in:sent",
    params.q,
  ]
    .filter(Boolean)
    .join(" ");

  const listRes = await gmail.users.messages.list({
    userId: "me",
    q: query || undefined,
    maxResults: params.maxResults ?? 20,
  });

  const messages = listRes.data.messages ?? [];

  const details = await Promise.all(
    messages.map((m) =>
      gmail.users.messages.get({
        userId: "me",
        id: m.id as string,
        format: "metadata",
        metadataHeaders: ["Subject", "To", "Date"],
      })
    )
  );

  return details.map((d) => ({
    id: d.data.id as string,
    threadId: d.data.threadId as string,
    subject: getHeader(d.data.payload, "Subject"),
    to: getHeader(d.data.payload, "To"),
    date: getHeader(d.data.payload, "Date"),
    snippet: d.data.snippet ?? undefined,
  }));
}

export async function getReusableEmailData(
  auth: OAuth2Client,
  messageId: string
): Promise<ReusableEmailData> {
  const gmail = gmailClientFor(auth);
  const res = await gmail.users.messages.get({
    userId: "me",
    id: messageId,
    format: "full",
  });

  const payload = res.data.payload;
  const to = getHeader(payload, "To") ?? "";
  const subject = getHeader(payload, "Subject") ?? "";
  const bodyText = extractPlainTextBody(payload);
  const salutation = extractSalutation(bodyText);

  return { messageId, to, subject, bodyText, salutation };
}

export async function createDraft(
  auth: OAuth2Client,
  opts: { to: string; subject: string; body: string }
): Promise<CreatedDraft> {
  const gmail = gmailClientFor(auth);
  const raw = buildRawMessage(opts);

  const res = await gmail.users.drafts.create({
    userId: "me",
    requestBody: { message: { raw } },
  });

  const draftId = res.data.id as string;
  const messageId = res.data.message?.id ?? undefined;

  return {
    draftId,
    messageId,
    composeUrl: `https://mail.google.com/mail/u/0/#drafts?compose=${messageId ?? draftId}`,
  };
}
