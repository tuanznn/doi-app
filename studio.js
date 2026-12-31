(()=>{
'use strict';
const B=window.DoiBridge,d=B.data,$=id=>document.getElementById(id),q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),money=v=>Number(v).toLocaleString('en-US')+' ₫',id=()=>Date.now()+Math.floor(Math.random()*1000),iso=x=>[x.getFullYear(),String(x.getMonth()+1).padStart(2,'0'),String(x.getDate()).padStart(2,'0')].join('-'),today=()=>iso(new Date()),save=()=>{B.persist();B.render();draw()},sum=(a,t)=>a.reduce((s,x)=>s+(x.type===t?x.amount:0),0),net=a=>sum(a,'income')-sum(a,'expense');
for(const k of ['habits','pages','moves','rules','loans','trash'])d[k]??=[];
d.wallets??=['Ví chính'];
const insert=(el,html)=>el.insertAdjacentHTML('beforeend',html);
window.importBook=b=>{
 if(!DoiCloud.authorized?.())return alert('Đăng nhập Google và kết nối đồng bộ trước khi nhập sổ riêng.');
 if(d.imports.includes('money-note-2026'))return alert('Sổ này đã được nhập.');
 const old=d.transactions.filter(x=>x.date>='2026-08-01'&&x.date<='2026-12-31');
 const lines=[8,9,10,11,12].map(m=>{let list=b.transactions.filter(x=>Number(x.date.slice(5,7))===m);return 'T'+m+' · '+list.length+' khoản · '+money(sum(list,'income'))+' / '+money(sum(list,'expense'))});
 if(!confirm('Nhập vào '+$('accountEmail').textContent+'?\nThu / Chi\n'+lines.join('\n')+'\nThay '+old.length+' giao dịch trong 08–12/2026 bằng '+b.transactions.length+' giao dịch. Giữ các mục khác.'))return;
 const map=new Map();for(const item of b.groups){let g=d.groups.find(g=>g.name===item.name);if(!g){g={...item,id:Date.now()+d.groups.length};d.groups.push(g)}else if(g.type!==item.type)g.type='both';map.set(item.id,g.id)}
 const base=Date.now();d.transactions=d.transactions.filter(x=>!old.includes(x)).concat(b.transactions.map((x,i)=>({...x,id:base+i,groupId:map.get(x.groupId)})));d.imports.push('money-note-2026');$('closeModal').click();B.setSelected('2026-12-28');B.activate('home');save();B.showToast('Đã nhập sổ MoneyNote');
};
const btn=(k,label)=>`<button type="button" class="secondary" data-do="${k}">${label}</button>`;
insert(document.body,'<button hidden id="undoLast">↶ Hoàn tác</button>');
let last,timeout;
window.addEventListener('doi-save',e=>{
 if(!e.detail)return;
 const prev=JSON.parse(e.detail);
 const removed=['transactions','events','goals','journal','tables','projects','pages','habits','rules','loans','budgets','groups'].flatMap(k=>(prev[k]||[]).filter(a=>!(d[k]||[]).some(b=>b.id===a.id)).map(a=>({k,a})));
 if(removed.length&&removed.length<50){d.trash.unshift(...removed);d.trash=d.trash.slice(0,60);localStorage.setItem(DoiCloud.storeKey(),JSON.stringify(d))}
 last=e.detail;$('undoLast').hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>$('undoLast').hidden=true,12000);
});
$('undoLast').onclick=()=>{if(!last)return;localStorage.setItem(DoiCloud.storeKey(),last);DoiCloud.changed();location.reload()};
const sections={report:'Báo cáo',wallets:'Ví và công nợ',workspace:'Trang cá nhân',board:'Kanban và tiến độ',habits:'Thói quen',find:'Tìm kiếm',bin:'Thùng rác'};
for(const [k,v] of Object.entries(sections)){
 insert(q('main'),`<section class="page" id="page-${k}"><div class="page-heading"><h1>${v}</h1></div><section class="surface studio" id="v-${k}"></section></section>`);
 insert(q('#page-menu .menu-grid'),`<button class="menu-card" data-route="${k}"><strong>${v}</strong><span>›</span></button>`);
}
insert(q('#page-menu [data-open-account]'),'<small id="syncLabel" role="status"></small>');
const routes={home:'Tổng quan',planning:'Lịch cá nhân',finance:'Thu - Chi',history:'Lịch sử giao dịch',budget:'Ngân sách',savings:'Tiết kiệm',journal:'Nhật ký',goals:'Mục tiêu',tables:'Bảng và dự án',settings:'Phong cách',menu:'Menu',...sections};
d.layout??=[['Hôm nay','home','planning','find'],['Tài chính','finance','history','report','wallets','budget','savings'],['Không gian','journal','workspace','goals','habits','board','tables'],['Cá nhân','settings','bin','menu']];
const side=document.createElement('div');side.id='sideNav';q('.nav').after(side);
const omitted53=new Set(['planning','goals','tables','workspace','board']);
function nav(){side.innerHTML=d.layout.map(([name,...links],i)=>`<details ${d.folded?.[i]?'':'open'}><summary>${esc(name)}</summary>${links.filter(k=>!omitted53.has(k)).map(k=>`<button draggable="true" class="${document.body.dataset.view===k?'chosen':''}" data-go="${esc(k)}">${esc(routes[k])}</button>`).join('')}</details>`).join('');
 [...side.children].forEach((el,i)=>el.ontoggle=()=>{if(Boolean(d.folded?.[i])===!el.open)return;d.folded??={};d.folded[i]=!el.open;B.persist()})}
