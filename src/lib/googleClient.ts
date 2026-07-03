import { google } from "googleapis";
import { env } from "../config/env";
import { prisma } from "./prisma";
import { decryptToken, encryptToken } from "./crypto";

export const GMAIL_SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.compose",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
];

export function createOAuthClient() {
  return new google.auth.OAuth2(
    env.googleClientId,
    env.googleClientSecret,
    env.googleRedirectUri
  );
}

export function buildAuthUrl(): string {
  const client = createOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: GMAIL_SCOPES,
  });
}

/**
 * Builds an OAuth2 client authorized for a given user, refreshing and
 * persisting the access token transparently when Google rotates it.
 */
export async function getAuthorizedClientForUser(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const client = createOAuthClient();

  client.setCredentials({
    access_token: decryptToken(user.encryptedAccessToken),
    refresh_token: user.encryptedRefreshToken
      ? decryptToken(user.encryptedRefreshToken)
      : undefined,
    expiry_date: user.tokenExpiryDate?.getTime(),
  });

  client.on("tokens", async (tokens) => {
    const data: {
      encryptedAccessToken?: string;
      encryptedRefreshToken?: string;
      tokenExpiryDate?: Date;
    } = {};
    if (tokens.access_token) {
      data.encryptedAccessToken = encryptToken(tokens.access_token);
    }
    if (tokens.refresh_token) {
      data.encryptedRefreshToken = encryptToken(tokens.refresh_token);
    }
    if (tokens.expiry_date) {
      data.tokenExpiryDate = new Date(tokens.expiry_date);
    }
    if (Object.keys(data).length > 0) {
      await prisma.user.update({ where: { id: user.id }, data });
    }
  });

  return client;
}

export function gmailClientFor(auth: InstanceType<typeof google.auth.OAuth2>) {
  return google.gmail({ version: "v1", auth });
}
