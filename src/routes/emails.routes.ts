import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { getAuthorizedClientForUser } from "../lib/googleClient";
import {
  createDraft,
  getReusableEmailData,
  searchPastEmails,
} from "../services/gmail.service";

export const emailsRouter = Router();
emailsRouter.use(requireAuth);

const searchQuerySchema = z.object({
  q: z.string().optional(),
  scope: z.enum(["sent", "all"]).optional(),
  maxResults: z.coerce.number().int().min(1).max(50).optional(),
});

// Search past emails to pick one to reuse from.
emailsRouter.get("/search", async (req, res, next) => {
  try {
    const params = searchQuerySchema.parse(req.query);
    const auth = await getAuthorizedClientForUser(req.userId as string);
    const results = await searchPastEmails(auth, params);
    res.json({ results });
  } catch (err) {
    next(err);
  }
});

// Preview the recipient/subject/salutation that would be reused from a past email.
emailsRouter.get("/:id/reuse", async (req, res, next) => {
  try {
    const auth = await getAuthorizedClientForUser(req.userId as string);
    const data = await getReusableEmailData(auth, req.params.id);
    res.json({
      to: data.to,
      subject: data.subject,
      salutation: data.salutation,
      bodyPreview: data.bodyText.slice(0, 2000),
    });
  } catch (err) {
    next(err);
  }
});

const reuseDraftSchema = z.object({
  to: z.string().min(1).optional(),
  subject: z.string().optional(),
  body: z.string().optional(),
});

// One-click: create a new Gmail draft prefilled with the recipient and
// salutation extracted from a past email.
emailsRouter.post("/:id/reuse", async (req, res, next) => {
  try {
    const overrides = reuseDraftSchema.parse(req.body ?? {});
    const auth = await getAuthorizedClientForUser(req.userId as string);
    const data = await getReusableEmailData(auth, req.params.id);

    const to = overrides.to ?? data.to;
    const subject = overrides.subject ?? data.subject;
    const body =
      overrides.body ?? (data.salutation ? `${data.salutation.line}\n\n` : "");

    if (!to) {
      return res.status(422).json({
        error: "Could not determine a recipient for this draft",
      });
    }

    const draft = await createDraft(auth, { to, subject, body });
    res.status(201).json({ ...draft, to, subject, body });
  } catch (err) {
    next(err);
  }
});
