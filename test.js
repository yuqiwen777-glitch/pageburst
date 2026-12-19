const assert=require('node:assert/strict')
const vm=require('node:vm')
vm.runInThisContext(require('node:fs').readFileSync(__dirname+'/core.js','utf8'))
const a=simulate(50,8,6,10,false), b=simulate(50,8,6,10,true)
assert.equal(a.retries,b.retries)
assert.ok(b.first<a.first)
assert.equal(new Set(a.trace.map(t=>[t.book,t.page].join())).size,400)
for(let i=0;i<6;i++){
 const jobs=a.trace.filter(t=>t.slot===i)
 jobs.slice(1).forEach((t,j)=>assert.ok(t.start>=jobs[j].end))
}
assert.equal(simulate(3,2,1,100,true).retries,6)
assert.deepEqual(simulate(1,1,1,0,true),simulate(1,1,1,0,false))
console.log('pageburst passed')
