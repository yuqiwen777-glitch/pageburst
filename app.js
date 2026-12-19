const $=id=>document.getElementById(id),out=$('out')
let exportData
$('export').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(exportData,null,2)],{type:'application/json'}))
 link.download='pageburst.json'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function run(){
 const args=['books','pages','slots','rate'].map(id=>{const e=$(id);return + (e.value=Math.max(+e.min,Math.min(+e.max,Math.round(+e.value))))})
 const results=[false,true].map(f=>simulate(...args,f))
 const max=Math.max(...results.map(r=>r.total))
 out.innerHTML=results.map((r,i)=>'<section><h2>'+['逐本 FIFO','逐页轮转'][i]+'</h2>'+[['第 1 页 P95',r.first],['整本 P95',r.done],['全部完成',r.total]].map(([label,v])=>'<p>'+label+' <b>'+v+' s</b></p><div class=bar><i style="width:'+100*v/max+'%"></i></div>').join('')+'<p>重试 '+r.retries+' 次</p></section>').join('')
 $('note').textContent='轮转让第 1 页 P95 变化 '+(results[1].first-results[0].first)+' 秒，整本 P95 变化 '+(results[1].done-results[0].done)+' 秒。负数表示更快。'
 exportData=results
}
document.querySelector('button').onclick=run;run()

