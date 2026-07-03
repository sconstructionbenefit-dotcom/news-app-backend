import { Router } from "express";
import { google } from "googleapis";
import { buildAuthUrl, createOAuthClient } from "../lib/googleClient";
import { encryptToken } from "../lib/crypto";
import { prisma } from "../lib/prisma";
import { env } from "../config/env";
import { SESSION_COOKIE, requireAuth, signSession } from "../middleware/auth";

export const authRouter = Router();

authRouter.get("/google", (_req, res) => {
  res.redirect(buildAuthUrl());
});

authRouter.get("/google/callback", async (req, res, next) => {
  try {
    const code = req.query.code;
    if (typeof code !== "string") {
      return res.status(400).json({ error: "Missing authorization code" });
    }

    const oauthClient = createOAuthClient();
    const { tokens } = await oauthClient.getToken(code);
    oauthClient.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: "v2", auth: oauthClient });
    const { data: profile } = await oauth2.userinfo.get();

    if (!profile.id || !profile.email || !tokens.access_token) {
      return res.status(502).json({ error: "Failed to fetch Google profile" });
    }

    const user = await prisma.user.upsert({
      where: { googleId: profile.id },
      update: {
        email: profile.email,
        displayName: profile.name ?? undefined,
        encryptedAccessToken: encryptToken(tokens.access_token),
        ...(tokens.refresh_token
          ? { encryptedRefreshToken: encryptToken(tokens.refresh_token) }
          : {}),
        tokenExpiryDate: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : undefined,
      },
      create: {
        googleId: profile.id,
        email: profile.email,
        displayName: profile.name ?? undefined,
        encryptedAccessToken: encryptToken(tokens.access_token),
        encryptedRefreshToken: tokens.refresh_token
          ? encryptToken(tokens.refresh_token)
          : undefined,
        tokenExpiryDate: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : undefined,
      },
    });

    const sessionToken = signSession(user.id);
    res.cookie(SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      secure: env.cookieSecure,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.redirect(env.frontendUrl);
  } catch (err) {
    next(err);
  }
});

authRouter.post("/logout", requireAuth, (_req, res) => {
  res.clearCookie(SESSION_COOKIE);
  res.status(204).send();
});

authRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: req.userId },
      select: { id: true, email: true, displayName: true },
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
});
