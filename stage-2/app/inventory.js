function drawerSpace(profile,state,drawer){
const capacity=Number(profile.f4)*Number(profile.f5)*Number(profile.f6)/1000;
const items=(state.stock||[]).filter(x=>!x.removed&&Number(x.drawer)===drawer);
const other=state.otherLitres?.[drawer],known=other!==undefined&&other!==''&&Number.isFinite(Number(other));
const unknown=items.filter(x=>!(Number(x.litres)>0)).length;
const used=items.reduce((n,x)=>n+(Number(x.litres)||0),0)+(known?Number(other):0);
return {capacity,used,unknown,known,free:capacity-used,complete:known&&!unknown};
}
function freezerSummary(profile,state){
const drawers=Array.from({length:Number(profile.f3)||0},(_,i)=>drawerSpace(profile,state,i+1));
const invalid=(state.stock||[]).some(x=>!x.removed&&(x.drawer<1||x.drawer>+profile.f3));
return drawers.length&&!invalid&&drawers.every(x=>x.complete)?drawers.reduce((a,x)=>a+Math.max(0,x.free),0).toFixed(1)+' л':'нужно уточнить объёмы';
}
function renderInventory(add,p){
s.stock=Array.isArray(s.stock)?s.stock:[];
add('<h2>Вместимость ящиков</h2><p>Объём считается по внутренним размерам. Укажите место, занятое продуктами, которых нет в списке заготовок. Старые оценки по четвертям не используются, чтобы не вычитать одни продукты дважды.</p>');
for(let drawer=1;drawer<=+p.f3;drawer++){
const v=drawerSpace(p,s,drawer);
add('<article><b>Ящик '+drawer+' · '+v.capacity.toFixed(1)+' л</b><label>Другие продукты, л · 0, если их нет<input type=number min=0 step=0.1 value="'+esc(s.otherLitres?.[drawer]??'')+'" data-drawer="'+drawer+'" onchange="if(this.checkValidity()){s.otherLitres=s.otherLitres||{};s.otherLitres[this.dataset.drawer]=+this.value;save();go(3)}"></label><p>Учтено '+v.used.toFixed(1)+' л. '+(v.free<0?'Переполнение на '+(-v.free).toFixed(1)+' л.':v.complete?'Осталось '+v.free.toFixed(1)+' л.':'Остаток неизвестен.')+(v.unknown?' Без объёма: '+v.unknown+' заготовок.':'')+'</p></article>');
}
add('<h2>Запасы</h2><p>Указывайте суммарный внешний объём всех упаковок записи, включая крышки и свободное место внутри. Частичное использование еды не уменьшает размер контейнера. После опустошения уберите упаковку кнопкой ниже. Совпадение литров не гарантирует, что упаковки подойдут по форме.</p><form id=stock-form><div class=grid><label>Название<input name=title required maxlength=120></label><label>Количество порций<input name=portions type=number min=0.5 max=1000 step=0.5 required></label><label>Ящик<input name=drawer type=number min=1 max="'+p.f3+'" value=1 required></label><label>Объём упаковок, л<input name=litres type=number min=0.01 max=1000 step=0.01 required></label><label>Дата упаковки<input name=date type=date required></label></div><button>Добавить заготовку</button></form><div id=stock-items></div>');
const form=document.querySelector('#stock-form');
form.elements.date.value=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
form.onsubmit=e=>{
e.preventDefault();const d=Object.fromEntries(new FormData(form));
if(!d.title.trim()){form.elements.title.setCustomValidity('Введите название');form.elements.title.reportValidity();return}
s.stock.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2),title:d.title.trim(),portions:+d.portions,drawer:+d.drawer,litres:+d.litres,date:d.date});save();go(3);
};
form.elements.title.oninput=()=>form.elements.title.setCustomValidity('');
document.querySelector('#stock-items').innerHTML=s.stock.map((x,i)=>x.removed?'':'<article><b>'+esc(x.title)+'</b><p>'+x.portions+' порц. · '+esc(x.date)+(x.drawer>+p.f3?' · ящик отсутствует, выберите другой':'')+'</p><label>Ящик<input type=number min=1 max="'+p.f3+'" value="'+x.drawer+'" onchange="editStock(this,'+i+',\'drawer\')"></label><label>Объём упаковок, л<input type=number min=0.01 max=1000 step=0.01 value="'+(x.litres||'')+'" onchange="editStock(this,'+i+',\'litres\')"></label><button onclick="useStock('+i+')" '+(x.portions<0.5?'disabled':'')+'>Использовать ½ порции</button> '+(x.portions===0?'<button onclick="removePackage('+i+')">Убрать пустые упаковки</button>':'')+'</article>').join('')+(s.stockUndo?'<button onclick="undoStock()">Отменить последнее действие</button>':'');
}
function snapshotStock(x){s.stockUndo={id:x.id,previous:{...x}}}
function editStock(el,i,key){if(!el.checkValidity()){el.reportValidity();return}const x=s.stock[i];snapshotStock(x);x[key]=Number(el.value);save();go(3)}
function useStock(i){
const x=s.stock[i];if(!x||x.removed||x.portions<0.5)return;
snapshotStock(x);x.portions=Math.round((x.portions-.5)*2)/2;save();go(3);
}
function removePackage(i){const x=s.stock[i];if(!x||x.portions!==0)return;snapshotStock(x);x.removed=true;save();go(3)}
function undoStock(){const u=s.stockUndo,x=s.stock.find(x=>x.id===u?.id);if(x){if(typeof u.previous==='number')x.portions=u.previous;else {Object.assign(x,u.previous);x.removed=Boolean(u.previous.removed)}}delete s.stockUndo;save();go(3)}
if(typeof module!=='undefined')module.exports={drawerSpace,freezerSummary};
