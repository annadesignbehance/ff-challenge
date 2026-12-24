function renderInventory(add,p){
s.stock=Array.isArray(s.stock)?s.stock:[];
add('<h2>Запасы</h2><p>Добавляйте уже упакованные заготовки. Порция — ваша собственная единица учёта. Свободное место в ящиках пока отмечается вручную.</p><form id=stock-form><div class=grid><label>Название<input name=title required maxlength=120></label><label>Количество порций<input name=portions type=number min=0.5 max=1000 step=0.5 required></label><label>Ящик<input name=drawer type=number min=1 max="'+p.f3+'" value=1 required></label><label>Дата упаковки<input name=date type=date required></label></div><button>Добавить заготовку</button></form><div id=stock-items></div>');
const form=document.querySelector('#stock-form');
form.elements.date.value=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
form.onsubmit=e=>{
e.preventDefault();const d=Object.fromEntries(new FormData(form));
if(!d.title.trim()){form.elements.title.setCustomValidity('Введите название');form.elements.title.reportValidity();return}
s.stock.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2),title:d.title.trim(),portions:+d.portions,drawer:+d.drawer,date:d.date});save();go(3);
};
form.elements.title.oninput=()=>form.elements.title.setCustomValidity('');
document.querySelector('#stock-items').innerHTML=s.stock.map((x,i)=>'<article><b>'+esc(x.title)+'</b><p>'+x.portions+' порц. · ящик '+x.drawer+' · '+esc(x.date)+(x.drawer>+p.f3?' · проверьте номер ящика':'')+'</p><button onclick="useStock('+i+')" '+(x.portions<0.5?'disabled':'')+'>Использовать ½ порции</button></article>').join('')+(s.stockUndo?'<button onclick="undoStock()">Отменить последнее списание</button>':'');
}
function useStock(i){
const x=s.stock[i];if(!x||x.portions<0.5)return;
s.stockUndo={id:x.id,previous:x.portions};x.portions=Math.round((x.portions-.5)*2)/2;save();go(3);
}
function undoStock(){const u=s.stockUndo,x=s.stock.find(x=>x.id===u?.id);if(x)x.portions=u.previous;delete s.stockUndo;save();go(3)}
