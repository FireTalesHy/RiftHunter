// Pool d'objets : évite les allocations en plein combat.
export class Pool {
  constructor(create, max = Infinity) {
    this.create = create;
    this.max = max;
    this.items = [];
    this.free = [];
  }
  get length() { return this.items.length; }
  get() {
    if (this.items.length >= this.max) return null;
    const o = this.free.pop() || this.create();
    this.items.push(o);
    return o;
  }
  /** Garde les objets pour lesquels keep(o) est vrai, recycle les autres. */
  sweep(keep) {
    let w = 0;
    const items = this.items;
    for (let i = 0; i < items.length; i++) {
      const o = items[i];
      if (keep(o)) items[w++] = o;
      else this.free.push(o);
    }
    items.length = w;
  }
  clear() {
    for (const o of this.items) this.free.push(o);
    this.items.length = 0;
  }
}