let dragging;side.ondragstart=e=>{dragging=e.target.dataset.go;e.dataTransfer.setData('text/plain',dragging)};side.ondragover=e=>e.preventDefault();side.ondrop=e=>{e.preventDefault();let k=e.target.dataset.go;if(!k||!dragging||k===dragging)return;d.layout=d.layout.map(a=>a.filter(v=>v!==dragging));const dest=d.layout.find(a=>a.includes(k));dest.splice(dest.indexOf(k),0,dragging);dragging=null;B.persist();nav()};
side.onclick=e=>{const k=e.target.dataset.go;if(k==='history'){B.activate('finance');q('.finance-list').scrollIntoView()}else if(k)B.activate(k)};
const oldPage=DoiEnhance.pageChanged;DoiEnhance.pageChanged=k=>{oldPage(k);nav();draw()};
const a=d.appearance,root=document.documentElement;
insert(q('#page-settings .settings-panel'),`<label class="settings-label">Chế độ<select id="mode"><option value="light">Sáng</option><option value="dark">Tối</option><option value="system">Theo thiết bị</option></select></label><label class="settings-label">Kiểu chữ<select id="face"><option>system-ui</option><option>Arial</option><option>Georgia</option></select></label><label class="settings-label">Bo góc<input type="range" min="2" max="26" id="radius"></label>`);
function theme(){root.dataset.night=String(a.mode==='dark'||a.mode==='system'&&matchMedia('(prefers-color-scheme:dark)').matches);root.style.setProperty('--round',(Number(a.radius)||18)+'px');root.style.setProperty('--face',a.face||'system-ui')}
for(const k of ['mode','face','radius']){if(a[k])$(k).value=a[k];$(k).onchange=()=>{a[k]=$(k).value;theme();B.persist()}}
theme();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);
let start=today().slice(0,7)+'-01',end=today(),active=0;
const tx=()=>d.transactions.filter(x=>x.date>=start&&x.date<=end);
const options=arr=>arr.map(x=>`<option>${esc(x)}</option>`).join('');
const row=(text,actions='')=>`<div class="line5"><div>${text}</div><div>${actions}</div></div>`;
const field=(name,label,type='text')=>`<label>${label}<input required name="${name}" type="${type}" ${type==='number'?'min="1" step="1"':type==='date'?'value="'+today()+'"':''}></label>`;
const form=(k,html,label='Thêm')=>`<form class="f5" data-f="${k}">${html}<button class="primary">${label}</button></form>`;
const dateText=t=>t.split('-').reverse().join('/');
function report(){
 const rows=tx(),inc=sum(rows,'income'),exp=sum(rows,'expense'),days=Math.max(1,(Date.parse(end)-Date.parse(start))/86400000+1);
 const months=[...new Set(rows.map(x=>x.date.slice(0,7)))].sort(),max=Math.max(1,...months.flatMap(m=>['income','expense'].map(t=>sum(rows.filter(x=>x.date.startsWith(m)),t))));
 const prev=new Date(end+'T12:00');prev.setDate(1);prev.setMonth(prev.getMonth()-1);const prevList=d.transactions.filter(x=>x.date.startsWith(iso(prev).slice(0,7)));
 let bal=net(d.transactions.filter(x=>x.date<start)),points=[bal];for(const day of [...new Set(rows.map(x=>x.date))].sort()){bal+=net(rows.filter(x=>x.date===day));points.push(bal)}
 const low=Math.min(...points),span=Math.max(...points)-low||1;
 return `<div class="tools5">${['Hôm nay','7 ngày','Tháng này','Năm nay','Tất cả'].map((v,i)=>btn('period:'+i,v)).join('')}</div><div class="tools5"><label>Từ<input id="from5" type="date" value="${start}"></label><label>Đến<input id="to5" type="date" value="${end}"></label>${btn('export','Xuất CSV cho Excel')}</div>
 <div class="stats5"><div>Thu<b>${money(inc)}</b></div><div>Chi<b>${money(exp)}</b></div><div>Chênh lệch<b>${money(inc-exp)}</b></div></div>
 <p>Chi trung bình ${money(Math.round(exp/days))}/ngày</p><h3>Thu và chi theo tháng</h3>${months.map(m=>{let list=rows.filter(x=>x.date.startsWith(m));return `<div class="bars5">${m} · ${money(sum(list,'income'))} / ${money(sum(list,'expense'))}<i style="width:${sum(list,'income')/max*100}%"></i><i style="width:${sum(list,'expense')/max*100}%"></i></div>`}).join('')||'Chưa có giao dịch'}
 <p>Tháng trước mốc kết thúc (${iso(prev).slice(0,7)}) · Thu ${money(sum(prevList,'income'))} · Chi ${money(sum(prevList,'expense'))}</p>
 <h3>Số dư theo ngày giao dịch</h3><svg viewBox="0 0 600 100" width="100%" aria-label="Biến động số dư"><polyline fill="none" stroke="var(--personal-accent)" stroke-width="3" points="${points.map((p,i)=>[i*600/(points.length-1||1),96-(p-low)/span*90].join(',')).join(' ')}"/></svg>
 <p>${money(points[0])} → ${money(bal)}</p><p>Dự báo cuối tháng này theo dòng tiền trung bình từ đầu tháng · ${money(Math.round(net(d.transactions.filter(x=>x.date<=today()))+net(d.transactions.filter(x=>x.date>=today().slice(0,7)+'-01'&&x.date<=today()))/new Date().getDate()*(new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate()-new Date().getDate())))}</p>
 ${rows.slice().reverse().map(x=>row(dateText(x.date)+' · '+esc(x.title),money(x.type==='income'?x.amount:-x.amount))).join('')}`
}
function draw(){
 const k=document.body.dataset.view,el=$('v-'+k);if(!el)return;if(k==='habits'&&window.DoiHabits){window.DoiHabits.render();return}
 if(k==='report')el.innerHTML=report();
 if(k==='wallets')el.innerHTML=d.wallets.map(w=>row(esc(w),money(net(d.transactions.filter(x=>(x.wallet||'Ví chính')===w))+d.moves.reduce((n,m)=>n+(m.to===w?m.amount:m.from===w?-m.amount:0),0)))).join('')+form('wallet',field('name','Tên ví'))+
 (d.wallets.length>1?form('move','<label>Từ<select name="from">'+options(d.wallets)+'</select></label><label>Sang<select name="to">'+options(d.wallets)+'</select></label>'+field('amount','Số tiền','number'),'Chuyển tiền'):'')+
 '<h3>Công nợ</h3>'+form('loans','<select name="type">'+options(['Đi vay','Cho vay'])+'</select>'+field('name','Người liên quan')+field('amount','Số tiền','number')+field('date','Hạn','date'))+d.loans.map(x=>row(esc(x.type+' · '+x.name)+' · '+money(x.amount)+' · '+dateText(x.date),btn('paid:'+x.id,x.done?'Đã trả':'Đánh dấu đã trả'))).join('')+
 '<details><summary>Giao dịch đánh dấu nợ</summary>'+d.transactions.filter(x=>x.debt).map(x=>row(esc(x.title)+' · '+dateText(x.date),money(x.amount))).join('')+'</details><h3>Giao dịch định kỳ</h3>'+form('rules','<select name="type">'+options(['Chi','Thu'])+'</select>'+field('name','Tên')+field('amount','Số tiền','number')+field('date','Từ ngày','date')+'<select name="mode">'+options(['Nhắc xác nhận','Tự động'])+'</select>')+d.rules.map(x=>row(esc(x.name)+' · '+dateText(x.date)+' · '+money(x.amount),(x.date<=today()?btn('pay:'+x.id,'Ghi nhận'):'')+btn('del:rules:'+x.id,'Xóa'))).join('');
 if(k==='habits')el.innerHTML=form('habits',field('name','Thói quen'))+d.habits.map(x=>row(esc(x.name)+' · '+x.days.length+' ngày<br>'+Array.from({length:21},(_,i)=>{let dt=new Date();dt.setDate(dt.getDate()+i-20);return `<i class="dot5 ${x.days.includes(iso(dt))?'ok':''}" title="${iso(dt)}"></i>`}).join(''),btn('tick:'+x.id,x.days.includes(today())?'✓ Hôm nay':'Hoàn thành')+btn('del:habits:'+x.id,'Xóa'))).join('');
 if(k==='board')el.innerHTML=`<div class="tools5"><button class="primary" data-add="project">＋ Dự án</button></div><div class="board5">${d.statusSettings.map(st=>`<div data-lane="${esc(st.id)}"><h3 style="border-top:4px solid ${esc(st.color)}">${esc(st.name)}</h3>${d.projects.filter(p=>p.statusKey===st.id).map(p=>`<article draggable="true" data-pid="${p.id}">${esc(p.icon+' '+p.title)}<br><progress value="${p.progress}" max="100"></progress> ${p.progress}%<br><button class="secondary" data-edit-project="${p.id}">Sửa</button></article>`).join('')}</div>`).join('')}</div><h3>Mốc dự án</h3>${d.projects.filter(p=>p.due).sort((a,b)=>a.due.localeCompare(b.due)).map(p=>row(dateText(p.due),esc(p.title))).join('')}`;
 if(k==='bin')el.innerHTML=d.trash.map(({a},i)=>row(esc(a.name||a.title||a.text||'Bản ghi'),btn('restore:'+i,'Khôi phục'))).join('')||'Thùng rác trống';
 if(k==='find'){el.innerHTML='<input type="search" id="search5" placeholder="Tìm trong Đời" aria-label="Tìm trong Đời"><div id="found5"></div>';$('search5').oninput=e=>{const v=e.target.value.toLowerCase().trim();$('found5').innerHTML=v?Object.entries({journal:'journal',transactions:'finance',habits:'habits',loans:'wallets',rules:'wallets'}).map(([key,page])=>d[key].filter(x=>JSON.stringify(x).toLowerCase().includes(v)).slice(0,40).map(x=>row(esc(x.title||x.name||x.text||x.date),`<button class="secondary" data-route="${page}">${routes[page]}</button>`)).join('')).join('')||'Không tìm thấy':''};}
 if(k==='workspace')editor(el)
}

