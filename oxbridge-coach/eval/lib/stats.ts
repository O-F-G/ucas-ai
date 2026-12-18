export function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN
}

function ranks(xs: number[]): number[] {
  const idx = xs.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0])
  const r = new Array<number>(xs.length)
  for (let i = 0; i < idx.length; ) {
    let j = i
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++
    const avg = (i + j) / 2 + 1
    for (let k = i; k <= j; k++) r[idx[k][1]] = avg
    i = j + 1
  }
  return r
}

export function pearson(x: number[], y: number[]): number {
  const mx = mean(x)
  const my = mean(y)
  let num = 0
  let dx = 0
  let dy = 0
  for (let i = 0; i < x.length; i++) {
    num += (x[i] - mx) * (y[i] - my)
    dx += (x[i] - mx) ** 2
    dy += (y[i] - my) ** 2
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : NaN
}

/** Spearman's rho with average ranks for ties. */
export function spearman(x: number[], y: number[]): number {
  return pearson(ranks(x), ranks(y))
}

/** Share of (a, b) pairs, a from `hi` and b from `lo`, where a scores higher (ties count half). Equivalent to AUC. */
export function pairwiseAccuracy(hi: number[], lo: number[]): number {
  let wins = 0
  for (const a of hi) for (const b of lo) wins += a > b ? 1 : a === b ? 0.5 : 0
  return hi.length && lo.length ? wins / (hi.length * lo.length) : NaN
}

export interface PRF {
  tp: number
  fp: number
  fn: number
  support: number
  precision: number
  recall: number
  f1: number
}

export function prf(tp: number, fp: number, fn: number): PRF {
  const precision = tp + fp ? tp / (tp + fp) : NaN
  const recall = tp + fn ? tp / (tp + fn) : NaN
  const f1 = precision + recall && Number.isFinite(precision) && Number.isFinite(recall) ? (2 * precision * recall) / (precision + recall) : tp + fp + fn ? 0 : NaN
  return { tp, fp, fn, support: tp + fn, precision, recall, f1 }
}

export const fmt = (n: number, d = 2) => (Number.isFinite(n) ? n.toFixed(d) : "n/a")
export const pct = (n: number, d = 1) => (Number.isFinite(n) ? `${(n * 100).toFixed(d)}%` : "n/a")
