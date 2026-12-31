

    // JavaScript: dữ liệu, lịch, bảng, biểu tượng và thao tác chỉnh sửa.

    (() => {

      const storeKey = window.DoiCloud.storeKey();

      const today = new Date(); today.setHours(0,0,0,0);

      const iso = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');

      const fromISO = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y,m-1,d); };

      const shiftISO = (s, n) => { const d=fromISO(s); d.setDate(d.getDate()+n); return iso(d); };

      const money = n => new Intl.NumberFormat('en-US').format(n) + ' ₫';

      const dateLong = s => new Intl.DateTimeFormat('vi-VN',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(fromISO(s));

      const dateShort = s => new Intl.DateTimeFormat('vi-VN',{day:'numeric',month:'short',year:'numeric'}).format(fromISO(s));

      const weekday = s => new Intl.DateTimeFormat('vi-VN',{weekday:'long'}).format(fromISO(s));

      const safe = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

      const initialState = () => ({events:[],transactions:[],goals:[],projects:[],tables:[]});

      let data;

      try { data=JSON.parse(localStorage.getItem(storeKey)) || initialState(); } catch { data=initialState(); }

      let selected=iso(today), viewedMonth=new Date(today.getFullYear(),today.getMonth(),1), financeMonth=new Date(today.getFullYear(),today.getMonth(),1), toastTimer;

      function setSelectedDate(s){selected=s;const d=fromISO(s);viewedMonth=new Date(d.getFullYear(),d.getMonth(),1);financeMonth=new Date(d.getFullYear(),d.getMonth(),1);}

      const persist=()=>{const next=JSON.stringify(data),prev=localStorage.getItem(storeKey);if(next===prev)return;
try{localStorage.setItem(storeKey,next)}catch{alert('Bộ nhớ đầy. Hãy xuất bản sao trước khi đóng ứng dụng.');return}
window.DoiCloud.changed();window.dispatchEvent(new CustomEvent('doi-save',{detail:prev}));};

      let normalized=false;

      if(!Array.isArray(data.events)){data.events=[];normalized=true;}

      if(!Array.isArray(data.transactions)){data.transactions=[];normalized=true;}

      if(!Array.isArray(data.goals)){data.goals=[];normalized=true;}

      if(!Array.isArray(data.projects)){data.projects=[];normalized=true;}

      if(!Array.isArray(data.tables)){data.tables=[];normalized=true;}

      if(!Array.isArray(data.journal)){data.journal=[];normalized=true;}

      if(typeof data.journalDraft!=='string'){data.journalDraft='';normalized=true;}

      if(typeof data.journalDraftTitle!=='string'){data.journalDraftTitle='';normalized=true;}

      if(!data.quoteOverrides||typeof data.quoteOverrides!=='object'){data.quoteOverrides={};normalized=true;}

      if(normalized)persist();

      data.imports=Array.isArray(data.imports)?data.imports:[];

      if(!data.imports.includes('phone-calendar-2026-aug-dec-v1'))data.imports.push('phone-calendar-2026-aug-dec-v1');

      // Remove original examples once, while retaining user-created records.

      if(!data.imports.includes('remove-examples-v1')){

        const examples={events:['Đi bộ quanh hồ','Hoàn thành báo cáo tuần','Ăn trưa cùng Mai','Đọc sách trước khi ngủ'],goals:['Đọc 12 cuốn sách','Tập thể dục đều đặn','Tiết kiệm cho chuyến đi'],transactions:['Lương tháng','Cà phê sáng','Gửi xe']};

        for(const [key,names] of Object.entries(examples)) data[key]=data[key].filter(x=>!(x.id>=1&&x.id<=names.length&&names[x.id-1]===x.title));

        data.imports.push('remove-examples-v1');persist();

      }

      const defaultStatuses=[{id:'todo',name:'Chưa làm',color:'#8291a7'},{id:'doing',name:'Đang làm',color:'#3678e8'},{id:'done',name:'Đã làm',color:'#219b70'}];

      if(!Array.isArray(data.statusSettings))data.statusSettings=defaultStatuses.map(x=>({...x}));

      const statusById=id=>data.statusSettings.find(x=>x.id===id)||data.statusSettings[0];

      data.projects.forEach(p=>{if(!p.statusKey)p.statusKey=/hoàn thành|đã làm/i.test(p.status||'')?'done':/đang/i.test(p.status||'')?'doing':'todo';p.status=statusById(p.statusKey).name;});

      if(!Array.isArray(data.groups)){

        data.groups=[];

        for(const name of new Set(data.transactions.map(x=>x.category).filter(Boolean)))data.groups.push({id:Date.now()+data.groups.length,name,icon:'🏷️',type:'both'});

      }

      if(!data.imports?.includes('suggested-groups-v1')){

        const suggestions=[['Đi lại','🚗'],['Giải trí','🎮'],['Ăn uống','🍜'],['Điện nước','💡']];

        suggestions.forEach(([name,icon])=>{if(!data.groups.some(g=>g.name.toLowerCase()===name.toLowerCase()))data.groups.push({id:Date.now()+Math.floor(Math.random()*100000),name,icon,type:'expense'});});

        data.imports??=[];data.imports.push('suggested-groups-v1');

      }

      data.transactions.forEach(x=>{if(!x.groupId&&x.category){const g=data.groups.find(g=>g.name===x.category);if(g)x.groupId=g.id;}});

      persist();

      const eventsFor=s=>data.events.filter(x=>x.date===s).sort((a,b)=>a.time.localeCompare(b.time));

      const txFor=s=>data.transactions.filter(x=>x.date===s).sort((a,b)=>b.id-a.id);

      let daily=new Map();function indexDays(){daily.clear();for(const x of data.transactions){const val=daily.get(x.date)||{income:0,expense:0};val[x.type]+=Number(x.amount);daily.set(x.date,val)}}indexDays();
const totals=s=>daily.get(s)||{income:0,expense:0};

      const monthTotals=s=>data.transactions.filter(x=>x.date.startsWith(s.slice(0,7))).reduce((a,x)=>{a[x.type]+=Number(x.amount);return a;},{income:0,expense:0});

      const eventMarkup=x=>{const project=data.projects.find(p=>p.id===x.projectId);return `<div class="agenda-row ${x.done?'done':''}"><div class="agenda-time">${safe(x.time)}</div><div class="agenda-dot"></div><div class="agenda-body"><div class="agenda-title">${safe(x.title)}</div><div class="agenda-detail">${safe([project?.title,x.detail].filter(Boolean).join(' · '))}</div></div><div class="agenda-actions"><button class="check" data-toggle-event="${x.id}" aria-label="${x.done?'Đánh dấu chưa xong':'Đánh dấu hoàn thành'}">✓</button><button class="remove-btn" data-edit-event="${x.id}" aria-label="Sửa việc">✎</button><button class="remove-btn" data-delete-event="${x.id}" aria-label="Xóa việc">×</button></div></div>`;};

      const txIcon=x=>data.groups.find(g=>g.id===x.groupId)?.icon||(x.type==='income'?'↗':({'Ăn uống':'☕','Di chuyển':'⌁','Mua sắm':'◈','Nhà cửa':'⌂','Sức khỏe':'✳','Khác':'•'}[x.category]||'•'));

      const txMarkup=x=>`<div class="tx-row"><div class="tx-icon">${safe(txIcon(x))}</div><div class="tx-name"><strong>${safe(x.title)}</strong><small>${safe([data.groups.find(g=>g.id===x.groupId)?.name||x.category,x.note,dateShort(x.date)].filter(Boolean).join(' · '))}</small></div><div class="tx-amount ${x.type==='income'?'in':'out'}">${x.type==='income'?'+':'−'}${money(Number(x.amount))}</div><div class="tx-actions"><button class="tx-edit" data-edit-tx="${x.id}" aria-label="Sửa khoản">✎</button><button class="tx-remove" data-delete-tx="${x.id}" aria-label="Xóa khoản thu chi">×</button></div></div>`;

      function renderTop(){

        document.getElementById('topDate').textContent=dateShort(selected);

        document.getElementById('greetingTitle').textContent=selected===iso(today)?(data.profile?.name?'Chào '+data.profile.name+'.':'Chào bạn, hôm nay nhé.'):'Kế hoạch ngày '+dateShort(selected);

        document.getElementById('greetingSub').textContent=selected===iso(today)?'Mình cùng xem hôm nay có gì nhé.':'Đây là nhịp bạn đã lên cho ngày này.';

      }

      function renderHome(){

        renderTop(); const ev=eventsFor(selected), done=ev.filter(x=>x.done).length, tot=totals(selected), tx=txFor(selected);

        const mt=monthTotals(selected), monthSum=mt.income+mt.expense, incomeShare=monthSum?mt.income/monthSum*100:0;

        renderHomeCashGrid();

        document.getElementById('homeMonthLabel').textContent=new Intl.DateTimeFormat('vi-VN',{month:'long',year:'numeric'}).format(fromISO(selected));

        document.getElementById('homeMonthIncome').textContent=money(mt.income);document.getElementById('homeMonthExpense').textContent=money(mt.expense);document.getElementById('homeMonthNet').textContent=money(mt.income-mt.expense);

        document.getElementById('homeIncomeBar').style.width=incomeShare+'%';document.getElementById('homeExpenseBar').style.width=(monthSum?100-incomeShare:0)+'%';

        document.getElementById('progressCount').textContent=`${done} / ${ev.length} xong`;

        document.getElementById('progressFill').style.width=(ev.length?done/ev.length*100:0)+'%';

        document.getElementById('agendaNote').textContent=ev.length?`${ev.length} việc đã lên lịch trong ngày`:'Chưa có việc nào được lên lịch';

        document.getElementById('homeAgenda').innerHTML=ev.length?ev.map(x=>eventMarkup(x)).join(''):'<div class="empty">Chưa có việc nào. Nhập kế hoạch của bạn bên dưới.</div>';

        document.getElementById('dayBalance').textContent=money(tot.income-tot.expense); document.getElementById('dayIncome').textContent=money(tot.income); document.getElementById('dayExpense').textContent=money(tot.expense);

        document.getElementById('miniIncome').textContent=money(tot.income); document.getElementById('miniExpense').textContent=money(tot.expense);

        document.getElementById('homeTransactions').innerHTML=tx.length?tx.slice(0,3).map(txMarkup).join(''):'<div class="empty">Chưa có khoản nào trong ngày.</div>';

        document.getElementById('miniGoals').innerHTML=data.goals.filter(g=>Number(g.current)<Number(g.target)).map(g=>{let p=Math.min(100,Math.round(g.current/g.target*100));return `<div class="goal-mini"><div class="goal-top"><strong>${safe(g.title)}</strong><span>${p}%</span></div><div class="goal-mini-bar"><i style="width:${p}%"></i></div></div>`}).join('')||'<div class="empty">Chưa có mục tiêu đang tiến triển.</div>';

        const realized=data.transactions.filter(x=>x.date<=iso(today)),allIncome=realized.filter(x=>x.type==='income').reduce((a,x)=>a+Number(x.amount),0),allExpense=realized.filter(x=>x.type==='expense').reduce((a,x)=>a+Number(x.amount),0);

        document.getElementById('overallBalance').textContent=money(allIncome-allExpense);document.getElementById('overallSpent').textContent=money(allExpense);document.getElementById('overallIncome').textContent=money(allIncome);

        document.getElementById('overviewProjects').innerHTML=data.projects.length?data.projects.map(p=>`<div class="project-mini"><div class="project-mini-icon">${safe(p.icon||'✳')}</div><div class="project-mini-body"><strong>${safe(p.title)}</strong><small>${safe(p.status||'Đang tiến hành')} · ${Number(p.progress)||0}%</small><div class="goal-progress"><i style="width:${Math.min(100,Number(p.progress)||0)}%"></i></div></div><button class="subtle-link" data-edit-project="${p.id}">Sửa</button></div>`).join(''):'<div class="empty">Chưa có dự án. <button class="subtle-link" data-add="project">Tạo dự án đầu tiên</button></div>';

      }

      function renderHomeCashGrid(){

        const d=fromISO(selected),y=d.getFullYear(),m=d.getMonth(),first=new Date(y,m,1),offset=(first.getDay()+6)%7,start=new Date(y,m,1-offset);

        let html=['T2','T3','T4','T5','T6','T7','CN'].map(x=>`<div class="weekday">${x}</div>`).join('');

        for(let i=0;i<Math.ceil((offset+new Date(y,m+1,0).getDate())/7)*7;i++){

          const day=new Date(start);day.setDate(start.getDate()+i);const key=iso(day),t=totals(key);

          html+=`<button class="day-cell ${day.getMonth()!==m?'outside':''} ${key===selected?'selected':''}" data-select-money-date="${key}" title="${safe(dateLong(key))}"><span class="day-number">${day.getDate()}</span><span class="day-sums"><span class="income">${t.income?new Intl.NumberFormat('en-US').format(t.income):''}</span><span class="expense">${t.expense?new Intl.NumberFormat('en-US').format(t.expense):''}</span></span></button>`;

        }

        document.getElementById('homeCashGrid').innerHTML=html;

      }

      function renderCalendar(){

        const y=viewedMonth.getFullYear(),m=viewedMonth.getMonth();

        document.getElementById('calendarMonth').textContent=new Intl.DateTimeFormat('vi-VN',{month:'long',year:'numeric'}).format(viewedMonth);

        const first=new Date(y,m,1), offset=(first.getDay()+6)%7, start=new Date(y,m,1-offset), names=['T2','T3','T4','T5','T6','T7','CN'];

        let html=names.map(x=>`<div class="weekday">${x}</div>`).join('');

        for(let i=0;i<42;i++){

          const d=new Date(start);d.setDate(start.getDate()+i);const s=iso(d), hasEvents=eventsFor(s).length;

          html+=`<button class="day-cell ${d.getMonth()!==m?'outside':''} ${s===selected?'selected':''} ${s===iso(today)?'today':''}" data-select-date="${s}" title="${dateLong(s)}"><span class="day-number">${d.getDate()}</span><span class="day-dots">${hasEvents?'<i></i>':''}${hasEvents>1?'<i></i>':''}</span></button>`;

        }

        document.getElementById('calendarGrid').innerHTML=html;

        document.getElementById('detailDate').textContent=dateLong(selected);

        const ev=eventsFor(selected); document.getElementById('calendarAgenda').innerHTML=ev.length?ev.map(x=>eventMarkup(x,true)).join(''):'<div class="empty">Ngày này chưa có lịch. Bạn có thể để trống hoặc thêm việc mới.</div>';

      }

      function renderFinanceCalendar(){

        const y=financeMonth.getFullYear(),m=financeMonth.getMonth(), monthSelect=document.getElementById('financeMonthSelect'), yearSelect=document.getElementById('financeYearSelect');

        if(!monthSelect.options.length)monthSelect.innerHTML=Array.from({length:12},(_,i)=>`<option value="${i}">${new Intl.DateTimeFormat('vi-VN',{month:'long'}).format(new Date(2026,i,1))}</option>`).join('');

        if(!yearSelect.options.length){const years=new Set(Array.from({length:21},(_,i)=>today.getFullYear()-10+i));data.transactions.forEach(x=>years.add(Number(x.date.slice(0,4))));yearSelect.innerHTML=[...years].sort((a,b)=>a-b).map(x=>`<option value="${x}">${x}</option>`).join('');}

        if(![...yearSelect.options].some(o=>Number(o.value)===y))yearSelect.add(new Option(String(y),String(y)));

        monthSelect.value=String(m);yearSelect.value=String(y);document.getElementById('financeDatePick').value=selected;

        const first=new Date(y,m,1),offset=(first.getDay()+6)%7,start=new Date(y,m,1-offset),names=['T2','T3','T4','T5','T6','T7','CN'];let html=names.map(x=>`<div class="weekday">${x}</div>`).join('');

        for(let i=0;i<Math.ceil((offset+new Date(y,m+1,0).getDate())/7)*7;i++){

          const d=new Date(start);d.setDate(start.getDate()+i);const s=iso(d),t=totals(s);

          html+=`<button class="day-cell ${d.getMonth()!==m?'outside':''} ${s===selected?'selected':''} ${s===iso(today)?'today':''}" data-select-money-date="${s}" title="${dateLong(s)} · Thu ${money(t.income)} · Chi ${money(t.expense)}"><span class="day-number">${d.getDate()}</span><span class="day-sums"><span class="income">${t.income?new Intl.NumberFormat('en-US').format(t.income):''}</span><span class="expense">${t.expense?new Intl.NumberFormat('en-US').format(t.expense):''}</span></span></button>`;

        }

        document.getElementById('financeCalendarGrid').innerHTML=html;

        const mt=monthTotals(`${y}-${String(m+1).padStart(2,'0')}-01`);

        document.getElementById('financeCalendarIncome').textContent=money(mt.income);document.getElementById('financeCalendarExpense').textContent=money(mt.expense);document.getElementById('financeCalendarNet').textContent=money(mt.income-mt.expense);

      }

      function renderGoals(){

        document.getElementById('goalsList').innerHTML=data.goals.length?data.goals.map(g=>{let p=Math.min(100,Math.round(g.current/g.target*100));const progressText=g.unit==='₫'?`${money(g.current)} / ${money(g.target)}`:`${g.current} / ${g.target} ${g.unit}`,due=g.due?` · Hạn ${dateShort(g.due)}`:'';return `<div class="goal-row"><div class="goal-emoji">${safe(g.icon||'🎯')}</div><div class="goal-info"><strong>${safe(g.title)}</strong><small>${safe(progressText)}${due}</small><div class="goal-progress"><i style="width:${p}%"></i></div></div><div class="goal-percent"><span>${p}%</span><div class="goal-actions"><button class="goal-update" data-update-goal="${g.id}">Tiến độ</button><button class="goal-update" data-edit-goal="${g.id}">Sửa</button><button class="goal-update danger-text" data-delete-goal="${g.id}">Xóa</button></div></div></div>`}).join(''):'<div class="empty">Chưa có mục tiêu nào.</div>';

      }

      function renderProjects(){

        document.getElementById('statusBoard').innerHTML=data.statusSettings.map(st=>`<div class="status-lane" data-status-lane="${st.id}" style="--status-color:${st.color}"><h3>${safe(st.name)}</h3>${data.projects.filter(p=>p.statusKey===st.id).map(p=>`<div class="status-item" draggable="true" data-drag-project="${p.id}">${safe(p.icon||'✳')} ${safe(p.title)}</div>`).join('')||'<small class="section-note">Chưa có dự án</small>'}</div>`).join('');

        document.getElementById('projectRows').innerHTML=data.projects.length?data.projects.map(p=>{

          const st=statusById(p.statusKey),progress=Math.min(100,Number(p.progress)||0);

          return `<tr><td><div class="project-cell"><span>${safe(p.icon||'✳')}</span><div><strong>${safe(p.title)}</strong><small>${safe(p.detail||'')}</small></div></div></td><td><select class="status-select" style="--status-color:${st.color}" data-project-status="${p.id}" aria-label="Trạng thái dự án">${data.statusSettings.map(x=>`<option value="${x.id}" ${x.id===st.id?'selected':''}>${safe(x.name)}</option>`).join('')}</select></td><td><div class="project-progress"><i style="width:${progress}%"></i></div><small>${progress}%</small></td><td><button class="date-link" data-project-date="${p.id}">${p.due?safe(dateShort(p.due)):'Chọn ngày'}</button></td><td><div class="row-actions"><button class="table-action" data-edit-project="${p.id}" aria-label="Sửa dự án">✎</button><button class="table-action danger" data-delete-project="${p.id}" aria-label="Xóa dự án">×</button></div></td></tr>`;

        }).join(''):'<tr><td colspan="5"><div class="empty">Chưa có dự án.</div></td></tr>';

      }

      function renderTables(){

        const root=document.getElementById('customTables');

        if(!data.tables.length){

          root.innerHTML='<section class="surface table-empty"><div class="empty-mark">▤</div><h2>Không gian của bạn, theo cách của bạn</h2><p>Tạo bảng để lưu ý tưởng, danh sách đọc, thói quen hoặc bất kỳ thông tin nào cần theo dõi.</p><button class="primary" data-add="table">Tạo bảng đầu tiên</button></section>';

          return;

        }

        root.innerHTML=data.tables.map(t=>`<section class="surface custom-table-card">

          <div class="card-heading"><div><h2 class="section-title">${safe(t.icon||'▤')} ${safe(t.name)}</h2><p class="section-note">${t.rows.length} dòng · ${t.columns.length} cột · Bấm vào ô để sửa</p></div>

            <div class="table-toolbar"><button class="subtle-link" data-add-table-row="${t.id}">＋ Thêm dòng</button><button class="table-action" data-edit-table="${t.id}" aria-label="Sửa bảng">✎</button><button class="table-action danger" data-delete-table="${t.id}" aria-label="Xóa bảng">×</button></div></div>

          <div class="table-wrap"><table class="data-table"><thead><tr>${t.columns.map(c=>`<th>${safe(c.name)}</th>`).join('')}<th></th></tr></thead><tbody>

            ${t.rows.length?t.rows.map(r=>`<tr>${t.columns.map(c=>`<td class="editable-cell" contenteditable="true" role="textbox" aria-label="Sửa ${safe(c.name)}" data-cell-table="${t.id}" data-cell-row="${r.id}" data-cell-col="${c.id}">${safe(r.values?.[c.id]||'')}</td>`).join('')}

              <td><div class="row-actions"><button class="table-action" data-edit-table-row="${t.id}" data-row-id="${r.id}" aria-label="Sửa dòng">✎</button><button class="table-action danger" data-delete-table-row="${t.id}" data-row-id="${r.id}" aria-label="Xóa dòng">×</button></div></td></tr>`).join('')

              :`<tr><td colspan="${t.columns.length+1}"><div class="empty">Bảng chưa có dòng nào. Thêm dòng để bắt đầu.</div></td></tr>`}

          </tbody></table></div></section>`).join('');

      }

      const quotes=['Bước nhỏ hôm nay tạo ra khoảng cách lớn ngày mai.','Bạn không cần hoàn hảo, chỉ cần tiếp tục.','Tập trung vào điều bạn có thể làm ngay lúc này.','Tiến bộ chậm vẫn là tiến bộ.','Hãy dành sự chú ý cho điều thật sự quan trọng.','Một ngày mới là một cơ hội để bắt đầu lại.','Kỷ luật giúp ước mơ có lịch hẹn.','Đừng chờ có động lực, hãy bắt đầu rồi động lực sẽ đến.','Sự rõ ràng làm nhẹ đi những quyết định khó.','Bạn đang xây dựng cuộc sống bằng những lựa chọn nhỏ.','Nghỉ ngơi cũng là một phần của hành trình.','Hôm nay, chỉ cần tiến thêm một bước.','Điều bạn chăm sóc sẽ lớn lên.','Hãy làm việc quan trọng trước khi việc khẩn cấp xuất hiện.'];

      const quotePanel=document.querySelector('.sidebar-bottom'),quoteMarker=document.createComment('quote position'),quoteMobile=matchMedia('(max-width:700px)');

      quotePanel.before(quoteMarker);

      function placeQuote(){if(quoteMobile.matches)document.querySelector('main').appendChild(quotePanel);else quoteMarker.after(quotePanel);}

      placeQuote();quoteMobile.addEventListener('change',placeQuote);

      function renderQuote(){const now=new Date(),day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000),quote=data.quoteOverrides[iso(now)]||quotes[((day%quotes.length)+quotes.length)%quotes.length];document.getElementById('dailyQuoteDate').textContent=new Intl.DateTimeFormat('vi-VN',{weekday:'long',day:'numeric',month:'long'}).format(now);document.getElementById('dailyQuoteText').textContent=quote;}

      const iconGroups={

        'Công việc':['💼','📊','🧾','📈','🗂️','📝','📅','📌','📦','📧','📞','💻','🖥️','👩‍💻','🧑‍💻','📁'],

        'Tiền bạc':['💰','💵','💸','💳','🪙','🏦','💎','💲','🛒','🏷️','📉','🤑','🤝','🧮','🏧','🔐','👛','👝'],

        'Mục tiêu & học tập':['🎯','🏆','🥇','📚','📖','✏️','🖊️','🧠','🎓','🔬','🧪','🧩','💡','🗒️','✅','🌟'],

        'Sức khỏe':['🌿','💪','🏃‍♀️','🏋️‍♀️','🧘‍♀️','🚴‍♀️','🏊‍♀️','🥗','🍎','💧','🛌','❤️‍🩹','🩺','🦷','🥑','🧘'],

        'Du lịch':['✈️','🚗','🚆','🚌','🚲','🚢','🏕️','🏖️','⛰️','🗺️','🧭','🌍','🌅','🏨','🎒','📷','🚁','🛵'],

        'Ăn uống':['☕','🍵','🍕','🍜','🍣','🍩','🍰','🍓','🍽️','🥐','🍱','🥤','🍦','🍷','🍳','🥪'],

        'Nhà cửa':['🏠','🏡','🛋️','🛏️','🪴','🧹','🧺','🪟','🪞','🛁','🚿','🧰','🔑','🧸','🛠️','🪑'],

        'Sáng tạo':['🎨','🎸','🎮','🎬','🎤','🎧','🎹','🎭','🎟️','🎲','🧵','📸','🌈','🎉','🎂','🎁','🎻','🎷'],

        'Thiên nhiên':['🌱','🌳','🌼','🌸','🌻','🌵','🍀','🍂','🌊','🌧️','☀️','🌙','⚡','🔥','❄️','🐾','🍁','🌺','🦋'],

        'Con người':['👨‍👩‍👧‍👦','👪','👫','🧑‍🤝‍🧑','💬','💌','🎈','🤍','💛','💚','💙','🧡','🫶','🙂','😀','😍']

      };

      let iconTarget='';

      function renderIconGrid(){

        const query=document.getElementById('iconSearch').value.trim().toLowerCase(),active=document.querySelector('.icon-category.active')?.dataset.iconGroup||'Tất cả';

        const groups=Object.entries(iconGroups).filter(([name])=>active==='Tất cả'||name===active).map(([name,icons])=>({name,icons:icons.filter(icon=>!query||name.toLowerCase().includes(query)||icon.includes(query))})).filter(x=>x.icons.length);

        document.getElementById('iconGrid').innerHTML=groups.map(g=>`<div class="icon-group-label">${safe(g.name)}</div><div class="icon-group-grid">${g.icons.map(icon=>`<button type="button" class="icon-choice" data-icon-choice="${icon}" aria-label="Chọn ${icon}">${icon}</button>`).join('')}</div>`).join('')||'<div class="empty">Không tìm thấy biểu tượng phù hợp.</div>';

      }

      function openIconPicker(target=''){iconTarget=target;document.getElementById('iconTitle').textContent=target?'Chọn biểu tượng':'Kho biểu tượng';document.getElementById('iconSearch').value='';document.getElementById('iconCategories').innerHTML=['Tất cả',...Object.keys(iconGroups)].map((x,i)=>`<button type="button" class="icon-category ${i===0?'active':''}" data-icon-group="${safe(x)}">${safe(x)}</button>`).join('');renderIconGrid();document.getElementById('iconBackdrop').classList.add('open');document.getElementById('iconSearch').focus();}

      function renderGroupStats(){

        const rows=data.transactions.filter(x=>x.date.startsWith(selected.slice(0,7)));

        const groups=[...data.groups,{id:null,name:'Chưa phân nhóm',icon:'🏷️'}];

        document.getElementById('groupStats').innerHTML=groups.map(g=>{

          const items=rows.filter(x=>(x.groupId||null)===g.id);

          const income=items.filter(x=>x.type==='income').reduce((a,x)=>a+Number(x.amount),0),expense=items.filter(x=>x.type==='expense').reduce((a,x)=>a+Number(x.amount),0);

          return items.length?`<div class="group-stat"><strong>${safe(g.icon)} ${safe(g.name)}</strong><span class="income">+${money(income)}</span><span class="expense">−${money(expense)}</span></div>`:'';

        }).join('')||'<div class="empty">Chưa có giao dịch trong tháng.</div>';

      }

      function renderFinance(){

        renderGroupStats();

        const tot=totals(selected); document.getElementById('financeBalance').textContent=money(tot.income-tot.expense);document.getElementById('financeIncome').textContent=money(tot.income);document.getElementById('financeExpense').textContent=money(tot.expense);

        const mt=monthTotals(selected),mi=mt.income,me=mt.expense;

        document.getElementById('monthIncome').textContent=money(mi);document.getElementById('monthExpense').textContent=money(me);document.getElementById('monthBalance').textContent=money(mi-me);

        const trendMonths=[...new Set(data.transactions.map(x=>x.date.slice(0,7)))].sort().slice(-5),trendTotals=trendMonths.map(month=>{const rows=data.transactions.filter(x=>x.date.startsWith(month));return {month,income:rows.filter(x=>x.type==='income').reduce((a,x)=>a+Number(x.amount),0),expense:rows.filter(x=>x.type==='expense').reduce((a,x)=>a+Number(x.amount),0)};}),max=Math.max(1,...trendTotals.flatMap(x=>[x.income,x.expense]));

        document.getElementById('monthlyTrend').innerHTML=trendTotals.map(x=>{const label=`${Number(x.month.slice(5))}/${x.month.slice(2,4)}`;return `<div class="trend-column" aria-label="Tháng ${label}, thu ${money(x.income)}, chi ${money(x.expense)}"><div class="trend-pair"><i class="trend-in" title="Thu ${money(x.income)}" style="height:${Math.max(3,Math.round(x.income/max*88))}px"></i><i class="trend-out" title="Chi ${money(x.expense)}" style="height:${Math.max(3,Math.round(x.expense/max*88))}px"></i></div><small>${label}</small></div>`}).join('')||'<div class="empty">Chưa có giao dịch để vẽ biểu đồ.</div>';

        const filter=document.getElementById('historyFilter').value,sorted=data.transactions.filter(x=>filter==='all'||(filter==='day'?x.date===selected:x.date.startsWith(selected.slice(0,7)))).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);let chunks={};sorted.forEach(x=>(chunks[x.date]??=[]).push(x));

        document.getElementById('financeTransactions').innerHTML=sorted.length?Object.entries(chunks).map(([d,arr])=>`<div class="finance-day"><div class="finance-day-head"><strong>${safe(dateLong(d))}</strong><span>${arr.length} khoản</span></div>${arr.map(txMarkup).join('')}</div>`).join(''):'<div class="empty">Chưa có giao dịch trong khoảng đang chọn. Bạn có thể thêm khoản mới.</div>';

      }

      let journalOnlyPinned=false;

      const journalDateTime=s=>new Date(s).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});

      const localDateTime=s=>{const d=new Date(s);return `${iso(d)}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;};

      const searchText=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');

      const journalTitle=x=>x.title?.trim()||x.text.trim().split('\n')[0].slice(0,80)||'Ghi chép';

      function renderJournal(){

        const query=searchText(document.getElementById('journalSearch').value.trim()),groups=new Map();

        const entries=data.journal.filter(x=>(!journalOnlyPinned||x.pinned)&&(!query||searchText(journalTitle(x)+' '+x.text+' '+(x.tags||'')+' '+(x.mood||'')).includes(query))).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));

        entries.forEach(x=>{const day=iso(new Date(x.createdAt));if(!groups.has(day))groups.set(day,[]);groups.get(day).push(x);});

        document.getElementById('journalEntries').innerHTML=[...groups].map(([day,items])=>`<section><h2 class="journal-day-label">${safe(dateLong(day))}</h2>${items.map(x=>`<article class="journal-entry"><div class="journal-entry-head"><span>${safe(journalDateTime(x.createdAt))}${x.updatedAt?' · Đã chỉnh sửa':''}</span><div class="journal-entry-actions"><button class="secondary journal-pin" data-journal-pin="${x.id}" aria-pressed="${Boolean(x.pinned)}">${x.pinned?'Bỏ ghim':'Ghim'}</button><button class="secondary" data-journal-edit="${x.id}">Sửa</button><button class="secondary danger-text" data-journal-delete="${x.id}">Xóa</button></div></div><h3 class="journal-entry-title">${safe(journalTitle(x))}</h3><p class="journal-entry-text">${safe([x.mood,x.tags].filter(Boolean).join(' · '))}</p>${x.photo?.startsWith('data:image/jpeg;base64,')?'<img style="max-width:100%" alt="Ảnh nhật ký" src="'+safe(x.photo)+'">':''}<p class="journal-entry-text">${safe(x.text)}</p></article>`).join('')}</section>`).join('')||`<div class="empty">${query?'Không tìm thấy ghi chép phù hợp.':journalOnlyPinned?'Chưa có ghi chép được ghim.':'Chưa có ghi chép nào. Viết suy nghĩ đầu tiên ở phía trên.'}</div>`;

      }

      document.querySelectorAll('[data-journal-capture]').forEach(f=>{

        const input=f.elements.text;
if(f.closest('#page-journal')){
const details=document.createElement('details');details.innerHTML='<summary>Cảm xúc, thẻ và ảnh</summary><select name="mood" aria-label="Cảm xúc"><option value="">Cảm xúc</option><option>Vui</option><option>Bình yên</option><option>Buồn</option><option>Lo lắng</option></select><input name="tags" placeholder="#thẻ" aria-label="Thẻ"><input type="file" accept="image/jpeg,image/png,image/webp" name="photo" aria-label="Ảnh">';
input.after(details);f.elements.photo.onchange=async e=>{const file=e.target.files[0];delete f.photoURL;if(!file)return;try{const im=await createImageBitmap(file),cv=document.createElement('canvas'),r=Math.min(1,900/Math.max(im.width,im.height));cv.width=im.width*r;cv.height=im.height*r;cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);f.photoURL=cv.toDataURL('image/jpeg',.72);im.close();showToast('Đã thêm ảnh')}catch{showToast('Không đọc được ảnh. Thử JPEG hoặc PNG.')}};
}input.value=data.journalDraft;f.elements.title.value=data.journalDraftTitle;

        f.addEventListener('input',()=>{data.journalDraft=input.value;data.journalDraftTitle=f.elements.title.value;document.querySelectorAll('[data-journal-capture]').forEach(other=>{if(other!==f){other.elements.text.value=input.value;other.elements.title.value=f.elements.title.value;}});persist();});

        input.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();f.requestSubmit();}});

        f.addEventListener('submit',e=>{

          e.preventDefault();const text=input.value.trim();if(!text)return;

          data.journal.push({id:Date.now()+Math.floor(Math.random()*1000),title:f.elements.title.value.trim()||text.split('\n')[0].slice(0,80),text,mood:f.elements.mood?.value,tags:f.elements.tags?.value,photo:f.photoURL,createdAt:new Date().toISOString(),pinned:false});delete f.photoURL;if(f.elements.photo){f.elements.photo.value='';f.elements.tags.value='';f.elements.mood.value=''}

          data.journalDraft='';data.journalDraftTitle='';document.querySelectorAll('[data-journal-capture]').forEach(t=>{t.elements.text.value='';t.elements.title.value='';});

          persist();renderJournal();showToast('Đã lưu nhật ký');

        });

      });

      document.getElementById('journalSearch').addEventListener('input',renderJournal);

      document.getElementById('journalPinned').onclick=e=>{journalOnlyPinned=!journalOnlyPinned;e.currentTarget.setAttribute('aria-pressed',String(journalOnlyPinned));renderJournal();};

      document.addEventListener('click',e=>{

        const pin=e.target.closest('[data-journal-pin]'),edit=e.target.closest('[data-journal-edit]'),del=e.target.closest('[data-journal-delete]');

        if(pin){const x=data.journal.find(x=>x.id===Number(pin.dataset.journalPin));if(x){x.pinned=!x.pinned;persist();renderJournal();}return;}

        if(edit){openModal('edit-journal',Number(edit.dataset.journalEdit));return;}

        if(del&&window.confirm('Xóa ghi chép này?')){data.journal=data.journal.filter(x=>x.id!==Number(del.dataset.journalDelete));persist();renderJournal();showToast('Đã xóa ghi chép');}

      });

      function render(){indexDays();renderHome();renderCalendar();renderFinanceCalendar();renderGoals();renderFinance();renderProjects();renderTables();renderQuote();renderJournal();window.DoiEnhance?.refresh();}

      function showToast(text){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100);}

      function activate(page,record=true){if(['planning','goals','tables','workspace','board'].includes(page))page='home';if(!document.getElementById('page-'+page))return;document.querySelectorAll('.nav button[data-page]').forEach(b=>{const navPage=['planning','goals'].includes(page)?'journal':['tables','budget','savings','settings'].includes(page)?'menu':page;b.classList.toggle('active',b.dataset.page===navPage);if(b.dataset.page===navPage)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});document.getElementById('moreButton').classList.toggle('active',['journal','tables'].includes(page));if(record&&location.hash!=='#'+page)history.pushState(null,'','#'+page);document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));window.DoiEnhance?.pageChanged(page);if(page==='planning'){viewedMonth=new Date(fromISO(selected).getFullYear(),fromISO(selected).getMonth(),1);renderCalendar();}if(page==='finance'){financeMonth=new Date(fromISO(selected).getFullYear(),fromISO(selected).getMonth(),1);renderFinanceCalendar();} }

      // Date picker shared by the header and project dates.

      const pop=document.getElementById('datePopover'),popMonth=document.getElementById('popMonth'),popYear=document.getElementById('popYear');

      let popView, popValue, popCallback, popAnchor;

      function closeDatePop(){pop.hidden=true;if(popAnchor)popAnchor.setAttribute('aria-expanded','false');popAnchor=null;}

      function drawDatePop(){

        const y=popView.getFullYear(),m=popView.getMonth(),first=new Date(y,m,1),start=new Date(y,m,1-(first.getDay()+6)%7);

        popMonth.innerHTML=Array.from({length:12},(_,i)=>`<option value="${i}">Tháng ${i+1}</option>`).join('');

        popYear.innerHTML=Array.from({length:201},(_,i)=>y-100+i).filter(n=>n>=100&&n<=9999).map(n=>`<option value="${n}">${n}</option>`).join('');

        popMonth.value=String(m);popYear.value=String(y);

        let html=['T2','T3','T4','T5','T6','T7','CN'].map(n=>`<div class="weekday">${n}</div>`).join('');

        for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);const key=iso(d);html+=`<button type="button" data-pop-date="${key}" class="${key===popValue?'selected':''} ${d.getMonth()!==m?'outside':''}">${d.getDate()}</button>`;}

        document.getElementById('popGrid').innerHTML=html;

      }

      function openDatePop(anchor,value,callback,clear=false){

        closeDatePop();popAnchor=anchor;popValue=value||selected;popView=fromISO(popValue);popCallback=callback;

        drawDatePop();document.getElementById('popClear').hidden=!clear;pop.hidden=false;anchor.setAttribute('aria-expanded','true');

        const r=anchor.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;

        pop.style.left=Math.max(10,Math.min(r.left,window.innerWidth-w-10))+'px';

        pop.style.top=Math.max(10,Math.min(r.bottom+6+h<=window.innerHeight?r.bottom+6:r.top-h-6,window.innerHeight-h-10))+'px';

      }

      function movePop(n){popView=new Date(popView.getFullYear(),popView.getMonth()+n,1);drawDatePop();}

      document.getElementById('popPrev').onclick=()=>movePop(-1);document.getElementById('popNext').onclick=()=>movePop(1);

      popMonth.onchange=()=>{popView=new Date(popView.getFullYear(),Number(popMonth.value),1);drawDatePop();};

      popYear.onchange=()=>{popView=new Date(Number(popYear.value),popView.getMonth(),1);drawDatePop();};

      document.getElementById('popClear').onclick=()=>{const cb=popCallback;closeDatePop();cb('');};

      document.getElementById('popGrid').onclick=e=>{const b=e.target.closest('[data-pop-date]');if(b){const cb=popCallback;closeDatePop();cb(b.dataset.popDate);}};

      document.getElementById('topDate').onclick=e=>{if(popAnchor===e.currentTarget){closeDatePop();return;}openDatePop(e.currentTarget,selected,s=>{setSelectedDate(s);render();});};

      document.addEventListener('click',e=>{

        const b=e.target.closest('[data-project-date]');

        if(b){const p=data.projects.find(x=>x.id===Number(b.dataset.projectDate));if(p)openDatePop(b,p.due,s=>{p.due=s;persist();render();},true);}

        else if(!pop.hidden&&!pop.contains(e.target)&&!popAnchor?.contains(e.target))closeDatePop();

      });

      window.addEventListener('resize',closeDatePop);

      document.getElementById('homePrevMonth').onclick=()=>{const d=fromISO(selected);setSelectedDate(iso(new Date(d.getFullYear(),d.getMonth()-1,1)));render();};

      document.getElementById('homeNextMonth').onclick=()=>{const d=fromISO(selected);setSelectedDate(iso(new Date(d.getFullYear(),d.getMonth()+1,1)));render();};

      document.getElementById('dailyEntry').onsubmit=e=>{

        e.preventDefault();const f=e.currentTarget,v=Object.fromEntries(new FormData(f));if(!v.title.trim())return;

        data.events.push({id:Date.now(),date:selected,time:v.time,title:v.title.trim(),detail:'',done:false});persist();f.reset();render();showToast('Đã thêm việc vào ngày đã chọn');

      };

      function changeProjectStatus(id,key){const p=data.projects.find(x=>x.id===Number(id));if(p){p.statusKey=statusById(key).id;p.status=statusById(key).name;persist();render();showToast('Đã cập nhật trạng thái');}}

      document.addEventListener('change',e=>{if(e.target.matches('[data-project-status]'))changeProjectStatus(e.target.dataset.projectStatus,e.target.value);});

      document.addEventListener('dragstart',e=>{const item=e.target.closest('[data-drag-project]');if(item){e.dataTransfer.setData('text/plain',item.dataset.dragProject);e.dataTransfer.effectAllowed='move';}});

      document.addEventListener('dragover',e=>{const lane=e.target.closest('[data-status-lane]');if(lane){e.preventDefault();e.dataTransfer.dropEffect='move';lane.classList.add('drag-over');}});

      document.addEventListener('dragleave',e=>{const lane=e.target.closest('[data-status-lane]');if(lane&&!lane.contains(e.relatedTarget))lane.classList.remove('drag-over');});

      document.addEventListener('drop',e=>{const lane=e.target.closest('[data-status-lane]');if(lane){e.preventDefault();lane.classList.remove('drag-over');changeProjectStatus(e.dataTransfer.getData('text/plain'),lane.dataset.statusLane);}});

      document.addEventListener('dragend',()=>document.querySelectorAll('.drag-over').forEach(x=>x.classList.remove('drag-over')));

      function parseAmount(raw){

        let s=String(raw||'').trim().toLowerCase().replace(/\s|₫|đ|vnd/g,'');

        const match=s.match(/(triệu|tr|m|k)$/),factor=match?(['k'].includes(match[1])?1000:1000000):1;

        if(match)s=s.slice(0,-match[1].length);

        if(!/^\d+(?:[.,]\d+)*$/.test(s))return NaN;

        if(match&&/[.,]/.test(s)&&/[.,]\d{1,2}$/.test(s)){const pos=Math.max(s.lastIndexOf('.'),s.lastIndexOf(','));s=s.slice(0,pos).replace(/[.,]/g,'')+'.'+s.slice(pos+1);}

        else s=s.replace(/[.,]/g,'');

        const n=Math.round(Number(s)*factor);return Number.isSafeInteger(n)&&n>0?n:NaN;

      }

      document.querySelectorAll('.nav button[data-page]').forEach(b=>b.addEventListener('click',()=>activate(b.dataset.page)));

      document.querySelectorAll('[data-page-link]').forEach(b=>b.addEventListener('click',()=>activate(b.dataset.pageLink)));

      document.getElementById('prevDate').onclick=()=>{setSelectedDate(shiftISO(selected,-1));render();};document.getElementById('nextDate').onclick=()=>{setSelectedDate(shiftISO(selected,1));render();};document.getElementById('goToday').onclick=()=>{setSelectedDate(iso(today));render();};

      document.getElementById('prevMonth').onclick=()=>{setSelectedDate(iso(new Date(viewedMonth.getFullYear(),viewedMonth.getMonth()-1,1)));render();};document.getElementById('nextMonth').onclick=()=>{setSelectedDate(iso(new Date(viewedMonth.getFullYear(),viewedMonth.getMonth()+1,1)));render();};

      function setFinanceMonth(year,month){setSelectedDate(iso(new Date(year,month,1)));document.getElementById('historyFilter').value='month';render();}

      document.getElementById('financePrevMonth').onclick=()=>setFinanceMonth(financeMonth.getFullYear(),financeMonth.getMonth()-1);document.getElementById('financeNextMonth').onclick=()=>setFinanceMonth(financeMonth.getFullYear(),financeMonth.getMonth()+1);

      document.getElementById('financeMonthSelect').onchange=e=>setFinanceMonth(financeMonth.getFullYear(),Number(e.target.value));document.getElementById('financeYearSelect').onchange=e=>setFinanceMonth(Number(e.target.value),financeMonth.getMonth());

      document.getElementById('financeDatePick').onchange=e=>{if(e.target.value){setSelectedDate(e.target.value);document.getElementById('historyFilter').value='day';render();}};

      document.getElementById('historyFilter').onchange=renderFinance;

      document.addEventListener('click',e=>{

        const t=e.target.closest('[data-toggle-event]');if(t){const x=data.events.find(a=>a.id===Number(t.dataset.toggleEvent));if(x){x.done=!x.done;persist();render();showToast(x.done?'Đã hoàn thành việc':'Đã bỏ đánh dấu hoàn thành');}return;}

        const ee=e.target.closest('[data-edit-event]');if(ee){openModal('edit-event',Number(ee.dataset.editEvent));return;}

        const de=e.target.closest('[data-delete-event]');if(de){const x=data.events.find(a=>a.id===Number(de.dataset.deleteEvent));if(x&&window.confirm(`Xóa “${x.title}” khỏi lịch?`)){data.events=data.events.filter(a=>a.id!==x.id);persist();render();showToast('Đã xóa việc khỏi lịch');}return;}

        const et=e.target.closest('[data-edit-tx]');if(et){openModal('edit-tx',Number(et.dataset.editTx));return;}

        const dt=e.target.closest('[data-delete-tx]');if(dt){const x=data.transactions.find(a=>a.id===Number(dt.dataset.deleteTx));if(x&&window.confirm(`Xóa khoản “${x.title}”?`)){data.transactions=data.transactions.filter(a=>a.id!==x.id);persist();render();showToast('Đã xóa khoản thu chi');}return;}

        const d=e.target.closest('[data-select-date]');if(d){setSelectedDate(d.dataset.selectDate);render();return;}

        const md=e.target.closest('[data-select-money-date]');if(md){setSelectedDate(md.dataset.selectMoneyDate);document.getElementById('historyFilter').value='day';render();return;}

        const g=e.target.closest('[data-update-goal]');if(g){openModal('update-goal',Number(g.dataset.updateGoal));return;}

        const eg=e.target.closest('[data-edit-goal]');if(eg){openModal('edit-goal',Number(eg.dataset.editGoal));return;}

        const dg=e.target.closest('[data-delete-goal]');if(dg){const x=data.goals.find(a=>a.id===Number(dg.dataset.deleteGoal));if(x&&window.confirm(`Xóa mục tiêu “${x.title}”?`)){data.goals=data.goals.filter(a=>a.id!==x.id);persist();render();showToast('Đã xóa mục tiêu');}return;}

        const ep=e.target.closest('[data-edit-project]');if(ep){openModal('edit-project',Number(ep.dataset.editProject));return;}

        const dp=e.target.closest('[data-delete-project]');if(dp){const x=data.projects.find(a=>a.id===Number(dp.dataset.deleteProject));if(x&&window.confirm(`Xóa dự án “${x.title}”? Các việc đã lên lịch vẫn được giữ.`)){data.projects=data.projects.filter(a=>a.id!==x.id);data.events.forEach(e=>{if(e.projectId===x.id)e.projectId=null;});persist();render();showToast('Đã xóa dự án');}return;}

        const at=e.target.closest('[data-add-table-row]');if(at){openModal('table-row',Number(at.dataset.addTableRow));return;}

        const er=e.target.closest('[data-edit-table-row]');if(er){openModal('edit-table-row',Number(er.dataset.editTableRow),Number(er.dataset.rowId));return;}

        const dr=e.target.closest('[data-delete-table-row]');if(dr){const t=data.tables.find(a=>a.id===Number(dr.dataset.deleteTableRow));if(t&&window.confirm('Xóa dòng này?')){t.rows=t.rows.filter(r=>r.id!==Number(dr.dataset.rowId));persist();render();showToast('Đã xóa dòng');}return;}

        const edt=e.target.closest('[data-edit-table]');if(edt){openModal('edit-table',Number(edt.dataset.editTable));return;}

        const dtable=e.target.closest('[data-delete-table]');if(dtable){const t=data.tables.find(a=>a.id===Number(dtable.dataset.deleteTable));if(t&&window.confirm(`Xóa bảng “${t.name}” cùng các dòng?`)){data.tables=data.tables.filter(a=>a.id!==t.id);persist();render();showToast('Đã xóa bảng');}return;}

        const ip=e.target.closest('[data-icon-target]');if(ip){openIconPicker(ip.dataset.iconTarget);return;}

        const category=e.target.closest('[data-icon-group]');if(category){document.querySelectorAll('.icon-category').forEach(b=>b.classList.toggle('active',b===category));renderIconGrid();return;}

        const choice=e.target.closest('[data-icon-choice]');if(choice){const icon=choice.dataset.iconChoice,target=iconTarget?document.getElementById(iconTarget):null;if(target){target.value=icon;target.dispatchEvent(new Event("input",{bubbles:true}));closeIcons();}else if(navigator.clipboard?.writeText){navigator.clipboard.writeText(icon).then(()=>showToast('Đã sao chép biểu tượng')).catch(()=>window.prompt('Sao chép biểu tượng:',icon));}else window.prompt('Sao chép biểu tượng:',icon);return;}

        const a=e.target.closest('[data-add]');if(a)openModal(a.dataset.add);

      });

      document.addEventListener('click',e=>{

        const edit=e.target.closest('[data-edit-group]');if(edit){openModal('edit-group',Number(edit.dataset.editGroup));return;}

        const del=e.target.closest('[data-delete-group]');if(del){

          const g=data.groups.find(x=>x.id===Number(del.dataset.deleteGroup));

          if(g&&window.confirm(`Xóa nhóm “${g.name}”? Các giao dịch sẽ được giữ và chuyển sang chưa phân nhóm.`)){

            data.groups=data.groups.filter(x=>x.id!==g.id);data.transactions.filter(x=>x.groupId===g.id).forEach(x=>{x.groupId=null;x.category='';});

            persist();render();openModal('groups',true);showToast('Đã xóa nhóm');

          }

        }

      });

      document.addEventListener('focusin',e=>{if(e.target.matches('.editable-cell'))e.target.dataset.original=e.target.textContent;});

      document.addEventListener('focusout',e=>{

        const cell=e.target;if(!cell.matches('.editable-cell'))return;

        const value=cell.textContent.trim(),table=data.tables.find(t=>t.id===Number(cell.dataset.cellTable)),row=table?.rows.find(r=>r.id===Number(cell.dataset.cellRow));

        if(row&&value!==cell.dataset.original){row.values??={};row.values[cell.dataset.cellCol]=value;cell.textContent=value;persist();showToast('Đã lưu ô');}

      });

      document.addEventListener('keydown',e=>{if(!e.target.matches('.editable-cell'))return;if(e.key==='Enter'){e.preventDefault();e.target.blur();}if(e.key==='Escape'){e.target.textContent=e.target.dataset.original||'';e.target.blur();}});

      document.getElementById('libraryButton')?.addEventListener('click',()=>openIconPicker());

      const backdrop=document.getElementById('modalBackdrop'), form=document.getElementById('modalForm');

      let modalReturnFocus=null;

      function closeModal(){backdrop.classList.remove('open');if(modalReturnFocus?.isConnected)modalReturnFocus.focus();modalReturnFocus=null;}

      function initInlineGroups(){

        const list=document.getElementById('inlineGroupList'),editor=document.getElementById('inlineGroupEditor'),name=document.getElementById('inlineGroupName'),icon=document.getElementById('fInlineIcon'),select=document.getElementById('fCategory');

        if(!list||!editor||!select)return;

        let editing=null;

        function redraw(){

          const current=select.value;

          select.innerHTML='<option value="">Chưa phân nhóm</option>'+data.groups.map(g=>`<option value="${g.id}">${safe(g.icon)} ${safe(g.name)}</option>`).join('');

          select.value=data.groups.some(g=>String(g.id)===current)?current:'';

          list.innerHTML=data.groups.map(g=>`<div class="group-list-row"><span>${safe(g.icon)}</span><strong>${safe(g.name)}</strong><button type="button" class="table-action" data-inline-edit="${g.id}">Sửa</button><button type="button" class="table-action danger" data-inline-delete="${g.id}">Xóa</button></div>`).join('')||'<p>Chưa có nhóm.</p>';

        }

        function start(g){editing=g?.id||null;name.value=g?.name||'';icon.value=g?.icon||'🏷️';editor.hidden=false;name.focus();}

        document.getElementById('inlineGroupAdd').onclick=()=>start(null);

        document.getElementById('inlineGroupCancel').onclick=()=>{editor.hidden=true;editing=null;};

        document.getElementById('inlineGroupSave').onclick=()=>{

          const value=name.value.trim();if(!value){name.focus();return;}

          if(data.groups.some(g=>g.id!==editing&&g.name.toLocaleLowerCase()===value.toLocaleLowerCase())){showToast('Tên nhóm đã tồn tại');return;}

          let g=data.groups.find(g=>g.id===editing);

          if(g){Object.assign(g,{name:value,icon:icon.value});data.transactions.filter(x=>x.groupId===g.id).forEach(x=>x.category=value);}

          else {g={id:Date.now()+Math.floor(Math.random()*1000),name:value,icon:icon.value,type:document.getElementById('fType').value};data.groups.push(g);}

          persist();editor.hidden=true;editing=null;redraw();select.value=String(g.id);renderFinance();showToast('Đã lưu nhóm');

        };

        list.onclick=e=>{

          const edit=e.target.closest('[data-inline-edit]'),del=e.target.closest('[data-inline-delete]');

          if(edit){start(data.groups.find(g=>g.id===Number(edit.dataset.inlineEdit)));return;}

          if(del){const g=data.groups.find(g=>g.id===Number(del.dataset.inlineDelete));if(g&&window.confirm(`Xóa nhóm “${g.name}”? Giao dịch sẽ được giữ lại.`)){

            data.groups=data.groups.filter(x=>x.id!==g.id);data.transactions.filter(x=>x.groupId===g.id).forEach(x=>{x.groupId=null;x.category='';});

            if(editing===g.id){editor.hidden=true;editing=null;}persist();redraw();renderFinance();showToast('Đã xóa nhóm');

          }}

        };

        redraw();

      }

      const iconBackdrop=document.getElementById('iconBackdrop');

      function closeIcons(){iconBackdrop.classList.remove('open');}

      function openQuickMenu(){document.getElementById('modalTitle').textContent='Thêm vào Đời';form.innerHTML=`<div class="quick-menu"><button type="button" data-add="event">▦ <span>Việc trong kế hoạch</span></button><button type="button" data-add="transaction">₫ <span>Khoản thu chi</span></button><button type="button" data-add="goal">◎ <span>Mục tiêu dài hạn</span></button><button type="button" data-add="project">✳ <span>Dự án</span></button><button type="button" data-add="table">▤ <span>Bảng dữ liệu</span></button></div>`;form.onsubmit=e=>e.preventDefault();backdrop.classList.add('open');form.querySelector('button')?.focus();}

      document.getElementById('closeModal').onclick=closeModal;

      function outsideDismiss(layer,close){

        let down=false;

        layer.addEventListener('pointerdown',e=>{down=e.target===layer;});

        layer.addEventListener('pointerup',e=>{if(down&&e.target===layer){e.preventDefault();close();}down=false;});

        layer.addEventListener('pointercancel',()=>{down=false;});

      }

      outsideDismiss(backdrop,closeModal);

      document.getElementById('closeIcons').onclick=closeIcons;outsideDismiss(iconBackdrop,closeIcons);document.getElementById('iconSearch').addEventListener('input',renderIconGrid);

      document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!pop.hidden)closeDatePop();else if(iconBackdrop.classList.contains('open'))closeIcons();else closeModal();}});

      function openModal(type, entityId, rowId){

        if(!backdrop.classList.contains('open'))modalReturnFocus=document.activeElement;

        if(type==='choose')type='event';

        if(type==='backup'){

          document.getElementById('modalTitle').textContent='Sao lưu và chuyển dữ liệu';

          form.innerHTML=`<p class="form-hint">Bản sao chứa nhật ký, giao dịch và các dữ liệu riêng của bạn. Hãy lưu ở nơi an toàn.</p><button type="button" class="primary" id="exportBackup">Xuất bản sao JSON</button><div class="field"><label for="importBackup">Nhập bản sao JSON</label><input id="importBackup" type="file" accept=".json,application/json"></div><p class="form-hint">Nhập bản sao sẽ thay thế dữ liệu trên thiết bị này sau khi xác nhận.</p><div class="form-actions"><button type="button" class="secondary" id="closeBackup">Đóng</button></div>`;

          form.onsubmit=e=>e.preventDefault();

          document.getElementById('closeBackup').onclick=closeModal;

          document.getElementById('exportBackup').onclick=()=>{

            const blob=new Blob([JSON.stringify({format:'doi-backup-v1',exportedAt:new Date().toISOString(),data},null,2)],{type:'application/json'});

            const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Doi-sao-luu-'+iso(new Date())+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);

          };

          document.getElementById('importBackup').onchange=async e=>{

            const file=e.target.files[0];if(!file)return;

            try{

              const backup=JSON.parse(await file.text()),d=backup.data;

              if(backup.format!=='doi-backup-v1'||!d||!['events','transactions','goals','projects','tables','journal'].every(k=>Array.isArray(d[k])))throw Error('invalid');

              if(!d.transactions.every(x=>typeof x.date==='string'&&['income','expense'].includes(x.type)&&Number.isFinite(Number(x.amount))))throw Error('invalid');

              if(!d.journal.every(x=>typeof x.text==='string'&&!Number.isNaN(Date.parse(x.createdAt))))throw Error('invalid');

              if(backup.moneyNote===true){window.importBook(d);return;}
 if(window.confirm('Thay thế toàn bộ dữ liệu trên thiết bị này bằng bản sao đã chọn?')){localStorage.setItem(storeKey,JSON.stringify(d));window.DoiCloud.changed();location.reload();}

            }catch{showToast('Không thể nhập. Hãy chọn bản sao JSON được xuất từ Đời.');}

            e.target.value='';

          };

          backdrop.classList.add('open');return;

        }

        const journalItem=type==='edit-journal'?data.journal.find(x=>x.id===entityId):null;

        if(type==='groups'){

          const editing=entityId===true;

          document.getElementById('modalTitle').textContent=editing?'Chỉnh sửa nhóm thu chi':'Nhóm thu chi';

          form.innerHTML=`${data.groups.map(g=>`<div class="group-list-row"><span>${safe(g.icon)}</span><strong>${safe(g.name)}</strong><small>${g.type==='income'?'Thu':g.type==='expense'?'Chi':'Thu và chi'}</small>${editing?`<button type="button" class="table-action" data-edit-group="${g.id}">Sửa</button><button type="button" class="table-action danger" data-delete-group="${g.id}">Xóa</button>`:''}</div>`).join('')||'<div class="empty">Chưa có nhóm nào.</div>'}<div class="form-actions"><button type="button" class="secondary" id="closeGroups">${editing?'Xong':'Đóng'}</button>${editing?'<button type="button" class="primary" data-add="group">＋ Thêm nhóm</button>':'<button type="button" class="primary" id="toggleGroupsEdit">Chỉnh sửa</button>'}</div>`;

          form.onsubmit=e=>e.preventDefault();document.getElementById('closeGroups').onclick=closeModal;

          document.getElementById('toggleGroupsEdit')?.addEventListener('click',()=>openModal('groups',true));backdrop.classList.add('open');return;

        }

        const eventItem=type==='edit-event'?data.events.find(x=>x.id===entityId):null;

        const txItem=type==='edit-tx'?data.transactions.find(x=>x.id===entityId):null;

        const goalItem=['edit-goal','update-goal'].includes(type)?data.goals.find(x=>x.id===entityId):null;

        const projectItem=type==='edit-project'?data.projects.find(x=>x.id===entityId):null;

        const tableItem=['edit-table','table-row','edit-table-row'].includes(type)?data.tables.find(x=>x.id===entityId):null;

        const rowItem=type==='edit-table-row'?tableItem?.rows.find(x=>x.id===rowId):null;

        const groupItem=type==='edit-group'?data.groups.find(x=>x.id===entityId):null;

        let title='',fields='';

        if(type==='edit-journal'){

          if(!journalItem)return;title='Sửa ghi chép';

          fields=`<div class="field"><label for="journalEditTitle">Tiêu đề</label><input id="journalEditTitle" name="title" maxlength="120" value="${safe(journalTitle(journalItem))}" required></div><div class="field"><label for="journalEditText">Nội dung</label><textarea id="journalEditText" name="text" rows="7" required>${safe(journalItem.text)}</textarea></div><div class="field"><label for="journalEditDate">Ngày và giờ</label><input id="journalEditDate" name="createdAt" type="datetime-local" value="${localDateTime(journalItem.createdAt)}" required></div>`;

        }

        if(type==='group'||type==='edit-group'){

          if(type==='edit-group'&&!groupItem)return;

          title=groupItem?'Sửa nhóm':'Thêm nhóm';

          fields=`<div class="field"><label for="fGroupName">Tên nhóm</label><input id="fGroupName" name="name" value="${safe(groupItem?.name||'')}" required></div><div class="field"><label for="fGroupType">Áp dụng cho</label><select id="fGroupType" name="type">${[['both','Thu và chi'],['income','Thu'],['expense','Chi']].map(([v,n])=>`<option value="${v}" ${(groupItem?.type||'both')===v?'selected':''}>${n}</option>`).join('')}</select></div><div class="icon-field"><label for="fIcon">Biểu tượng</label><input id="fIcon" name="icon" readonly value="${safe(groupItem?.icon||'🏷️')}"><button type="button" class="secondary" data-icon-target="fIcon">Chọn biểu tượng</button></div>`;

        }

        if(type==='status-settings'){

          title='Chỉnh trạng thái';

          fields=data.statusSettings.map(st=>`<div class="form-row"><div class="field"><label for="status_${st.id}">Tên trạng thái</label><input id="status_${st.id}" name="name_${st.id}" value="${safe(st.name)}" required></div><div class="field"><label for="color_${st.id}">Màu</label><input id="color_${st.id}" name="color_${st.id}" type="color" value="${st.color}"></div></div>`).join('');

        }

        if(type==='event'||type==='edit-event'){

          if(type==='edit-event'&&!eventItem)return;title=eventItem?'Sửa kế hoạch':'Thêm vào kế hoạch';

          fields=`<div class="field"><label for="fTitle">Tên việc</label><input id="fTitle" name="title" required value="${safe(eventItem?.title||'')}" placeholder="Nhập tên việc"></div>

            <div class="form-row"><div class="field"><label for="fDate">Ngày</label><input id="fDate" name="date" type="date" value="${eventItem?.date||selected}" required></div><div class="field"><label for="fTime">Giờ</label><input id="fTime" name="time" type="time" value="${eventItem?.time||'09:00'}" required></div></div>

            <div class="field"><label for="fProject">Dự án liên quan</label><select id="fProject" name="projectId"><option value="">Không gắn dự án</option>${data.projects.map(p=>`<option value="${p.id}" ${eventItem?.projectId===p.id?'selected':''}>${safe(p.title)}</option>`).join('')}</select></div>

            <div class="field"><label for="fDetail">Ghi chú</label><input id="fDetail" name="detail" value="${safe(eventItem?.detail||'')}" placeholder="Thêm mô tả ngắn"></div>`;

        }

        if(type==='transaction'||type==='edit-tx'){

          if(type==='edit-tx'&&!txItem)return;

          title=txItem?'Sửa khoản thu chi':'Thêm khoản thu chi';

          const currentType=txItem?.type||'expense';

          fields=`<div class="form-row"><div class="field"><label for="fType">Loại khoản</label><select id="fType" name="type"><option value="expense" ${currentType==='expense'?'selected':''}>Chi</option><option value="income" ${currentType==='income'?'selected':''}>Thu</option></select></div><div class="field"><label for="fAmount">Số tiền (₫)</label><input id="fAmount" name="amount" type="text" inputmode="text" value="${txItem?new Intl.NumberFormat('en-US').format(txItem.amount):''}" required placeholder="1,000,000"><small>Nhập 1tr hoặc 1,000,000</small></div></div>

            <div class="field"><label for="fTitle">Tên khoản</label><input id="fTitle" name="title" value="${safe(txItem?.title||'')}" required></div>

            <div class="form-row"><div class="field"><label for="fDate">Ngày</label><input id="fDate" name="date" type="date" value="${txItem?.date||selected}" required></div><div class="field"><label for="fCategory">Nhóm</label><select id="fCategory" name="groupId"><option value="">Chưa phân nhóm</option>${data.groups.map(g=>`<option value="${g.id}" ${g.id===txItem?.groupId?'selected':''}>${safe(g.icon)} ${safe(g.name)}</option>`).join('')}</select></div></div>

            <button type="button" class="secondary" data-add="groups">Chỉnh sửa nhóm</button>

            <div class="field"><label for="fNote">Ghi chú</label><textarea id="fNote" name="note" rows="3" placeholder="Thêm thông tin để nhớ khoản này">${safe(txItem?.note||'')}</textarea></div>`;

        }

        if(type==='goal'||type==='edit-goal'){if(type==='edit-goal'&&!goalItem)return;title=goalItem?'Sửa mục tiêu dài hạn':'Tạo mục tiêu dài hạn';fields=`<div class="field"><label for="fTitle">Tên mục tiêu</label><input id="fTitle" name="title" value="${safe(goalItem?.title||'')}" required placeholder="Nhập tên mục tiêu"></div><div class="form-row"><div class="field"><label for="fCurrent">Đã hoàn thành</label><input id="fCurrent" name="current" type="number" min="0" value="${goalItem?.current||0}" required></div><div class="field"><label for="fTarget">Mục tiêu</label><input id="fTarget" name="target" type="number" min="1" value="${goalItem?.target||10}" required></div></div><div class="form-row"><div class="field"><label for="fUnit">Đơn vị</label><input id="fUnit" name="unit" value="${safe(goalItem?.unit||'lần')}" required placeholder="lần, buổi, cuốn, ₫"></div><div class="field"><label for="fDue">Ngày dự kiến</label><input id="fDue" name="due" type="date" value="${goalItem?.due||''}"></div></div><div class="icon-field"><label for="fIcon">Biểu tượng</label><input id="fIcon" name="icon" value="${safe(goalItem?.icon||'🎯')}" readonly><button type="button" class="secondary" data-icon-target="fIcon">Chọn từ kho 160+ icon</button></div>`;}

        if((type==='goal'||type==='edit-goal') && document.body.dataset.view==='savings'){

          title=goalItem?'Sửa mục tiêu tiết kiệm':'Tạo mục tiêu tiết kiệm';

          const months=goalItem?.savingDuration||goalItem?.savingsMonths|| (goalItem?.due?Math.max(1,(Number(goalItem.due.slice(0,4))-new Date().getFullYear())*12+Number(goalItem.due.slice(5,7))-(new Date().getMonth()+1)):1);

          fields=`<div class="field"><label for="fTitle">Tên mục tiêu</label><input id="fTitle" name="title" value="${safe(goalItem?.title||'')}" required></div><input type="hidden" name="current" value="${goalItem?.current||0}"><input type="hidden" id="fUnit" name="unit" value="₫"><div class="form-row"><div class="field"><label for="fTarget">Số tiền mục tiêu (₫)</label><input id="fTarget" name="target" type="text" inputmode="numeric" value="${new Intl.NumberFormat('en-US').format(goalItem?.target||0)}" required></div><div class="field"><label for="fMonths">Thời hạn</label><div class="saving-duration53"><input id="fMonths" name="months" type="number" min="1" max="${goalItem?.savingPeriod==='day'?36600:1200}" value="${months}" required aria-label="Số ngày hoặc tháng"><select id="savingPeriod53" name="savingPeriod" aria-label="Đơn vị thời hạn"><option value="month">Tháng</option><option value="day" ${goalItem?.savingPeriod==='day'?'selected':''}>Ngày</option></select></div></div></div><p class="saving-estimate" id="savingEstimate" aria-live="polite"></p><div class="icon-field"><label for="fIcon">Biểu tượng</label><input id="fIcon" name="icon" value="${safe(goalItem?.icon||'🎯')}" readonly><button type="button" data-icon-target="fIcon">Chọn</button></div>`;

        }

        if(type==='update-goal'){if(!goalItem)return;title='Cập nhật tiến độ';const isMoney=goalItem.unit==='₫';fields=`<p class="form-hint">${safe(goalItem.title)} · mục tiêu ${isMoney?money(goalItem.target):`${goalItem.target} ${safe(goalItem.unit)}`}</p><div class="field"><label for="fCurrent">${isMoney?'Số tiền đã tiết kiệm (₫)':'Đã hoàn thành đến nay'}</label><input id="fCurrent" name="current" ${isMoney?'type="text" inputmode="numeric"':'type="number" min="0" step="1"'} value="${isMoney?new Intl.NumberFormat('en-US').format(goalItem.current):goalItem.current}" required></div>`;}

        if(type==='project'||type==='edit-project'){

          if(type==='edit-project'&&!projectItem)return;title=projectItem?'Sửa dự án':'Tạo dự án';

          fields=`<div class="field"><label for="fTitle">Tên dự án</label><input id="fTitle" name="title" value="${safe(projectItem?.title||'')}" required></div><div class="field"><label for="fDetail">Mô tả</label><input id="fDetail" name="detail" value="${safe(projectItem?.detail||'')}"></div><div class="form-row"><div class="field"><label for="fStatus">Trạng thái</label><select id="fStatus" name="status">${data.statusSettings.map(st=>`<option value="${st.id}" ${(projectItem?.statusKey||'todo')===st.id?'selected':''}>${safe(st.name)}</option>`).join('')}</select></div><div class="field"><label for="fProgress">Tiến độ (%)</label><input id="fProgress" name="progress" type="number" min="0" max="100" value="${projectItem?.progress||0}" required></div></div><div class="form-row"><div class="field"><label for="fDue">Ngày</label><input id="fDue" name="due" type="date" value="${projectItem?.due||''}"></div><div class="icon-field"><label for="fIcon">Biểu tượng</label><input id="fIcon" name="icon" value="${safe(projectItem?.icon||'📌')}" readonly><button type="button" class="secondary" data-icon-target="fIcon">Kho icon</button></div></div>`;

        }

        if(type==='table'||type==='edit-table'){if(type==='edit-table'&&!tableItem)return;title=tableItem?'Chỉnh cấu trúc bảng':'Tạo bảng';fields=`<div class="field"><label for="fTableName">Tên bảng</label><input id="fTableName" name="name" value="${safe(tableItem?.name||'')}" required placeholder="Ví dụ: Sách muốn đọc"></div><div class="field"><label for="fColumns">Tên các cột, cách nhau bằng dấu phẩy</label><input id="fColumns" name="columns" value="${safe(tableItem?.columns.map(c=>c.name).join(', ')||'')}" required placeholder="Tên, Trạng thái, Hạn"></div><div class="icon-field"><label for="fIcon">Biểu tượng</label><input id="fIcon" name="icon" value="${safe(tableItem?.icon||'▤')}" readonly><button type="button" class="secondary" data-icon-target="fIcon">Kho 160+ icon</button></div><p class="form-hint">Bạn có thể thêm, sửa hoặc xóa từng dòng sau khi tạo bảng.</p>`;}

        if(type==='table-row'||type==='edit-table-row'){if(!tableItem)return;title=rowItem?'Sửa dòng':'Thêm dòng';fields=tableItem.columns.map(c=>`<div class="field"><label for="v_${c.id}">${safe(c.name)}</label><input id="v_${c.id}" name="v_${c.id}" value="${safe(rowItem?.values?.[c.id]||'')}" placeholder="Nhập ${safe(c.name.toLowerCase())}"></div>`).join('');}

        if(type==='quote'){title='Sửa câu hôm nay';fields=`<div class="field"><label for="fQuote">Lời nhắc của bạn</label><textarea id="fQuote" name="quote" rows="4" required>${safe(document.getElementById('dailyQuoteText').textContent)}</textarea></div>`;}

        document.getElementById('modalTitle').textContent=title;form.innerHTML=fields+`<div class="form-actions"><button type="button" class="secondary" id="cancelForm">Hủy</button><button class="primary" type="submit">Lưu lại</button></div>`;

        document.getElementById('cancelForm').onclick=closeModal;backdrop.classList.add('open');

        form.querySelectorAll('.icon-field').forEach(field=>{

          const input=field.querySelector('input[id]');if(!input)return;

          field.querySelectorAll('label,button').forEach(el=>el.remove());input.hidden=true;

          const button=document.createElement('button');button.type='button';button.className='icon-trigger';button.dataset.iconTarget=input.id;button.setAttribute('aria-label','Chọn biểu tượng');button.title='Chọn biểu tượng';button.textContent=input.value||'🏷️';field.append(button);

          input.addEventListener('input',()=>{button.textContent=input.value;});

        });

        const savingMonths=form.querySelector('#fMonths'),savingTarget=savingMonths&&form.querySelector('#fTarget');

        const savingPeriod=form.querySelector('#savingPeriod53');
        const originalPeriod=goalItem?.savingPeriod||'month';
        function savingDue(months){const d=new Date(),day=d.getDate();if(savingPeriod?.value==='day'){d.setDate(day+months);return d;}d.setDate(1);d.setMonth(d.getMonth()+months);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return d;}

        function updateSavingEstimate(){

          if(!savingMonths)return;

          const months=Number(savingMonths.value),target=Number(savingTarget.value.replace(/,/g,''));

          const out=form.querySelector('#savingEstimate');

          if(!Number.isInteger(months)||months<1||months>Number(savingMonths.max)||!Number.isFinite(target)||target<=0){out.textContent='Nhập số tiền và thời hạn để tính mức tiết kiệm mỗi ngày.';return;}

          const today=new Date();today.setHours(0,0,0,0);const due=goalItem?.due&&months===Number(savingMonths.defaultValue)&&savingPeriod.value===originalPeriod?fromISO(goalItem.due):savingDue(months);due.setHours(0,0,0,0);

          const days=Math.max(1,Math.round((due-today)/86400000));

          out.textContent='Mỗi ngày cần '+money(Math.ceil(Math.max(0,target-Number(goalItem?.current||0))/days))+' để đạt mục tiêu vào '+dateShort(iso(due))+'.';

        }

        if(savingMonths){savingTarget.addEventListener('input',()=>{savingTarget.setCustomValidity('');const digits=savingTarget.value.replace(/\D/g,'').slice(0,15);savingTarget.value=digits?new Intl.NumberFormat('en-US').format(Number(digits)):'';updateSavingEstimate();});savingMonths.addEventListener('input',updateSavingEstimate);savingPeriod.addEventListener('change',()=>{savingMonths.max=savingPeriod.value==='day'?36600:1200;updateSavingEstimate()});updateSavingEstimate();}

        if(type==='update-goal'&&goalItem?.unit==='₫'){

          const current=form.querySelector('#fCurrent');current.addEventListener('input',()=>{const digits=current.value.replace(/\D/g,'').slice(0,15);current.value=digits?new Intl.NumberFormat('en-US').format(Number(digits)):'';});

        }

        const amountField=document.getElementById('fAmount');

        if(amountField){

          initInlineGroups();const w=document.createElement('select');w.name='wallet';w.setAttribute('aria-label','Ví');for(const name of data.wallets||['Ví chính'])w.add(new Option(name,name,false,name===txItem?.wallet));const l=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.name='debt';check.checked=!!txItem?.debt;check.style.width='auto';l.append(check,' Vay hoặc trả nợ');form.querySelector('.form-actions').before(w,l);

          amountField.oninput=()=>amountField.setCustomValidity('');

          amountField.onblur=()=>{const n=parseAmount(amountField.value);if(Number.isFinite(n))amountField.value=new Intl.NumberFormat('en-US').format(n);};

        }

        form.querySelector('input:not([readonly]), textarea, select')?.focus();

        form.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(form).entries()),newId=()=>Date.now()+Math.floor(Math.random()*1000);

          if(type==='edit-journal'){

            if(!v.text.trim())return;

            Object.assign(journalItem,{title:v.title.trim(),text:v.text.trim(),createdAt:new Date(v.createdAt).toISOString(),updatedAt:new Date().toISOString()});

            persist();closeModal();renderJournal();showToast('Đã sửa ghi chép');return;

          }

          if(type==='event')data.events.push({id:newId(),date:v.date,time:v.time,title:v.title.trim(),detail:v.detail.trim(),projectId:v.projectId?Number(v.projectId):null,done:false});

          if(type==='edit-event')Object.assign(eventItem,{date:v.date,time:v.time,title:v.title.trim(),detail:v.detail.trim(),projectId:v.projectId?Number(v.projectId):null});

          if(type==='transaction'||type==='edit-tx'){

            const amount=parseAmount(v.amount),group=data.groups.find(g=>g.id===Number(v.groupId));

            if(!Number.isFinite(amount)){document.getElementById('fAmount').setCustomValidity('Nhập số tiền hợp lệ, ví dụ 1tr.');document.getElementById('fAmount').reportValidity();return;}

            const values={wallet:v.wallet,debt:!!v.debt,date:v.date,type:v.type,title:v.title.trim(),groupId:group?.id||null,category:group?.name||'',amount,note:v.note.trim()};

            if(txItem)Object.assign(txItem,values);else data.transactions.push({id:newId(),...values});

          }

          if(type==='group'||type==='edit-group'){

            const name=v.name.trim();if(!name)return;

            if(data.groups.some(g=>g.id!==groupItem?.id&&g.name.toLocaleLowerCase()===name.toLocaleLowerCase())){showToast('Tên nhóm đã tồn tại');return;}

            if(groupItem){Object.assign(groupItem,{name,icon:v.icon,type:v.type});data.transactions.filter(x=>x.groupId===groupItem.id).forEach(x=>x.category=name);}

            else data.groups.push({id:newId(),name,icon:v.icon,type:v.type});

          }

          if(type==='status-settings'){

            data.statusSettings.forEach(st=>{st.name=v['name_'+st.id].trim()||st.name;st.color=v['color_'+st.id];});

            data.projects.forEach(p=>p.status=statusById(p.statusKey).name);

          }

          if(v.months&&savingMonths){

            v.target=v.target.replace(/,/g,'');

            if(!Number.isSafeInteger(Number(v.target))||Number(v.target)<=0){savingTarget.setCustomValidity('Nhập số tiền lớn hơn 0.');savingTarget.reportValidity();return;}

            const initialMonths=Number(savingMonths.defaultValue);

            v.due=goalItem?.due&&Number(v.months)===initialMonths&&v.savingPeriod===originalPeriod?goalItem.due:iso(savingDue(Number(v.months)));v.unit='₫';

          }

          if(type==='goal')data.goals.push({id:newId(),title:v.title.trim(),icon:v.icon,current:Number(v.current),target:Number(v.target),unit:v.unit.trim(),due:v.due});

          if(type==='edit-goal')Object.assign(goalItem,{title:v.title.trim(),icon:v.icon,current:Number(v.current),target:Number(v.target),unit:v.unit.trim(),due:v.due});

          if(v.months&&savingMonths){const saved=type==='goal'?data.goals[data.goals.length-1]:goalItem;saved.savingDuration=Number(v.months);saved.savingPeriod=v.savingPeriod;if(v.savingPeriod==='month')saved.savingsMonths=Number(v.months);else delete saved.savingsMonths;}

          if(type==='update-goal')goalItem.current=Number(v.current.replace(/,/g,''));

          if(type==='project')data.projects.push({id:newId(),title:v.title.trim(),detail:v.detail.trim(),status:statusById(v.status).name,statusKey:v.status,progress:Number(v.progress),due:v.due,icon:v.icon});

          if(type==='edit-project')Object.assign(projectItem,{title:v.title.trim(),detail:v.detail.trim(),status:statusById(v.status).name,statusKey:v.status,progress:Number(v.progress),due:v.due,icon:v.icon});

          if(type==='table'||type==='edit-table'){

            const names=[...new Set(v.columns.split(',').map(x=>x.trim()).filter(Boolean))];

            if(!names.length){showToast('Bảng cần có ít nhất một cột');return;}

            if(type==='table')data.tables.push({id:newId(),name:v.name.trim(),icon:v.icon,columns:names.map((name,i)=>({id:`c${i}`,name})),rows:[]});

            else {const old=tableItem.columns,used=new Set(),cols=names.map((name,i)=>{let match=old.find(c=>c.name===name&&!used.has(c.id));if(!match&&old[i]&&!used.has(old[i].id)&&!names.includes(old[i].name))match=old[i];if(match){used.add(match.id);return {id:match.id,name};}return {id:`c${Date.now()}_${i}`,name};});tableItem.name=v.name.trim();tableItem.icon=v.icon;tableItem.rows.forEach(r=>{const next={};cols.forEach(c=>{next[c.id]=r.values?.[c.id]||'';});r.values=next;});tableItem.columns=cols;}

          }

          if(type==='table-row'||type==='edit-table-row'){const values={};tableItem.columns.forEach(c=>values[c.id]=v[`v_${c.id}`]||'');if(rowItem)rowItem.values=values;else tableItem.rows.push({id:newId(),values});}

          if(type==='quote')data.quoteOverrides[iso(new Date())]=v.quote.trim();

          if(type==='transaction'||type==='edit-tx'){setSelectedDate(v.date);document.getElementById('historyFilter').value='day';}

          if(type==='event'||type==='edit-event')setSelectedDate(v.date);

          persist();closeModal();render();

          if(type==='group'||type==='edit-group'){openModal('groups',true);showToast('Đã lưu nhóm');return;}

          if(type==='status-settings'){showToast('Đã lưu trạng thái');return;}

          showToast(type==='quote' ?'Đã lưu lời nhắc':type==='edit-tx'?'Đã cập nhật khoản thu chi':type==='transaction'?'Đã thêm khoản thu chi':type==='edit-event'?'Đã cập nhật kế hoạch':type==='event'?'Đã thêm vào kế hoạch':type==='edit-goal'||type==='update-goal'?'Đã cập nhật mục tiêu':type==='goal'?'Đã tạo mục tiêu':type==='edit-project'?'Đã cập nhật dự án':type==='project'?'Đã tạo dự án':type==='table'?'Đã tạo bảng':type==='edit-table'?'Đã cập nhật bảng':rowItem?'Đã cập nhật dòng':'Đã thêm dòng');

        };

      }

      window.DoiLocal={

        getProfile:()=>data.profile?.name||'',

        setProfile:name=>{data.profile={...(data.profile||{}),name};persist();renderTop();}

      };

      const more=document.getElementById('moreDialog');

      document.getElementById('moreButton').onclick=()=>more.showModal();

      document.getElementById('closeMore').onclick=()=>more.close();

      more.addEventListener('click',e=>{if(e.target===more){const r=more.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)more.close();}});

      document.querySelectorAll('[data-more-page]').forEach(b=>b.onclick=()=>{more.close();activate(b.dataset.morePage);});

      window.addEventListener('popstate',()=>activate(location.hash.slice(1)||'home',false));

      document.addEventListener('keydown',e=>{

        if(e.key!=='Tab')return;

        const layer=iconBackdrop.classList.contains('open')?iconBackdrop:backdrop.classList.contains('open')?backdrop:null;

        if(!layer)return;

        const items=[...layer.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')].filter(x=>x.getClientRects().length);

        if(!items.length)return;

        if(e.shiftKey&&(document.activeElement===items[0]||!layer.contains(document.activeElement))){e.preventDefault();items.at(-1).focus();}

        else if(!e.shiftKey&&(document.activeElement===items.at(-1)||!layer.contains(document.activeElement))){e.preventDefault();items[0].focus();}

      });

      window.DoiBridge={data,persist,render,activate,openModal,showToast,getSelected:()=>selected,setSelected:s=>{setSelectedDate(s);render();}};

      render();

      if(['home','planning','finance','goals','tables','journal'].includes(location.hash.slice(1)))activate(location.hash.slice(1),false);

      setInterval(renderQuote,60000);

    })();

  

