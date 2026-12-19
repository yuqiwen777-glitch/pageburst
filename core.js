function check(x, m) {
  if (!x) throw Error(m);
}
function validate(data) {
  check(
    Array.isArray(data) && data.length && data.length <= 500,
    "需要 1–500 本绘本",
  );
  const ids = new Set();
  return data.map(({ id, arrival, pages }, index) => {
    check(
      typeof id === "string" && id.trim() && !ids.has(id),
      "编号为空或重复 · 第 " + (index + 1) + " 本",
    );
    ids.add(id);
    check(
      Number.isFinite(arrival) && arrival >= 0 && arrival <= 86400,
      "到达时间须在 0–86400 秒",
    );
    check(
      Array.isArray(pages) && pages.length && pages.length <= 50,
      "每本需要 1–50 页",
    );
    const attempts = pages.map((x) => {
      const a = Array.isArray(x) ? x : [x];
      check(
        a.length >= 1 &&
          a.length <= 3 &&
          a.every((y) => Number.isFinite(y) && y > 0 && y <= 3600),
        "每页需 1–3 次耗时，单位秒，单次不超过 3600",
      );
      return a;
    });
    return { id, arrival, pages: attempts };
  });
}
function generate(n, p, rate, seed, gap) {
  check(
    Number.isInteger(n) &&
      n > 0 &&
      n <= 500 &&
      Number.isInteger(p) &&
      p > 0 &&
      p <= 50 &&
      rate >= 0 &&
      rate <= 100 &&
      gap >= 0 &&
      Number.isInteger(seed),
    "请检查模拟参数",
  );
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const duration = () => 2 + Math.floor(random() * 7);
  return validate(
    Array.from({ length: n }, (_, i) => ({
      id: "B" + (i + 1),
      arrival: i * gap,
      pages: Array.from({ length: p }, () =>
        random() * 100 < rate ? [duration(), duration()] : [duration()],
      ),
    })),
  );
}
// The heap holds only ready attempts. Delayed retries rejoin at their release time.
class Heap {
  constructor(compare) {
    this.a = [];
    this.compare = compare;
  }
  push(v) {
    let i = this.a.length;
    this.a.push(v);
    while (i) {
      const p = (i - 1) >> 1;
      if (this.compare(this.a[p], v) <= 0) break;
      this.a[i] = this.a[p];
      i = p;
    }
    this.a[i] = v;
  }
  pop() {
    const first = this.a[0],
      tail = this.a.pop();
    if (this.a.length) {
      let i = 0;
      while (2 * i + 1 < this.a.length) {
        let k = 2 * i + 1;
        if (k + 1 < this.a.length && this.compare(this.a[k + 1], this.a[k]) < 0)
          k++;
        if (this.compare(tail, this.a[k]) <= 0) break;
        this.a[i] = this.a[k];
        i = k;
      }
      this.a[i] = tail;
    }
    return first;
  }
}
const policies = ["fifo", "preview", "short"];
function simulate(work, k, policy, delay = 2, details = true) {
  check(
    Number.isInteger(k) &&
      k >= 1 &&
      k <= 64 &&
      policies.includes(policy) &&
      Number.isFinite(delay) &&
      delay >= 0,
    "检查并发和重试间隔",
  );
  const fifo = (a, b) =>
    a.release - b.release || a.book - b.book || a.page - b.page;
  const backlog = new Heap(fifo),
    ready = new Heap((a, b) => a.priority - b.priority || fifo(a, b));
  const end = work.map(() => 0),
    first = work.map(() => 0),
    slots = Array(k).fill(0),
    trace = [];
  let retries = 0,
    busy = 0;
  work.forEach(({ arrival, pages }, book) =>
    pages.forEach((_, page) =>
      backlog.push({
        book,
        page,
        release: arrival,
        attempt: 0,
        priority:
          policy === "preview" ? page : policy === "short" ? pages.length : 0,
      }),
    ),
  );
  while (backlog.a.length || ready.a.length) {
    const slot = slots.indexOf(Math.min(...slots));
    const start = ready.a.length
      ? slots[slot]
      : Math.max(slots[slot], backlog.a[0].release);
    while (backlog.a.length && backlog.a[0].release <= start)
      ready.push(backlog.pop());
    const task = ready.pop(),
      { book, page, attempt } = task,
      series = work[book].pages[page];
    const duration = series[attempt],
      finish = start + duration;
    slots[slot] = finish;
    busy += duration;
    if (details)
      trace.push({
        id: work[book].id,
        page: page + 1,
        attempt: attempt + 1,
        slot,
        start,
        end: finish,
      });
    if (attempt + 1 < series.length) {
      retries++;
      backlog.push({ ...task, release: finish + delay, attempt: attempt + 1 });
    } else {
      const elapsed = finish - work[book].arrival;
      end[book] = Math.max(end[book], elapsed);
      if (!page) first[book] = elapsed;
    }
  }
  const q = (xs, p) =>
    [...xs].sort((a, b) => a - b)[Math.ceil(p * xs.length) - 1];
  const total = Math.max(...slots) - Math.min(...work.map((b) => b.arrival));
  return {
    policy,
    k,
    first: q(first, 0.95),
    median: q(end, 0.5),
    done: q(end, 0.95),
    total,
    util: busy / (k * total),
    retries,
    trace,
  };
}
function sweep(work, max, goal, delay = 2) {
  check(
    Number.isInteger(max) &&
      max > 0 &&
      max <= 64 &&
      Number.isFinite(goal) &&
      goal > 0,
    "目标必须为正数",
  );
  return policies.map((policy) => {
    const curve = [];
    for (let i = 1; i <= max; i++) {
      const { first, done } = simulate(work, i, policy, delay, false);
      curve.push({ slots: i, first, done });
    }
    return {
      policy,
      curve,
      min: curve.find((r) => r.first <= goal)?.slots ?? null,
    };
  });
}
if (typeof module !== "undefined")
  module.exports = { generate, validate, simulate, sweep, policies };
