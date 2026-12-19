// A job's service time is keyed by identity, independent of dispatch order.
function simulate(n,p,k,rate,fair){
  const queue=[], finish=Array(n).fill(0), first=Array(n).fill(Infinity)
  for(let i=0;i<n*p;i++) queue.push(fair?[i%n,Math.floor(i/n)]:[Math.floor(i/p),i%p])
  const free=Array(k).fill(0), trace=[]
  let retries=0
  for(const [book,page] of queue){
    const slot=free.indexOf(Math.min(...free)), start=free[slot]
    let seed=book*p+page+1
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    random()
    const duration=2+Math.floor(random()*7), retry=random()*100<rate
    // One successful retry after a fixed backoff, holding the worker.
    const end=start+duration+(retry?duration+2:0)
    retries+=Number(retry)
    free[slot]=end
    finish[book]=Math.max(finish[book],end)
    if(page===0) first[book]=end
    trace.push({book,page,start,end,slot})
  }
  const p95=a=>[...a].sort((a,b)=>a-b)[Math.ceil(.95*n)-1]
  return {first:p95(first),done:p95(finish),total:Math.max(...free),retries,trace}
}

