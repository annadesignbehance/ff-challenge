function forecastFreezer(list,p,state,spaceFor){
const family=Number(p.f0)+Array.from({length:Number(p.f1)||0},(_,i)=>state.parts?.[i]&&state.parts[i]!=='range'?Number(state.parts[i])/6:2/3).reduce((a,b)=>a+b,0);
const counts=new Map();for(const r of list){const x=counts.get(r.pdf_page)||{r,count:0};x.count++;counts.set(r.pdf_page,x)}
const rows=[],missing=[],packages=[];
for(const [id,{r,count}] of counts){
const v=state.futurePacks?.[id]||{},servings=count*family;
if(v.mode==='fresh'){rows.push({id,title:r.title,servings,count,packs:0,volume:0,mode:'fresh'});continue}
if(v.mode!=='freeze'||!(+v.portions>0)||!(+v.litres>0)){missing.push(r.title);rows.push({id,title:r.title,servings,count,mode:'unknown'});continue}
const packs=Math.ceil(servings/+v.portions-1e-10);
if(packs>500){missing.push(r.title+' — слишком много упаковок');rows.push({id,title:r.title,servings,count,mode:'unknown'});continue}
rows.push({id,title:r.title,servings,count,packs,volume:packs*+v.litres,mode:'freeze'});
for(let i=0;i<packs;i++)packages.push({id,title:r.title,litres:+v.litres});
}
const drawers=Array.from({length:+p.f3||0},(_,i)=>({...spaceFor(p,state,i+1),drawer:i+1}));
const invalid=(state.stock||[]).some(x=>!x.removed&&(x.drawer<1||x.drawer>+p.f3));
const known=drawers.length>0&&drawers.every(x=>x.complete)&&!invalid;
const total=packages.reduce((n,x)=>n+x.litres,0);
let remaining=drawers.map(x=>Math.max(0,x.free)),unplaced=[];
for(const pack of packages.sort((a,b)=>b.litres-a.litres)){
const eligible=remaining.map((v,i)=>({v,i})).filter(x=>x.v+1e-9>=pack.litres).sort((a,b)=>a.v-b.v)[0];
if(!eligible){unplaced.push(pack);continue}
pack.drawer=eligible.i+1;remaining[eligible.i]-=pack.litres;
}
return {rows,missing,known,total,free:drawers.reduce((n,x)=>n+Math.max(0,x.free),0),drawers,packages,unplaced,remaining,complete:known&&!missing.length};
}
function renderFreezerForecast(list,p,add,page){
const result=forecastFreezer(list,p,s,drawerSpace);
add('<h2>Поместятся ли будущие заготовки?</h2><p>Расчёт для всего текущего меню. Уже имеющиеся заготовки занимают место, но пока не заменяют блюда из плана. Выберите, что замораживать. Для компонентов одного блюда учтите все отдельные пакеты. Советы по пригодности к заморозке здесь не проверяются.</p>');
add(result.rows.map(x=>{
const v=s.futurePacks?.[x.id]||{};
return '<article><b>'+esc(x.title)+'</b><p>'+x.servings.toFixed(1)+' взрослых порций с учётом повторов</p><label>Хранение<select data-id="'+x.id+'" onchange="setFuturePack(this,\'mode\','+page+')">'+[['','Выберите'],['freeze','В морозилку'],['fresh','Свежая сборка · место не требуется']].map(([value,label])=>'<option value="'+value+'" '+(v.mode===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+(v.mode==='freeze'?'<label>Взрослых порций в одной упаковке<input type=number min=0.1 max=1000 step=any value="'+esc(v.portions||'')+'" data-id="'+x.id+'" onchange="setFuturePack(this,\'portions\','+page+')"></label><label>Внешний объём одной упаковки, л<input type=number min=0.01 max=1000 step=0.01 value="'+esc(v.litres||'')+'" data-id="'+x.id+'" onchange="setFuturePack(this,\'litres\','+page+')"></label>':'')+(x.mode==='freeze'?'<p>'+x.packs+' упак. · '+x.volume.toFixed(2)+' л</p>':'')+'</article>';
}).join(''));
let message;
if(!result.complete)message='Расчёт неполный. '+(result.missing.length?'Уточните упаковки или способ хранения для '+result.missing.length+' блюд. ':'')+(!result.known?'В «Морозилке» заполните объёмы запасов и других продуктов по ящикам.':'');
else if(result.drawers.some(x=>x.free<0))message='Один из ящиков уже переполнен по введённым объёмам. Перераспределите существующие запасы.';
else if(result.total>result.free+1e-9)message='Не хватает '+(result.total-result.free).toFixed(2)+' л.';
else if(result.unplaced.length)message='Общего объёма достаточно, но распределить все упаковки по ящикам не удалось. Попробуйте меньшие упаковки или освободите целый ящик.';
else message='По объёму помещается. Проверьте форму и размеры упаковок.';
add('<aside id=forecast-status>'+message+'<p>Для будущих заготовок учтено '+result.total.toFixed(2)+' л.'+(result.known?' Сейчас свободно '+result.free.toFixed(2)+' л.':'')+'</p></aside>');
if(result.complete&&!result.unplaced.length&&result.drawers.every(x=>x.free>=0)){
add('<h3>Предложение по размещению</h3>'+result.drawers.map((d,i)=>'<p>Ящик '+d.drawer+': '+result.packages.filter(x=>x.drawer===d.drawer).length+' новых упаковок · остаток '+result.remaining[i].toFixed(2)+' л</p>').join('')+'<details><summary>Какие упаковки куда</summary>'+result.packages.map(x=>'<p>'+esc(x.title)+' · '+x.litres+' л → ящик '+x.drawer+'</p>').join('')+'</details>');
}
}
function setFuturePack(el,key,page){
if(!el.checkValidity()){el.reportValidity();return}
s.futurePacks=s.futurePacks||{};const id=el.dataset.id;
s.futurePacks[id]=s.futurePacks[id]||{};
s.futurePacks[id][key]=key==='mode'?el.value:el.value===''?'':Number(el.value);
save();go(page);
}
if(typeof module!=='undefined')module.exports={forecastFreezer};
