/**
 * A small in-memory stand-in for the parts of Firestore this project uses. TESTS ONLY.
 * Transactions are optimistic, like the real thing: if a document that was read has changed
 * by the time of commit, the whole transaction runs again.
 */
import { Timestamp } from "firebase-admin/firestore";

type Data = Record<string, unknown>;
type Doc = { data: Data; version: number };

const read = (data: Data, path: string) => path.split(".").reduce<unknown>((v, k) => (v as Data | undefined)?.[k], data);
const rank = (v: unknown) => (v instanceof Timestamp ? v.toMillis() : (v as string | number));

function applyValues(current: Data, change: Data): Data {
  const out = { ...current };
  for (const [key, value] of Object.entries(change)) {
    const kind = (value as object | null)?.constructor?.name;
    if (kind === "NumericIncrementTransform") out[key] = ((current[key] as number) ?? 0) + (value as { operand: number }).operand;
    else if (kind === "ServerTimestampTransform") out[key] = Timestamp.now();
    else if (value === undefined) throw new Error(`Firestore refuses undefined (${key})`);
    else out[key] = value;
  }
  return out;
}

export class FakeFirestore {
  docs = new Map<string, Doc>();
  private clock = 0;
  private auto = 0;

  write(path: string, data: Data | null) {
    if (data) this.docs.set(path, { data, version: ++this.clock });
    else this.docs.delete(path);
  }
  doc(path: string) {
    return new Ref(this, path);
  }
  collection(name: string) {
    return Object.assign(new Query(this, name), {
      doc: (id?: string) => new Ref(this, `${name}/${id ?? `auto${++this.auto}`}`),
      add: async (data: Data) => {
        const ref = new Ref(this, `${name}/auto${++this.auto}`);
        await ref.create(data);
        return ref;
      },
    });
  }
  getAll = async (...refs: Ref[]) => refs.map((r) => r.snapshot());

  async runTransaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < 10; attempt++) {
      const tx = new Transaction(this);
      const result = await work(tx);
      await new Promise((r) => setTimeout(r, 1)); // lets rival transactions commit first
      if (tx.commit()) return result;
    }
    throw new Error("Transaction contention");
  }
}

class Transaction {
  private seen = new Map<string, number>();
  private writes: (() => void)[] = [];
  constructor(private store: FakeFirestore) {}
  private note(ref: Ref) {
    this.seen.set(ref.path, this.store.docs.get(ref.path)?.version ?? 0);
    return ref.snapshot();
  }
  async get(target: Ref | Query) {
    if (this.writes.length) throw new Error("Firestore transactions must read before they write");
    if (target instanceof Ref) return this.note(target);
    const result = await target.get();
    result.docs.forEach((d) => this.note(d.ref));
    return result;
  }
  getAll = async (...refs: Ref[]) => {
    if (this.writes.length) throw new Error("Firestore transactions must read before they write");
    return refs.map((r) => this.note(r));
  };
  create = (ref: Ref, data: Data) => void this.writes.push(() => ref.createNow(data));
  set = (ref: Ref, data: Data, options?: { merge?: boolean }) => void this.writes.push(() => ref.setNow(data, options));
  update = (ref: Ref, data: Data) => void this.writes.push(() => ref.updateNow(data));
  commit() {
    for (const [path, version] of this.seen) if ((this.store.docs.get(path)?.version ?? 0) !== version) return false;
    this.writes.forEach((w) => w());
    return true;
  }
}

export class Ref {
  constructor(private store: FakeFirestore, public path: string) {}
  get id() {
    return this.path.split("/").at(-1)!;
  }
  snapshot() {
    const doc = this.store.docs.get(this.path);
    return { id: this.id, ref: this as Ref, exists: Boolean(doc), data: () => doc && { ...doc.data } };
  }
  get = async () => this.snapshot();
  createNow(data: Data) {
    if (this.store.docs.has(this.path)) throw Object.assign(new Error("Already exists"), { code: 6 });
    this.store.write(this.path, applyValues({}, data));
  }
  setNow(data: Data, options?: { merge?: boolean }) {
    this.store.write(this.path, applyValues(options?.merge ? (this.store.docs.get(this.path)?.data ?? {}) : {}, data));
  }
  updateNow(data: Data) {
    const doc = this.store.docs.get(this.path);
    if (!doc) throw Object.assign(new Error("Not found"), { code: 5 });
    this.store.write(this.path, applyValues(doc.data, data));
  }
  create = async (data: Data) => this.createNow(data);
  set = async (data: Data, options?: { merge?: boolean }) => this.setNow(data, options);
  update = async (data: Data) => this.updateNow(data);
  delete = async () => this.store.write(this.path, null);
}

class Query {
  private filters: [string, unknown][] = [];
  private order: [string, "asc" | "desc"] | null = null;
  private max = Infinity;
  private after: unknown;
  constructor(private store: FakeFirestore, private name: string) {}
  private with(change: (q: Query) => void) {
    const q = new Query(this.store, this.name);
    Object.assign(q, { filters: [...this.filters], order: this.order, max: this.max, after: this.after });
    change(q);
    return q;
  }
  where = (field: string, _op: "==", value: unknown) => this.with((q) => q.filters.push([field, value]));
  orderBy = (field: string, direction: "asc" | "desc" = "asc") => this.with((q) => (q.order = [field, direction]));
  limit = (n: number) => this.with((q) => (q.max = n));
  startAfter = (value: unknown) => this.with((q) => (q.after = value));
  get = async () => {
    let docs = [...this.store.docs.keys()].filter((p) => p.startsWith(`${this.name}/`)).map((p) => new Ref(this.store, p).snapshot());
    docs = docs.filter((d) => this.filters.every(([f, v]) => read(d.data()!, f) === v));
    if (this.order) {
      const [field, direction] = this.order;
      const sign = direction === "asc" ? 1 : -1;
      docs.sort((a, b) => (rank(read(a.data()!, field)) > rank(read(b.data()!, field)) ? sign : -sign));
      if (this.after !== undefined) docs = docs.filter((d) => (rank(read(d.data()!, field)) > rank(this.after)) === (sign === 1) && rank(read(d.data()!, field)) !== rank(this.after));
    }
    return { docs: docs.slice(0, this.max) };
  };
}
