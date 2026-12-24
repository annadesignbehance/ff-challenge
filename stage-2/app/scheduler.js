// Scheduling requires explicit durations and resource needs for every task.
function planCooking(tasks, capacities) {
  const ids=new Set(), scheduled=new Map(), result=[];
  for(const t of tasks){
    if(!t.id||ids.has(t.id)||!Number.isFinite(t.minutes)||t.minutes<=0)
      throw new Error('Проверьте название и длительность этапов');
    ids.add(t.id);
    for(const [r,n] of Object.entries(t.resources||{}))
      if(!Number.isInteger(n)||n<1||n>(capacities[r]||0))
        throw new Error('Недостаточно оборудования для этапа '+t.id);
  }
  for(const t of tasks)for(const d of t.after||[])
    if(!ids.has(d))throw new Error('Не найден предыдущий этап '+d);
  // Longer downstream chains start first when they compete for the same start time.
  const tailMemo=new Map(),visiting=new Set();
  function tail(id){
    if(tailMemo.has(id))return tailMemo.get(id);
    if(visiting.has(id))throw new Error('Этапы зависят друг от друга по кругу');
    visiting.add(id);
    const t=tasks.find(x=>x.id===id);
    const length=t.minutes+Math.max(0,...tasks.filter(x=>(x.after||[]).includes(id)).map(x=>tail(x.id)));
    visiting.delete(id);tailMemo.set(id,length);return length;
  }
  tasks.forEach(t=>tail(t.id));
  let pending=tasks.slice();
  while(pending.length){
    const ready=pending.filter(t=>(t.after||[]).every(d=>scheduled.has(d)));
    if(!ready.length)throw new Error('Этапы зависят друг от друга по кругу');
    const choices=ready.map(t=>{
      const earliest=Math.max(0,...(t.after||[]).map(d=>scheduled.get(d).end));
      const starts=[...new Set([earliest,...result.map(x=>x.end).filter(x=>x>=earliest)])].sort((a,b)=>a-b);
      const start=starts.find(s=>{
        const end=s+t.minutes;
        const points=[s,...result.map(x=>x.start).filter(x=>x>s&&x<end)];
        return points.every(p=>Object.entries(t.resources||{}).every(([r,n])=>
          n+result.filter(x=>x.start<=p&&x.end>p).reduce((sum,x)=>sum+(x.resources?.[r]||0),0)<=capacities[r]));
      });
      return {...t,start,end:start+t.minutes};
    }).sort((a,b)=>a.start-b.start||tail(b.id)-tail(a.id));
    const chosen=choices[0];
    result.push(chosen);scheduled.set(chosen.id,chosen);
    pending=pending.filter(t=>t.id!==chosen.id);
  }
  return {tasks:result.sort((a,b)=>a.start-b.start),minutes:Math.max(0,...result.map(t=>t.end))};
}
if(typeof module!=='undefined')module.exports={planCooking};
