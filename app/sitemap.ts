import type { MetadataRoute } from "next";
import { variants, photos, tables } from "@/lib/data";
import { procedures, procedurePath } from "@/lib/procedures";
import { manuals, manualPath, sectionPath } from "@/lib/manuals";
import { abs } from "@/lib/seo";
import { glossary, entryPath } from "@/lib/glossary";
import { DCA_PATH } from "@/lib/dca";
import { WIRES_PATH } from "@/lib/wires";
import { CODES_PATH } from "@/lib/transCodes";
import { coldWinter, COLD_WINTER_PATH } from "@/lib/archivePhotos";
import { SYMPTOMS, TROUBLE_PATH, symptomPath } from "@/lib/symptoms";

import { models, modelPath, poster, MODELS_PATH } from "@/lib/models";
import { CIRCUITS, ELECTRICAL_PATH, circuitPath } from "@/lib/electrical";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: abs("/"), priority: 1 },
    { url: abs("/variants/"), priority: 0.9 },
    { url: abs("/tables/"), priority: 0.8 },
    { url: abs("/photos/"), priority: 0.7 },
    { url: abs(COLD_WINTER_PATH), priority: 0.7, images: coldWinter.map((p) => abs(`/${p.image}`)) },
    ...variants.map((v) => ({ url: abs(`/variants/${v.slug}/`), priority: 0.8 })),
    { url: abs("/glossary/"), priority: 0.7 },
    ...Object.keys(glossary).map((id) => ({ url: abs(entryPath(id)), priority: 0.7 })),
    ...tables.map((t) => ({ url: abs(`/tables/${t.key}/`), priority: 0.7 })),
    { url: abs("/manuals/"), priority: 0.8 },
    { url: abs(MODELS_PATH), priority: 0.9 },
    ...models.map((m) => ({ url: abs(modelPath(m)), priority: 0.9, images: [abs(poster(m))] })),
    { url: abs(ELECTRICAL_PATH), priority: 0.9 },
    ...CIRCUITS.map((c) => ({ url: abs(circuitPath(c)), priority: 0.9 })),
    { url: abs("/search/"), priority: 0.5 },
    { url: abs(DCA_PATH), priority: 0.8 },
    { url: abs(TROUBLE_PATH), priority: 0.9 },
    { url: abs(WIRES_PATH), priority: 0.9 },
    { url: abs(CODES_PATH), priority: 0.9 },
    ...SYMPTOMS.map((s) => ({ url: abs(symptomPath(s)), priority: 0.9 })),
    ...manuals.map((m) => ({ url: abs(manualPath(m)), priority: 0.8, images: [abs(`/${m.data.cover.image}`)] })),
    ...manuals.flatMap((m) => m.data.sections.map((s) => ({ url: abs(sectionPath(m, s)), priority: 0.6 }))),
    ...procedures.filter((p) => !p.draft).map((p) => ({ url: abs(procedurePath(p)), priority: 0.8 })),
    ...photos.map((p) => ({ url: abs(`/photos/${p.id}/`), priority: 0.4, images: [abs(`/${p.image}`)] })),
  ];
}
