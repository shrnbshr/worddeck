export function dayBounds(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return [+start, +end];
}

export function dailyTotal(progress, now = new Date()) {
  const [start, end] = dayBounds(now);
  let total = 0;
  for (const records of Object.values(progress)) {
    for (const record of Object.values(records)) {
      const first = record?.first;
      if (first >= start && first < end) total++;
    }
  }
  return total;
}

export function roundSize(mode, goal, done) {
  const left = goal - done;
  return mode === "learn" && left > 0 ? Math.min(20, left) : 20;
}
