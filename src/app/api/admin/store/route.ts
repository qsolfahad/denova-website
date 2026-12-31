import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { homepageSchema, settingsSchema } from "@/lib/schemas";
import { readHomepage, readSettings, refreshStore } from "@/server/catalogue";
import { db } from "@/server/firebase-admin";
import { readJson, route } from "@/server/http";

export const GET = route("admin", async () => {
  const [settings, homepage] = await Promise.all([readSettings(), readHomepage()]);
  return { settings, homepage };
});

export const PUT = route("admin", async ({ req }) => {
  const input = z
    .object({ settings: settingsSchema.optional(), homepage: homepageSchema.optional() })
    .parse(await readJson(req, 200_000));
  const updatedAt = FieldValue.serverTimestamp();
  if (input.settings) await db().doc("settings/store").set({ ...input.settings, updatedAt });
  if (input.homepage) await db().doc("homepage_content/main").set({ ...input.homepage, updatedAt });
  refreshStore();
});
