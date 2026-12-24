function buildMenuSchedule(list,profile,state,definitions,yieldFor){
 const servings=Number(profile.f0)+Array.from({length:Number(profile.f1)||0},(_,i)=>
 state.parts?.[i]&&state.parts[i]!=='range'?Number(state.parts[i])/6:2/3).reduce((a,b)=>a+b,0);
 if(!Number.isFinite(servings)||servings<=0)throw new Error('Проверьте состав семьи');
 const counts=new Map();
 for(const r of list){const entry=counts.get(r.pdf_page)||{r,count:0};entry.count++;counts.set(r.pdf_page,entry)}
 const tasks=[],missing=[],info=[];
 if(!list.length)return {tasks,missing,info};
 tasks.push({id:'setup',title:'Подготовить место и упаковку',minutes:15,resources:{cook:1},after:[]});
 const ends=[];
 for(const [id,{r,count}] of counts){
  const def=definitions[id],sourceYield=Number(state.yields?.[id])||yieldFor(r);
  if(!def||!Number.isFinite(sourceYield)||sourceYield<=0){missing.push(r.title);continue}
  const factor=count*servings/sourceYield;
  info.push({id,title:r.title,count,servings:count*servings,yield:sourceYield,factor});
  let previous='setup';
  function addTask(key,title,minutes,resources){
   const tid=id+'-'+key;tasks.push({id:tid,title:r.title+' · '+title,minutes,resources,after:[previous]});previous=tid;
  }
  addTask('prep','подготовка компонентов',Math.max(1,Math.ceil(def.prep*factor)),{cook:1});
  if(def.mode==='cooked'){
   // One source recipe per appliance cycle until its real usable capacity is specified.
   let capacityPortions=Number(state.cyclePortions?.[id])||sourceYield;
   const perPortion=Number(state.portionLitres?.[id]),load=Number(profile.loadLitres),bowl=Number(profile.bowlLitres);
   if(load&&bowl&&load>bowl)throw new Error('Допустимая загрузка больше объёма чаши');
   if(load>0&&perPortion>0){
    const byVolume=load/perPortion;
    capacityPortions=Number(state.cyclePortions?.[id])?Math.min(capacityPortions,byVolume):byVolume;
   }
   const cycles=Math.ceil(count*servings/capacityPortions);
   for(let j=0;j<cycles;j++){
    addTask('load'+j,'загрузка партии '+(j+1),3,{cook:1,multi:1});
    addTask('cook'+j,'тушение партии '+(j+1),def.cook,{multi:1});
    addTask('pack'+j,'раскладка партии в неглубокие ёмкости',def.pack,{cook:1,multi:1});
    const cooling=id+'-cool'+j;
    tasks.push({id:cooling,title:r.title+' · охлаждение партии '+(j+1)+' (оценка)',minutes:def.cool,resources:{},after:[previous]});
    const check=id+'-check'+j;
    tasks.push({id:check,title:r.title+' · проверка охлаждения и перенос',minutes:3,resources:{cook:1},after:[cooling]});ends.push(check);
   }
  }else addTask('pack','упаковка и подписи',Math.max(1,Math.ceil(def.pack*factor)),{cook:1});
  ends.push(previous);
 }
 if(tasks.length>1){
 tasks.push({id:'cleanup',title:'Уборка',minutes:20,resources:{cook:1},after:ends});
 tasks.push({id:'reserve',title:'Резерв',minutes:30,resources:{cook:1},after:['cleanup']});
 }
 return {tasks,missing,info};
}
function renderDynamicSchedule(list,p,add){
 try{
 add('<p>Чаша: '+esc(p.bowlLitres||'не указана')+' л · допустимая загрузка: '+esc(p.loadLitres||'не указана')+' л. Для пересчёта по объёму укажите объём порции готовящегося блюда. Используйте загрузку из инструкции для выбранного режима.</p>');
 const plan=buildMenuSchedule(list,p,s,window.scheduleData||{},r=>estimate(r).n);
 add('<h2>План по текущему меню</h2><p>Для детского диапазона берём верхнюю границу. Подготовка и упаковка растут пропорционально объёму. Длительность тушения не сокращается. Для готовящихся блюд укажите порции за один цикл. Пока значение не задано, используется выход исходного рецепта.</p>');
 if(plan.missing.length)add('<aside>Расчёт неполный. Нет этапов или выхода порций: '+plan.missing.map(esc).join(', ')+'. Эти блюда не включены во время.</aside>');
 add(plan.info.map(x=>'<article><b>'+esc(x.title)+'</b><p>'+x.count+' подачи · '+x.servings.toFixed(1)+' взрослых порций · '+x.factor.toFixed(2)+' исходных партий</p><label>Порций в исходном рецепте<input type=number min=0.1 max=1000 step=any value="'+x.yield+'" data-id="'+x.id+'" onchange="if(this.checkValidity()){s.yields=s.yields||{};s.yields[this.dataset.id]=+this.value;save();go(5)}else this.reportValidity()"></label>'+((window.scheduleData||{})[x.id]?.mode==='cooked'?'<label>Порций за один цикл мультиварки<input type=number min=0.1 max=1000 step=any placeholder="Пока как в исходном рецепте" value="'+(s.cyclePortions?.[x.id]||'')+'" data-id="'+x.id+'" onchange="if(this.checkValidity()){s.cyclePortions=s.cyclePortions||{};s.cyclePortions[this.dataset.id]=+this.value;save();go(5)}else this.reportValidity()"></label><label>Объём одной порции в чаше, л<input type=number min=0.01 max=50 step=0.01 value="'+(s.portionLitres?.[x.id]||'')+'" data-id="'+x.id+'" onchange="if(this.checkValidity()){s.portionLitres=s.portionLitres||{};s.portionLitres[this.dataset.id]=+this.value;save();go(5)}else this.reportValidity()"></label>':'')+'</article>').join(''));
 if(!plan.info.length)return;
 const capacity={cook:1,multi:(p.f8||'').includes('Мультиварка')?1:0};
 const result=planCooking(plan.tasks,capacity),limit=Number(p.f2)||240;
 const complete=!plan.missing.length;
 add('<aside id=schedule-total>'+(complete?'Расчётная длительность':'Только известные блюда')+': '+result.minutes+' мин. '+(result.minutes>limit?'Превышение '+(result.minutes-limit)+' мин.':complete?'В пределах заданного времени.':'Полное время неизвестно.')+'</aside>');
 add('<p>Длительности предварительные. Для охлаждения 60 минут — оценка, а не гарантия температуры. Подготовка полуфабрикатов не включает последующую готовку. При изменении меню или порций график строится заново.</p>');
 add(result.tasks.map(t=>'<p><b>'+t.start+'–'+t.end+' мин</b> · '+esc(t.title)+'</p>').join(''));
 if((window.prepPlan?.finish||[]).length){
 const ids=new Set(list.map(r=>r.pdf_page));
 add('<h3>Перед подачей</h3>'+window.prepPlan.finish.filter(r=>ids.has(r.id)).map(r=>'<details><summary>'+esc(r.title)+'</summary>'+esc(r.note)+'</details>').join(''));
 }
 }catch(e){add('<aside>'+esc(e.message)+'</aside>')}
}
if(typeof module!=='undefined')module.exports={buildMenuSchedule};
