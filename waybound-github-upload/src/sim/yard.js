// Training yard: a droid dummy with a live damage-per-second readout.
export class TrainingYard {
  constructor() {
    this.reset();
  }
  reset() {
    this.hits = [];
    this.best = 0;
    this.dps = 0;
  }
  record(n, t) {
    this.hits.push({ n, t });
    this.hits = this.hits.filter((h) => t - h.t < 5);
    const span = Math.max(1, t - this.hits[0].t);
    this.dps = Math.round(this.hits.reduce((a, b) => a + b.n, 0) / span);
    this.best = Math.max(this.best, this.dps);
  }
}
