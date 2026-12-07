import { describe, expect, it } from "vitest";
import { keepLocalPhotos, mergeConversations, mergePrefs, mergeProgress, withoutPhotos, type SyncConversation } from "./sync-merge";

const conv = (id: string, updatedAt: number, n = 1, image?: string): SyncConversation => ({
  id, title: id, createdAt: 1, updatedAt, mode: "text",
  items: Array.from({ length: n }, (_, i) => ({ id: `${id}-${i}`, role: "user" as const, content: `q${i}`, via: "text" as const, at: i, ...(image && i === 0 ? { image } : {}) })),
});
const now = 1_000_000_000_000;

describe("sync merge", () => {
  it("keeps both devices' chats; the newer copy of the same chat wins", () => {
    const m = mergeConversations({ list: [conv("a", now - 10, 2), conv("b", now - 5)], deleted: {} }, { list: [conv("a", now - 1, 3), conv("c", now - 2)], deleted: {} }, now);
    expect(m.list.map((c) => c.id)).toEqual(["a", "c", "b"]);
    expect(m.list[0]!.items).toHaveLength(3);
  });
  it("a deletion on one device removes the chat everywhere, unless the chat changed after it", () => {
    const m = mergeConversations({ list: [], deleted: { a: now - 5, b: now - 5 } }, { list: [conv("a", now - 10), conv("b", now - 1)], deleted: {} }, now);
    expect(m.list.map((c) => c.id)).toEqual(["b"]);
    expect(m.deleted).toEqual({ a: now - 5, b: now - 5 });
  });
  it("forgets deletions after 90 days", () => {
    expect(mergeConversations({ list: [], deleted: { a: now - 91 * 86400e3 } }, { list: [], deleted: {} }, now).deleted).toEqual({});
  });
  it("caps at 50 chats", () => {
    const many = Array.from({ length: 60 }, (_, i) => conv(`c${i}`, now - i));
    expect(mergeConversations({ list: many, deleted: {} }, { list: [], deleted: {} }, now).list).toHaveLength(50);
  });
  it("photos stay on the device", () => {
    const local = [conv("a", now, 1, "data:image/jpeg;base64,xx")];
    const up = withoutPhotos(local);
    expect(up[0]!.items[0]!.image).toBeUndefined();
    expect(keepLocalPhotos(up, local)[0]!.items[0]!.image).toBe("data:image/jpeg;base64,xx");
  });
  it("progress keeps the larger count per day; settings changed last win", () => {
    expect(mergeProgress({ d1: { n: 3, c: 2 }, d2: { n: 1, c: 1 } }, { d1: { n: 5, c: 1 }, d3: { n: 2, c: 2 } })).toEqual({ d1: { n: 5, c: 2 }, d2: { n: 1, c: 1 }, d3: { n: 2, c: 2 } });
    expect(mergePrefs({ at: 5, values: { x: "1" } }, { at: 9, values: { x: "2" } })).toEqual({ at: 9, values: { x: "2" } });
    expect(mergePrefs({ at: 9, values: { x: "1" } }, null)).toEqual({ at: 9, values: { x: "1" } });
  });
});
