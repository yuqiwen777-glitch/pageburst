# PageBurst

Discrete-event simulator for AI storybook queues · FIFO vs round-robin, retries and p95 latency

**[Try the live demo](https://yuqiwen777-glitch.github.io/pageburst/)** · 50 本绘本同时排队，谁先看到第一页？

调整并发与失败率，比较两种排队策略。所有绘本在第 0 秒提交。 P95 表示至少 95% 的绘本在此时达到目标。单页耗时模拟为 2–8 秒，失败占用槽位等待 2 秒后重试一次并成功。

**Question** — Can families see page one sooner without delaying the last book?

Each book fans out into independent page jobs. Compare book-major FIFO with page-major round-robin on identical synthetic workloads. A seeded LCG supplies 2–8 second service times and first-attempt failures per page. A failed job holds its worker through a two-second delay and one guaranteed successful retry. Workers always take the next job at the earliest available time. P95 uses nearest rank. Export JSON to inspect every worker interval.

Scheduling takes O(jobs × slots) time, plus O(books log books) for quantiles. This assumes simultaneous arrivals and independent pages. No live inference, provider quotas or production measurements. Try one page per book as a control, then increase to eight and compare both latency metrics.

## Run locally

Open index.html in a browser. No build, network requests or API keys required. Run `node test.js` with Node 20+ to execute the regression checks.

- [Core logic](core.js)
- [Browser UI](app.js)
- [Tests](test.js)

Built with AI coding assistance. All examples are synthetic.