function editor(el){
 let p=d.pages.find(x=>x.id===active)||d.pages[0];active=p?.id;
 el.innerHTML=`<div class="tools5">${btn('new','＋ Trang mới')}${p?btn('child','＋ Trang con'):''}</div><div class="tools5">${d.pages.map(x=>btn('open:'+x.id,esc((d.pages.find(y=>y.id===x.parent)?.title||'')+(x.parent?' / ':'')+x.title))).join('')}</div>`;
 if(!p)return;
 insert(el,`<form data-f="doc" class="f5"><input name="title" value="${esc(p.title)}" required aria-label="Tiêu đề"><div class="tools5">${btn('bold','Đậm')}${btn('head','Tiêu đề')}${btn('todo','☐ Việc')}<input id="ink5" type="color" aria-label="Màu chữ"><select name="link"><option value="">Liên kết trang</option>${d.pages.filter(x=>x!==p).map(x=>`<option value="${x.id}" ${p.link==x.id?'selected':''}>${esc(x.title)}</option>`).join('')}</select>${p.link?btn('open:'+p.link,'Mở liên kết'):''}</div><div id="edit5" contenteditable="true" role="textbox" aria-label="Nội dung"></div><label>Tệp đính kèm dưới 500 KB<input type="file" name="file"></label><button class="primary">Lưu trang</button>${btn('del:pages:'+p.id,'Xóa')}</form>`);
 const edit=$('edit5');edit.innerHTML=clean(p.body||'');edit.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))};edit.ondrop=e=>e.preventDefault();
 $('ink5').oninput=e=>{edit.focus();document.execCommand('foreColor',false,e.target.value)};
 if(p.file&&/^data:[\w+./-]+;base64,/.test(p.file.url)){const link=document.createElement('a');link.href=p.file.url;link.download=p.file.name;link.textContent='Tải '+p.file.name;el.append(link);if(/^data:image\/(jpeg|png|webp);/.test(p.file.url)){const img=new Image();img.src=p.file.url;img.style.maxWidth='100%';el.append(img)}}
}
function clean(html){const t=document.createElement('template');t.innerHTML=html;for(const el of t.content.querySelectorAll('*')){if(!['DIV','P','H2','BR','B','STRONG','FONT','INPUT','SPAN'].includes(el.tagName)){el.replaceWith(el.textContent);continue}let color=el.getAttribute('color'),checked=el.hasAttribute('checked');for(const a of [...el.attributes])el.removeAttribute(a.name);if(color&&/^#[0-9a-f]{6}$/i.test(color))el.setAttribute('color',color);if(el.tagName==='INPUT'){el.type='checkbox';el.defaultChecked=checked}}return t.innerHTML}
function record(x){d.transactions.push({id:id(),title:x.name,date:x.date,type:x.type==='Thu'?'income':'expense',amount:x.amount,note:'Định kỳ',category:'',groupId:null});const dt=new Date(x.date+'T12:00'),day=Number(x.origin.slice(8));dt.setDate(1);dt.setMonth(dt.getMonth()+1);dt.setDate(Math.min(day,new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate()));x.date=iso(dt)}
function recurring(){let changed=false;for(const x of d.rules){let count=0;while(x.date<=today()&&x.mode==='Tự động'&&count++<120){record(x);changed=true}}if(changed)save();if(d.rules.some(x=>x.date<=today()))B.showToast('Có khoản đến hạn trong Ví và công nợ')}
document.addEventListener('submit',async e=>{
 const f=e.target,k=f.dataset.f;if(!k)return;e.preventDefault();const v=Object.fromEntries(new FormData(f));if(v.amount)v.amount=Number(v.amount);
 if(k==='wallet'){let w=v.name.trim();if(!w||d.wallets.includes(w))return B.showToast('Chọn tên ví khác');d.wallets.push(w)}
 if(k==='move'){if(v.from===v.to)return B.showToast('Chọn hai ví khác nhau');d.moves.push({...v,date:today()})}
 if(k==='loans'||k==='rules'||k==='habits')d[k].push({...v,id:id(),days:[],origin:v.date});
 if(k==='doc'){const p=d.pages.find(x=>x.id===active);if(v.file.size>500000)return alert('Tệp quá lớn');if(v.file.size){let reader=new FileReader();let url=await new Promise(resolve=>{reader.onload=()=>resolve(reader.result);reader.readAsDataURL(v.file)});p.file={url,name:v.file.name}}
 all('#edit5 input').forEach(x=>x.defaultChecked=x.checked);Object.assign(p,{body:clean($('edit5').innerHTML),title:v.title,link:Number(v.link)})}
 save();if(k==='rules')recurring();B.showToast('Đã lưu')
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b)return;
 const [k,x,y]=b.dataset.do.split(':'),n=Number(x);
 if(['bold','head','todo'].includes(k)){$('edit5').focus();document.execCommand(k==='head'?'formatBlock':k==='todo'?'insertHTML':'bold',false,k==='head'?'h2':k==='todo'?'<div><input type="checkbox"> </div>':null);return}
 if(k==='period'){let dt=new Date();dt.setDate(dt.getDate()-6);start=[today(),iso(dt),today().slice(0,7)+'-01',today().slice(0,4)+'-01-01',d.transactions.map(x=>x.date).sort()[0]||today()][n];end=n===4?[today(),...d.transactions.map(x=>x.date)].sort().pop():today();return draw()}
 if(k==='export'){
 const cell=s=>'"'+String(s??'').replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"';
 const rows=[['Ngày','Nhóm','Tên','Ví','Thu','Chi','Ghi chú'],...tx().map(t=>[t.date,t.category,t.title,t.wallet||'Ví chính',t.type==='income'?t.amount:0,t.type==='expense'?t.amount:0,t.note]),['Tổng','','','',sum(tx(),'income'),sum(tx(),'expense'),'']];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='Doi-'+start+'_'+end+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return}
 if(k==='paid'){let l=d.loans.find(x=>x.id===n);l.done=!l.done}
 if(k==='tick'){const h=d.habits.find(x=>x.id===n);h.days=h.days.includes(today())?h.days.filter(v=>v!==today()):[...h.days,today()]}
 if(k==='pay')record(d.rules.find(t=>t.id===n));
 if(k==='new'||k==='child'){const name=prompt('Tên trang');if(!name?.trim())return;let p={id:id(),title:name,parent:k==='child'?active:null};d.pages.push(p);active=p.id}
 if(k==='open'){active=n;return draw()}
 if(k==='del'){if(!confirm('Chuyển vào thùng rác?'))return;d[x]=d[x].filter(v=>v.id!==Number(y))}
 if(k==='restore'){const {k:key,a}=d.trash[n];if(!Array.isArray(d[key])||d[key].some(x=>x.id===a.id))return;d[key].push(a);d.trash.splice(n,1)}
 save()
});
document.addEventListener('change',e=>{if(['from5','to5'].includes(e.target.id)&&e.target.value){start=$('from5').value;end=$('to5').value;if(start>end){B.showToast('Ngày kết thúc phải từ ngày bắt đầu');return}draw()}});
const board=$('v-board');board.ondragstart=e=>e.dataTransfer.setData('text/plain',e.target.dataset.pid);board.ondragover=e=>e.preventDefault();board.ondrop=e=>{e.preventDefault();const lane=e.target.closest('[data-lane]'),p=d.projects.find(x=>x.id===Number(e.dataTransfer.getData('text/plain')));if(!lane||!p)return;p.statusKey=lane.dataset.lane;p.status=d.statusSettings.find(x=>x.id===p.statusKey).name;save()};
const oldRefresh=DoiEnhance.refresh;DoiEnhance.refresh=()=>{oldRefresh();draw();dashboard()};
const home=$('page-home'),extra=document.createElement('section');extra.className='surface studio';home.append(extra);
function dashboard(){
 const m=B.getSelected().slice(0,7),list=d.transactions.filter(x=>x.date.startsWith(m)),days=new Date(+m.slice(0,4),+m.slice(5),0).getDate(),flow=Array.from({length:days},(_,i)=>net(list.filter(x=>+x.date.slice(-2)===i+1))),max=Math.max(1,...flow.map(Math.abs));
 extra.innerHTML=`<h2>Dòng tiền · ${m.split('-').reverse().join('/')}</h2><div class="flow5">${flow.map((x,i)=>`<i title="${i+1} · ${money(x)}" style="height:${Math.max(2,Math.abs(x)/max*85)}px;background:${x<0?'#df6464':'var(--personal-accent)'}"></i>`).join('')}</div><h3>Nhật ký gần đây</h3>${d.journal.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,3).map(x=>row(esc(x.title||x.text.slice(0,80)),dateText(x.createdAt.slice(0,10)))).join('')||'Chưa có ghi chép'}`;
 const alerts=d.budgets.filter(b=>b.month===m&&sum(list.filter(x=>x.groupId===b.groupId),'expense')>=b.limit*(d.threshold||80)/100);for(const b of alerts)insert(extra,'<p>Đã dùng '+Math.round(sum(list.filter(x=>x.groupId===b.groupId),'expense')/b.limit*100)+'% ngân sách '+esc(d.groups.find(x=>x.id===b.groupId)?.name)+'</p>')
}
insert($('page-budget'),'<label class="settings-label">Cảnh báo khi dùng (%) <input type="number" id="threshold5" min="1" max="100" value="'+(Number(d.threshold)||80)+'"></label>');$('threshold5').onchange=e=>{if(e.target.checkValidity()){d.threshold=+e.target.value;save()}};
const blocks=[...home.children],labels=blocks.map(x=>x.querySelector('h1,h2,h3')?.textContent||'Tổng hợp');d.order??=blocks.map((_,i)=>i);d.hiddenBlocks??=[];d.narrow??=[];
const controls=document.createElement('details');controls.className='custom5';home.prepend(controls);
function layout(){
 controls.innerHTML='<summary>Bố cục tổng quan</summary>'+d.order.filter(i=>!blocks[i]?.matches('.projects-overview,.overview-grid')).map(i=>row(esc(labels[i]),['↑','↓',d.narrow.includes(i)?'Rộng':'Gọn',d.hiddenBlocks.includes(i)?'Hiện':'Ẩn'].map((v,j)=>`<button class="secondary" data-layout="${i},${j}">${v}</button>`).join(''))).join('');
 for(const i of d.order){const el=blocks[i];if(!el)continue;el.hidden=d.hiddenBlocks.includes(i);el.classList.toggle('narrow5',d.narrow.includes(i));home.append(el)}
}
controls.onclick=e=>{if(!e.target.dataset.layout)return;const [i,j]=e.target.dataset.layout.split(',').map(Number),p=d.order.indexOf(i);if(j<2){const dest=Math.min(d.order.length-1,Math.max(0,p+(j?1:-1)));d.order.splice(p,1);d.order.splice(dest,0,i)}else{const arr=j===2?d.narrow:d.hiddenBlocks;arr.includes(i)?arr.splice(arr.indexOf(i),1):arr.push(i)}layout();B.persist()};
dashboard();layout();nav();recurring();
if(Object.hasOwn(sections,location.hash.slice(1)))B.activate(location.hash.slice(1),false);
let touch;document.addEventListener('touchstart',e=>{touch=e.touches[0]},{passive:true});
document.addEventListener('touchend',e=>{if(!touch||!matchMedia('(max-width:700px)').matches)return;const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;if(Math.abs(dx)<75||Math.abs(dx)<2*Math.abs(dy))return;const t=e.target.closest('.tx-row');if(t)t.querySelector(dx<0?'[data-delete-tx]':'[data-edit-tx]')?.click();else if(e.target.closest('.miniDate')){let day=new Date($('quickDate').value+'T12:00');day.setDate(day.getDate()+(dx<0?1:-1));$('quickDate').value=iso(day);$('quickDate').dispatchEvent(new Event('change'))}else if(e.target.closest('.month-overview'))$(dx<0?'homeNextMonth':'homePrevMonth').click()},{passive:true});
})();


