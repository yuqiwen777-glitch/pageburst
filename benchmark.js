const { generate, simulate, policies, sweep } = require("./core");
const work = generate(50, 8, 10, 42, 0);
console.table(
  policies
    .map((policy) => simulate(work, 6, policy, 2, false))
    .map(({ trace, ...row }) => row),
);
console.table(sweep(work, 12, 60).map(({ policy, min }) => ({ policy, min })));
