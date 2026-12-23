import { afterEach, describe, expect, it, vi } from "vitest";
import { createStore } from "@/lib/live/store";

const read = (body: unknown) => (typeof body === "number" ? body : null);
const settle = () => new Promise((r) => setTimeout(r, 0));
afterEach(() => vi.unstubAllGlobals());

describe("live store", () => {
  it("asks once for many parts of the page, and again only after 5 minutes", async () => {
    let now = 0;
    const fetcher = vi.fn(async () => Response.json(7));
    vi.stubGlobal("fetch", fetcher);
    const store = createStore("/x", read, () => now);
    expect(store.get()).toEqual({ state: "loading" });
    store.ask();
    store.ask();
    await settle();
    store.ask();
    expect(store.get()).toEqual({ state: "ok", value: 7 });
    expect(fetcher).toHaveBeenCalledTimes(1);
    now = 5 * 60_000;
    store.ask();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("says down on a failure, can try again, and then keeps the good answer", async () => {
    let now = 0;
    const answers = [() => new Response(null, { status: 503 }), () => Response.json("bad shape"), () => Response.json(3), () => { throw new Error("offline"); }];
    vi.stubGlobal("fetch", async () => answers.shift()!());
    const store = createStore("/x", read, () => now);
    const seen: string[] = [];
    store.subscribe(() => seen.push(store.get().state));
    for (const want of ["down", "down", "ok", "ok"]) {
      store.ask();
      await settle();
      expect(store.get().state).toBe(want);
      now += 6 * 60_000;
    }
    expect(store.get()).toEqual({ state: "ok", value: 3 });
    expect(seen).toEqual(["down", "down", "ok"]);
  });

  it("does not keep an answer older than 20 minutes when a refresh fails", async () => {
    let now = 0;
    const answers = [() => Response.json(3), () => new Response(null, { status: 500 })];
    vi.stubGlobal("fetch", async () => answers.shift()!());
    const store = createStore("/x", read, () => now);
    store.ask();
    await settle();
    now = 21 * 60_000;
    store.ask();
    expect(store.get().state).toBe("loading");
    await settle();
    expect(store.get().state).toBe("down");
  });
});