(() => {
  const B=window.DoiBridge, data=B.data, host=document.getElementById('v-habits');
  const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const date=s=>new Date(Number(s.slice(0,4)),Number(s.slice(5,7))-1,Number(s.slice(8,10)),12);
  const now=()=>iso(new Date()), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const short=s=>s.split('-').reverse().join('/'), names=['T2','T3','T4','T5','T6','T7','CN'];
  const shift=(s,n)=>{const d=date(s);d.setDate(d.getDate()+n);return iso(d)};
  let cursor=now(), view='month', editing=null, creating=false;
  const days=h=>[...new Set((h.days||[]).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)))].sort();
  const start=h=>h.startDate||days(h)[0]||now();
  const period=h=>h.period==='month'?'month':'day';
  let migrated=false;for(const h of data.habits){if(!h.startDate){h.startDate=start(h);migrated=true}if(!h.period){h.period='day';migrated=true}}if(migrated)B.persist();
  const count=(h,month)=>days(h).filter(s=>s.startsWith(month)&&s>=start(h)&&s<=now()).length;
  function monthDays(month){return new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).getDate()}
  function goal(h,month){const end=month+'-'+monthDays(month),first=month+'-01',begin=start(h)>first?start(h):first;
    const available=begin>end?0:monthDays(month)-Number(begin.slice(8))+1;
    return period(h)==='month'?Math.min(Number(h.targetDays)||1,available):available;
  }
  function range(){if(view==='month'){const first=cursor.slice(0,7)+'-01',offset=(date(first).getDay()+6)%7;return {from:shift(first,-offset),length:Math.ceil((offset+monthDays(cursor.slice(0,7)))/7)*7}}
    return {from:shift(cursor,-((date(cursor).getDay()+6)%7)),length:7};}
  function form(h){return `<form id="habitForm52"><h2>${h?'Sửa thói quen':'Thói quen mới'}</h2><div class="habit-fields"><label>Tên thói quen<input name="name" required maxlength="120" value="${esc(h?.name||'')}" placeholder="Nhập tên thói quen"></label><label>Ngày bắt đầu<input name="start" type="date" required value="${h?start(h):now()}"></label><label>Mục tiêu<select name="period"><option value="day" ${!h||period(h)==='day'?'selected':''}>Hằng ngày</option><option value="month" ${h&&period(h)==='month'?'selected':''}>Theo tháng</option></select></label><label id="habitTarget52" ${!h||period(h)==='day'?'hidden':''}>Số ngày hoàn thành / tháng<input name="target" type="number" min="1" max="31" step="1" value="${Number(h?.targetDays)||12}"></label></div><p class="habit-hint">Mỗi ngày được đánh dấu một lần. Mục tiêu tháng được giới hạn theo số ngày còn lại từ ngày bắt đầu.</p><div class="tools5"><button class="primary" type="submit">${h?'Lưu thay đổi':'Tạo thói quen'}</button><button type="button" class="secondary" data-habit-action="cancel">Hủy</button></div></form>`}
  function render(){
    const month=cursor.slice(0,7),r=range(),h=data.habits.find(x=>x.id===editing);
    const label=view==='month'?'Tháng '+month.slice(5)+' / '+month.slice(0,4):short(r.from)+' – '+short(shift(r.from,6));
    host.innerHTML=`<div class="habit-toolbar"><div class="personal-tabs" role="group" aria-label="Chế độ lịch"><button data-habit-view="week" aria-pressed="${view==='week'}">Tuần</button><button data-habit-view="month" aria-pressed="${view==='month'}">Tháng</button></div><button class="primary" data-habit-action="add">＋ Thói quen</button></div><div class="habit-navigation"><button class="secondary" data-habit-action="prev" aria-label="Kỳ trước">‹</button><strong>${label}</strong><button class="secondary" data-habit-action="next" aria-label="Kỳ sau">›</button><button class="secondary" data-habit-action="today">Hôm nay</button><label class="habit-jump">Đến ngày<input type="date" id="habitJump52" value="${cursor}" aria-label="Chọn ngày, tháng và năm"></label></div>${creating||h?form(h):''}<p class="habit-key"><span>✓ Đã hoàn thành</span><span>○ Chưa đánh dấu</span><span>— Chưa đến ngày / trước ngày bắt đầu</span></p><div class="habit-cards">${data.habits.map(h=>{
      const recorded=days(h),begin=start(h),n=count(h,month),target=goal(h,month),p=target?Math.min(100,Math.round(n/target*100)):0;
      const eligible=Array.from({length:r.length},(_,i)=>shift(r.from,i)).filter(s=>s>=begin&&s<=now()&&(view==='week'||s.startsWith(month)));
      const completed=eligible.filter(s=>recorded.includes(s)).length;
      return `<article class="habit-card"><div class="habit-card-head"><div><h2>${esc(h.name)}</h2><p>${period(h)==='day'?'Hằng ngày':(Number(h.targetDays)||1)+' ngày / tháng'} · Bắt đầu ${short(begin)}</p></div><div class="habit-actions"><button class="secondary" data-habit-edit="${h.id}">Sửa</button><button class="secondary" data-do="del:habits:${h.id}">Xóa</button></div></div><div class="habit-progress-label"><strong>${n} / ${target} ngày trong tháng ${month.slice(5)}</strong><span>${target?(p===100?'Đạt mục tiêu':p+'%'):'Chưa bắt đầu'}</span></div><progress max="100" value="${p}" aria-label="Tiến độ tháng ${esc(h.name)}"></progress><div class="habit-calendar" role="group" aria-label="Lịch ${esc(h.name)}">${names.map(s=>'<span class="habit-weekday">'+s+'</span>').join('')}${Array.from({length:r.length},(_,i)=>{
        const s=shift(r.from,i),outside=view==='month'&&!s.startsWith(month),disabled=s<begin||s>now()||outside,done=recorded.includes(s),day=s.slice(8),aria=names[(date(s).getDay()+6)%7]+', '+short(s)+', '+(done?'đã hoàn thành':disabled?'chưa thể đánh dấu':'chưa hoàn thành');
        return `<button type="button" class="habit-date ${done?'done':''} ${s===now()?'today':''} ${outside?'outside':''}" data-habit-day="${s}" data-habit-id="${h.id}" ${disabled?'disabled':''} aria-label="${esc(aria)}" aria-pressed="${done}" title="${esc(aria)}"><span>${view==='week'?day+'/'+s.slice(5,7):Number(day)}</span><b aria-hidden="true">${done?'✓':disabled?'—':'○'}</b></button>`}).join('')}</div><p class="habit-hint">${completed} / ${eligible.length} ngày đã đến hạn trong ${view==='week'?'tuần':'tháng'} này.</p></article>`}).join('')||'<div class="empty">Tạo thói quen đầu tiên để bắt đầu theo dõi.</div>'}</div>`;
  }
  function save(){B.persist();B.render()}
  host.addEventListener('click',e=>{
    const el=e.target.closest('button');if(!el)return;
    if(el.dataset.habitView){view=el.dataset.habitView;render();return}
    if(el.dataset.habitEdit){editing=Number(el.dataset.habitEdit);creating=false;render();host.querySelector('[name=name]').focus();return}
    if(el.dataset.habitDay){const h=data.habits.find(x=>x.id===Number(el.dataset.habitId)),s=el.dataset.habitDay;if(!h||s<start(h)||s>now()||el.disabled)return;
      h.startDate=start(h);h.period=period(h);h.days=days(h).includes(s)?days(h).filter(x=>x!==s):[...days(h),s].sort();save();const node=host.querySelector(`[data-habit-id="${h.id}"][data-habit-day="${s}"]`);node?.focus({preventScroll:true});return}
    const a=el.dataset.habitAction;if(!a)return;
    if(a==='add'){creating=true;editing=null}
    if(a==='cancel'){creating=false;editing=null}
    if(a==='today')cursor=now();
    if(a==='prev'||a==='next'){let n=a==='next'?1:-1;if(view==='week')cursor=shift(cursor,7*n);else{const d=date(cursor);d.setDate(1);d.setMonth(d.getMonth()+n);cursor=iso(d)}}
    render();if(a==='add')host.querySelector('[name=name]').focus();
  });
  host.addEventListener('change',e=>{
    if(e.target.id==='habitJump52'&&e.target.value){cursor=e.target.value;render()}
    if(e.target.name==='period'){const monthly=e.target.value==='month';document.getElementById('habitTarget52').hidden=!monthly;host.querySelector('[name=target]').required=monthly}
  });
  host.addEventListener('submit',e=>{
    if(e.target.id!=='habitForm52')return;e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),name=v.name.trim(),n=Number(v.target),old=data.habits.find(x=>x.id===editing);
    if(!name){e.target.elements.name.setCustomValidity('Nhập tên thói quen.');e.target.elements.name.reportValidity();return}
    if(!v.start||!['day','month'].includes(v.period)||v.period==='month'&&(!Number.isInteger(n)||n<1||n>31))return;
    if(old&&days(old).some(s=>s<v.start)&&!confirm('Các lần hoàn thành trước ngày bắt đầu mới vẫn được giữ trong dữ liệu nhưng không tính vào mục tiêu. Lưu thay đổi?'))return;
    const values={name,startDate:v.start,period:v.period,targetDays:v.period==='month'?n:1};
    if(old)Object.assign(old,values);else data.habits.push({...values,id:Date.now()+Math.floor(Math.random()*1000),days:[]});
    editing=null;creating=false;save();B.showToast(old?'Đã sửa thói quen':'Đã tạo thói quen');
  });
  host.addEventListener('input',e=>{if(e.target.name==='name')e.target.setCustomValidity('')});
  window.DoiHabits={render};if(document.body.dataset.view==='habits')render();
})();
(() => {
  const B=window.DoiBridge,removed=new Set(['planning','goals','tables','workspace','board']);
  for(const attr of ['data-route','data-page-link','data-more-page'])document.querySelectorAll('['+attr+']').forEach(el=>{if(removed.has(el.getAttribute(attr)))el.remove()});
  document.querySelectorAll('#page-journal>.personal-tabs').forEach(el=>el.remove());
  if(removed.has(document.body.dataset.view)||removed.has(location.hash.slice(1)))B.activate('home',false);
  function heading(){const title=document.getElementById('greetingTitle'),sub=document.getElementById('greetingSub');title.textContent='Tổng quan';sub.textContent='Thu chi và ghi chép của bạn.';}
  const refresh=DoiEnhance.refresh;DoiEnhance.refresh=()=>{refresh();heading()};heading();

  const panel=document.createElement('section');panel.className='numeric-pad53';panel.hidden=true;panel.setAttribute('aria-label','Bàn phím số');
  panel.innerHTML='<div class="numeric-head53"><strong></strong><button type="button" data-number53="done" aria-label="Đóng bàn phím số">Xong</button></div><div class="numeric-keys53">'+['7','8','9','4','5','6','1','2','3','0','000','back','clear'].map(k=>'<button type="button" data-number53="'+k+'" aria-label="'+(k==='back'?'Xóa một số':k==='clear'?'Xóa tất cả':k)+'">'+(k==='back'?'⌫':k==='clear'?'Xóa tất cả':k)+'</button>').join('')+'</div>';
  let target=null,first=false;
  const isNumeric=el=>el instanceof HTMLInputElement&&!el.disabled&&el.type!=='hidden'&&el.type!=='range'&&!['quickAmount','fAmount'].includes(el.id)&&(el.type==='number'||['numeric','decimal'].includes(el.inputMode)||el.dataset.number53==='true');
  function close(){panel.hidden=true;target=null;}
  function open(el){
    if(el===target&&!panel.hidden)return;
    target=el;first=true;el.dataset.number53='true';el.inputMode='none';
    panel.querySelector('strong').textContent=el.labels?.[0]?.textContent.trim()||el.getAttribute('aria-label')||'Nhập số';
    const anchor=el.closest('.form-row')||el.closest('.field')||el.closest('label')||el;
    anchor.after(panel);panel.hidden=false;
  }
  document.addEventListener('pointerdown',e=>{if(isNumeric(e.target)){e.preventDefault();open(e.target);e.target.focus({preventScroll:true})}},true);
  document.addEventListener('focusin',e=>{if(isNumeric(e.target))open(e.target);else if(e.target.matches('input,textarea,select')&&!panel.contains(e.target))close()});
  document.addEventListener('click',e=>{if(isNumeric(e.target))open(e.target)});
  panel.addEventListener('pointerdown',e=>{if(e.target.closest('[data-number53]'))e.preventDefault()});
  panel.addEventListener('click',e=>{
    const key=e.target.closest('[data-number53]')?.dataset.number53;if(!key||!target)return;
    if(key==='done'){close();return}
    if(!target.isConnected){close();return}
    const input=target,raw=input.value.replace(/[^0-9]/g,'');let value;
    if(key==='clear')value='';else if(key==='back')value=raw.slice(0,-1);else value=(first?'':raw)+key;
    first=false;value=value.replace(/^0+(?=\d)/,'').slice(0,15);
    input.value=value;input.setCustomValidity('');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
    if(input.type==='text'&&!input.value.includes(',')&&value)input.value=Number(value).toLocaleString('en-US');
  });
  document.addEventListener('input',e=>{if(e.target===target)first=false});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.stopImmediatePropagation();e.preventDefault();close()}},true);
  document.addEventListener('submit',()=>close(),true);
})();

