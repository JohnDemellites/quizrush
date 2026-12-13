export const trailPath = [
  { x: 21, y: 75 },
  { x: 32, y: 69 },
  { x: 43, y: 64 },
  { x: 53, y: 61 },
  { x: 62, y: 59 },
  { x: 70, y: 56 },
  { x: 76, y: 50 },
  { x: 80, y: 38 },
]

export function pointOnTrail(t) {
  const lengths = []
  let total = 0
  for (let i = 0; i < trailPath.length - 1; i += 1) {
    const len = Math.hypot(trailPath[i + 1].x - trailPath[i].x, trailPath[i + 1].y - trailPath[i].y)
    lengths.push(len)
    total += len
  }
  let remain = Math.min(1, Math.max(0, t)) * total
  for (let i = 0; i < lengths.length; i += 1) {
    if (remain <= lengths[i] || i === lengths.length - 1) {
      const step = lengths[i] === 0 ? 0 : remain / lengths[i]
      return {
        x: trailPath[i].x + (trailPath[i + 1].x - trailPath[i].x) * step,
        y: trailPath[i].y + (trailPath[i + 1].y - trailPath[i].y) * step,
      }
    }
    remain -= lengths[i]
  }
  return trailPath[0]
}
