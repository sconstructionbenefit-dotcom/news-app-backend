import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { prisma } from "../lib/prisma";
import { getAuthorizedClientForUser } from "../lib/googleClient";
import { createDraft, getReusableEmailData } from "../services/gmail.service";

export const templatesRouter = Router();
templatesRouter.use(requireAuth);

async function findOwnedTemplate(userId: string, id: string) {
  const template = await prisma.template.findFirst({ where: { id, userId } });
  return template;
}

const createTemplateSchema = z.object({
  name: z.string().min(1),
  to: z.string().optional(),
  subject: z.string().optional(),
  bodyText: z.string().optional(),
  sourceMessageId: z.string().optional(),
});

// Create a template, either from scratch or seeded from a past email
// (recipient + salutation extracted automatically when sourceMessageId is given).
templatesRouter.post("/", async (req, res, next) => {
  try {
    const input = createTemplateSchema.parse(req.body);

    let to = input.to;
    let subject = input.subject;
    let bodyText = input.bodyText;

    if (input.sourceMessageId && (!to || !subject || !bodyText)) {
      const auth = await getAuthorizedClientForUser(req.userId as string);
      const source = await getReusableEmailData(auth, input.sourceMessageId);
      to = to ?? source.to;
      subject = subject ?? source.subject;
      bodyText =
        bodyText ?? (source.salutation ? `${source.salutation.line}\n\n` : "");
    }

    const template = await prisma.template.create({
      data: {
        userId: req.userId as string,
        name: input.name,
        to,
        subject,
        bodyText: bodyText ?? "",
        sourceMessageId: input.sourceMessageId,
      },
    });

    res.status(201).json(template);
  } catch (err) {
    next(err);
  }
});

templatesRouter.get("/", async (req, res, next) => {
  try {
    const templates = await prisma.template.findMany({
      where: { userId: req.userId as string },
      orderBy: { updatedAt: "desc" },
    });
    res.json({ templates });
  } catch (err) {
    next(err);
  }
});

templatesRouter.get("/:id", async (req, res, next) => {
  try {
    const template = await findOwnedTemplate(req.userId as string, req.params.id);
    if (!template) return res.status(404).json({ error: "Template not found" });
    res.json(template);
  } catch (err) {
    next(err);
  }
});

const updateTemplateSchema = z.object({
  name: z.string().min(1).optional(),
  to: z.string().optional(),
  subject: z.string().optional(),
  bodyText: z.string().optional(),
});

templatesRouter.put("/:id", async (req, res, next) => {
  try {
    const existing = await findOwnedTemplate(req.userId as string, req.params.id);
    if (!existing) return res.status(404).json({ error: "Template not found" });

    const input = updateTemplateSchema.parse(req.body);
    const template = await prisma.template.update({
      where: { id: existing.id },
      data: input,
    });
    res.json(template);
  } catch (err) {
    next(err);
  }
});

templatesRouter.delete("/:id", async (req, res, next) => {
  try {
    const existing = await findOwnedTemplate(req.userId as string, req.params.id);
    if (!existing) return res.status(404).json({ error: "Template not found" });

    await prisma.template.delete({ where: { id: existing.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

const reuseTemplateSchema = z.object({
  to: z.string().min(1).optional(),
  subject: z.string().optional(),
  body: z.string().optional(),
});

// One-click: create a new Gmail draft prefilled from a saved template.
templatesRouter.post("/:id/reuse", async (req, res, next) => {
  try {
    const template = await findOwnedTemplate(req.userId as string, req.params.id);
    if (!template) return res.status(404).json({ error: "Template not found" });

    const overrides = reuseTemplateSchema.parse(req.body ?? {});
    const to = overrides.to ?? template.to;
    const subject = overrides.subject ?? template.subject ?? "";
    const body = overrides.body ?? template.bodyText;

    if (!to) {
      return res.status(422).json({
        error: "This template has no recipient; provide one in the request body",
      });
    }

    const auth = await getAuthorizedClientForUser(req.userId as string);
    const draft = await createDraft(auth, { to, subject, body });
    res.status(201).json({ ...draft, to, subject, body });
  } catch (err) {
    next(err);
  }
});
