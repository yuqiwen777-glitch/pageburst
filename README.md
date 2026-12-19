# PageBurst · Queue replay lab

[Run an experiment](https://yuqiwen777-glitch.github.io/pageburst/) · [Scheduler](core.js) · [Reproduction script](benchmark.js)

How long does a family wait for a first preview when many illustrated books are submitted together? Replay the same service times under three non-preemptive schedulers. Import anonymized measurements or use seeded synthetic jobs.

## Reproduce the default experiment

Node 20+ · node --test test.js · node benchmark.js

50 books × 8 pages, arrival 0, seed 42, six workers, 10% first-failure probability, two-second retry delay. The generator draws 2–8 second durations. This seed produces 26 retries.

| Policy | First page P95 | Book P50 | Book P95 | Makespan |
| --- | ---: | ---: | ---: | ---: |
| FIFO | 352 s | 301 s | 357 s | 360 s |
| Preview first | 48 s | 336 s | 356 s | 364 s |
| Short books first | 352 s | 301 s | 357 s | 360 s |

Preview priority saves 304 seconds at the first-page P95 while delaying the median complete book by 35 seconds. Short-book priority ties FIFO because all books have equal page counts. A scan of 1–12 slots first meets a 60-second preview P95 with five preview-priority slots. These are simulation results, not provider benchmarks.

## Bring a workload

```json
[{"id":"B1","arrival":0,"pages":[4,[3,5]]},{"id":"B2","arrival":2,"pages":[1]}]
```

Each page contains service seconds, excluding queueing. Arrays mean failed attempts followed by one success. Backoff frees the worker. arrival is seconds relative to a common origin. Use anonymous IDs. The download includes normalized work, slot assignments, attempts, SLO and any completed scan. Reimporting the export reads its work field. Set slots, backoff, scan limit and SLO in the form.

Two min-heaps separate future releases from ready attempts. Dispatch at the earliest free worker. FIFO uses release time, preview priority uses page index, short priority uses initial book size. Break ties by release time, input order and page. With A attempts and K workers, time is O(A(log A + K)), memory O(A). Scanning enumerates each value instead of assuming monotonicity.

Latencies start at each book’s arrival and end at successful completion. Nearest-rank percentiles. Utilization divides active service by workers × makespan. No page dependencies, quotas, persistent failures or load-dependent slowdowns. Validate with representative traces before changing production settings.
