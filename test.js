const { validate, generate, simulate, sweep, policies } = require("./core");
const assert = require("node:assert/strict"),
  test = require("node:test");
test("retry releases slot and does not mark preview as complete", () => {
  const w = validate([
    { id: "a", arrival: 0, pages: [[2, 3], 4] },
    { id: "b", arrival: 1, pages: [1] },
  ]);
  const r = simulate(w, 1, "fifo", 3);
  assert.deepEqual(
    r.trace.map((x) => x.start),
    [0, 2, 6, 7],
  );
  assert.equal(r.first, 10);
  assert.equal(r.retries, 1);
});
test("arrival-relative latency and idle interval", () => {
  const w = validate([
    { id: "a", arrival: 20, pages: [2] },
    { id: "b", arrival: 30, pages: [3] },
  ]);
  const r = simulate(w, 1, "fifo");
  assert.equal(r.done, 3);
  assert.equal(r.total, 13);
});
test("identical seeded work and no worker overlap", () => {
  for (let seed = 0; seed < 20; seed++) {
    const w = generate(18, 6, 35, seed, 0.3);
    assert.deepEqual(w, generate(18, 6, 35, seed, 0.3));
    for (const policy of policies) {
      const r = simulate(w, 4, policy);
      assert.equal(r.trace.length, 108 + r.retries);
      assert.ok(r.first <= r.done);
      const free = [0, 0, 0, 0];
      for (const x of r.trace) {
        assert.ok(x.start >= free[x.slot]);
        free[x.slot] = x.end;
      }
    }
  }
});
test("minimum capacity or unsatisfied", () => {
  const w = validate([
    { id: "a", arrival: 0, pages: [2, 4] },
    { id: "b", arrival: 0, pages: [2] },
  ]);
  assert.deepEqual(
    sweep(w, 3, 2).map((x) => x.min),
    [3, 2, 2],
  );
  assert.equal(sweep(w, 1, 1)[0].min, null);
});
test("malformed imports", () => {
  assert.throws(() => validate([]));
  assert.throws(() => validate([{ arrival: 0, id: "x", pages: [0] }]));
});
