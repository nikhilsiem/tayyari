// What the teacher's AI knows: their knowledge cards (lib/server/teacher-knowledge.ts). Owner only (x-edit-key or
// the teacher's phone account).
//   GET -> { cards }   POST { cards: CardInput[] } -> { cards }   PATCH { id, ...fields } -> { card }   DELETE { id }
import { jsonError } from "@/lib/server/http";
import { ownerOnly } from "@/lib/server/teacher-auth";
import { addCards, deleteCard, listCards, updateCard } from "@/lib/server/teacher-knowledge";
import { cleanCard, type CardInput } from "@/lib/twin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function run(f: () => Promise<Response>): Promise<Response> {
  try {
    return await f();
  } catch (e) {
    console.error("[knowledge]", (e as Error).message);
    return jsonError("unavailable", 503);
  }
}

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "knowledge");
  if (id instanceof Response) return id;
  return run(async () => Response.json({ cards: await listCards(id) }, { headers: { "Cache-Control": "no-store" } }));
}

export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "knowledge");
  if (id instanceof Response) return id;
  const b = (await req.json().catch(() => null)) as { cards?: unknown } | null;
  const cards = (Array.isArray(b?.cards) ? b.cards : []).slice(0, 50).map((c) => cleanCard(c, "manual")).filter((c): c is CardInput => !!c);
  if (!cards.length) return jsonError("no_cards", 400);
  return run(async () => Response.json({ cards: await addCards(id, cards) }));
}

export async function PATCH(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "knowledge");
  if (id instanceof Response) return id;
  const b = (await req.json().catch(() => null)) as (Partial<CardInput> & { id?: unknown }) | null;
  if (typeof b?.id !== "string") return jsonError("missing_id", 400);
  const { id: cardId, ...patch } = b;
  return run(async () => {
    const card = await updateCard(id, cardId as string, patch);
    return card ? Response.json({ card }) : jsonError("not_found", 404);
  });
}

export async function DELETE(req: Request, ctx: Ctx): Promise<Response> {
  const id = await ownerOnly(req, ctx, "knowledge");
  if (id instanceof Response) return id;
  const b = (await req.json().catch(() => null)) as { id?: unknown } | null;
  if (typeof b?.id !== "string") return jsonError("missing_id", 400);
  return run(async () => ((await deleteCard(id, b.id as string)) ? Response.json({ ok: true }) : jsonError("not_found", 404)));
}
