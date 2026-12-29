(() => {

  'use strict';

  const B=window.DoiBridge, $=id=>document.getElementById(id);

  if(!B)return;

  const {data}=B, safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const fmt=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(n);

  const cash=n=>fmt(n)+' ₫', uid=()=>Date.now()+Math.floor(Math.random()*1000);

  const palette=['#3768d5','#149b83','#e58445','#a66acb','#df5874','#5898b6','#b2983f','#6878a6'];

  const main=document.querySelector('main');

  const home=$('page-home'),homeGrid=home.querySelector('.overview-grid'),homeStack=homeGrid.querySelector('.right-stack');

  const homeMoney=document.createElement('div');homeMoney.className='home-money-cards';

  homeMoney.append(homeStack.querySelector('.balance-card'),homeStack.querySelector('.money-card'));

  home.querySelector('.month-overview').after(homeMoney);

  home.append(home.querySelector('.journal-capture'),home.querySelector('.projects-overview'));

  const addPage=(id,html)=>{const el=document.createElement('section');el.className='page';el.id='page-'+id;el.innerHTML=html;main.append(el);return el;};

  const heading=(title,sub='')=>'<div class="page-heading"><div><h1>'+title+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div></div>';

  const tabs=()=>'<nav class="personal-tabs" aria-label="Nội dung nhật ký">'+

    [['journal','Ghi nhanh'],['planning','Kế hoạch'],['goals','Mục tiêu']].map(([id,label])=>'<button type="button" data-route="'+id+'">'+label+'</button>').join('')+'</nav>';

  ['journal','planning','goals'].forEach(id=>$('page-'+id).prepend(document.createRange().createContextualFragment(tabs())));

  addPage('menu',heading('Menu')+`

    <div class="menu-grid">

      ${[['budget','Ngân sách','Giới hạn chi theo nhóm'],['savings','Mục tiêu tiết kiệm','Theo dõi khoản dành dụm'],['tables','Bảng và dự án','Quản lý bảng dữ liệu'],['settings','Phong cách','Màu sắc và bố cục']].map(([id,t,d])=>'<button class="menu-card" data-route="'+id+'"><strong>'+t+'</strong><small>'+d+'</small><span>›</span></button>').join('')}

      <button class="menu-card" type="button" data-open-account><strong>Tài khoản</strong><small>Đăng nhập và đồng bộ</small><span>›</span></button>

      <button class="menu-card" type="button" data-add="backup"><strong>Sao lưu dữ liệu</strong><small>Xuất hoặc nhập JSON</small><span>›</span></button>

      <button class="menu-card" type="button" data-add="groups"><strong>Nhóm thu chi</strong><small>Chỉnh sửa danh mục</small><span>›</span></button>



    </div>`);

  addPage('settings',heading('Phong cách')+`

    <section class="surface settings-panel"><h2>Màu chủ đạo</h2><div id="themeChoices" class="theme-choices"></div>

    <label class="settings-label">Màu tùy chọn <input type="color" id="customAccent"></label>

    <label class="settings-label">Cỡ chữ <select id="fontChoice"><option value="normal">Tiêu chuẩn</option><option value="large">Lớn</option></select></label>

    <label class="settings-label">Khoảng cách <select id="densityChoice"><option value="comfortable">Thoáng</option><option value="compact">Gọn</option></select></label></section>`);

  addPage('budget',heading('Ngân sách')+'<section class="surface settings-panel"><form id="budgetForm" class="personal-form"><label>Tháng<input type="month" id="budgetMonth" required></label><label>Nhóm chi<select id="budgetGroup" required></select></label><button type="button" class="secondary" data-add="groups">Chỉnh sửa nhóm</button><label>Giới hạn (₫)<input id="budgetLimit" inputmode="numeric" required placeholder="1,000,000"></label><button class="primary">Lưu ngân sách</button><button type="button" class="secondary" id="budgetCancel" hidden>Hủy sửa</button></form></section><section class="surface settings-panel" id="budgetList"></section>');

  addPage('savings',heading('Mục tiêu tiết kiệm')+'<button class="primary" id="newSaving">＋ Tạo mục tiêu tiết kiệm</button><section class="surface settings-panel" id="savingList"></section>');

  const dialog=document.createElement('dialog');

  dialog.className='app-dialog personal-dialog';dialog.id='sheetDialog';

  dialog.innerHTML='<div class="dialog-heading"><h2 id="sheetTitle"></h2><button type="button" class="dialog-close" id="sheetClose" aria-label="Đóng">×</button></div><div id="sheetBody"></div>';

  document.body.append(dialog);$('sheetClose').onclick=()=>dialog.close();

  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});

  const finance=$('page-finance'), financeHeading=finance.querySelector('.page-heading');

  financeHeading.querySelector('p')?.remove();

  financeHeading.querySelector('[data-add="transaction"]')?.remove();

  const quick=document.createElement('section');quick.className='surface quick-money';

  quick.innerHTML=`<form id="quickMoneyForm" novalidate>

    <div class="money-switch" role="group" aria-label="Loại khoản"><button type="button" data-money-type="expense" aria-pressed="true">Tiền chi</button><button type="button" data-money-type="income" aria-pressed="false">Tiền thu</button></div>

    <div class="quick-fields"><label>Số tiền <span class="amount-wrap"><input id="quickAmount" inputmode="none" autocomplete="off" placeholder="0" aria-label="Số tiền"><span>₫</span></span></label>

    <label>Tên khoản<input id="quickName" maxlength="160" placeholder="Nhập tên khoản" required></label>

    <label>Ngày<span class="date-display"><span id="quickDateText" aria-hidden="true"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></svg><input id="quickDate" type="date" aria-label="Ngày giao dịch" required></span></label></div>

    <button type="button" class="secondary desktop-pad-toggle" id="toggleQuickPad" aria-expanded="false" aria-controls="quickPad">Máy tính</button>

    <div id="quickPad"></div><div class="quick-category-head"><strong>Nhóm</strong><button type="button" class="subtle-link" data-add="groups">Chỉnh sửa nhóm</button></div>

    <div id="quickGroups" class="quick-groups"></div>

    <label class="quick-note">Ghi chú (tùy chọn)<input id="quickNote" placeholder="Thêm ghi chú"></label>

    <p id="quickError" role="alert" class="personal-error" hidden></p>

    <button type="submit" class="primary quick-save" id="quickSave">Lưu khoản chi</button></form>`;

  financeHeading.after(quick);
$('quickName').parentElement.hidden=true;$('quickName').required=false;
const fields=quick.querySelector('.quick-fields'),dateField=fields.lastElementChild;
dateField.className='miniDate';dateField.firstChild.remove();quick.querySelector('.money-switch').after(dateField);
const noteField=quick.querySelector('.quick-note');noteField.firstChild.remove();$('quickNote').placeholder='Ghi chú (tùy chọn)';$('quickNote').setAttribute('aria-label','Ghi chú');fields.after(noteField);
const wallet=document.createElement('select');wallet.id='payWallet';wallet.setAttribute('aria-label','Ví thanh toán');noteField.after(wallet);
$('quickPad').before(quick.querySelector('.quick-category-head'),$('quickGroups'));

  let moneyType='expense',groupId='',budgetEditing=null;

  const normalizeAmount=s=>String(s).replace(/\D/g,'').replace(/^0+(?=\d)/,'').slice(0,15);

  function formattedInput(input){

    const before=input.value, pos=input.selectionStart??before.length;

    const digitsBefore=before.slice(0,pos).replace(/\D/g,'').length;

    const digits=normalizeAmount(before);input.value=digits?fmt(Number(digits)):'';

    let count=0,at=0;while(at<input.value.length&&count<digitsBefore){if(/\d/.test(input.value[at]))count++;at++;}

    try{input.setSelectionRange(at,at);}catch{}

  }

  function attachPad(host,input){

    let stored=null,op=null,fresh=false;

    host.classList.add('number-pad');

    host.innerHTML=`<div class="pad-status" aria-live="polite"></div><div class="pad-keys">

      ${['C','÷','×','⌫','7','8','9','−','4','5','6','+','1','2','3','=','0','00','000'].map(k=>'<button type="button" data-key="'+k+'" class="'+('÷×−+=' .includes(k)?'operator':k==='0'?'zero':'')+'" aria-label="'+({'⌫':'Xóa một số','C':'Xóa tất cả','÷':'Chia','×':'Nhân','−':'Trừ','+':'Cộng','=':'Tính kết quả'}[k]||k)+'">'+k+'</button>').join('')}</div>`;

    const status=host.querySelector('.pad-status');

    const value=()=>Number(normalizeAmount(input.value)||0);

    const set=n=>{if(!Number.isFinite(n)||n<0||n>999999999999999){status.textContent='Kết quả không hợp lệ';return false;}input.value=fmt(Math.round(n));input.setCustomValidity('');return true;};

    const calculate=(a,b,o)=>o==='+'?a+b:o==='−'?a-b:o==='×'?a*b:o==='÷'&&b!==0?a/b:NaN;

    const reset=()=>{stored=null;op=null;fresh=false;status.textContent='';};

    input.addEventListener('input',()=>{formattedInput(input);input.setCustomValidity('');reset();});

    host.addEventListener('click',e=>{

      const k=e.target.closest('[data-key]')?.dataset.key;if(!k)return;

      if(k==='C'){input.value='';reset();return;}

      if(k==='⌫'){if(fresh){input.value='';fresh=false;}else input.value=fmt(Number(normalizeAmount(input.value).slice(0,-1)||0));if(input.value==='0')input.value='';status.textContent=op?fmt(stored)+' '+op:'';return;}

      if(['+','−','×','÷'].includes(k)){

        let n=value();if(op&&!fresh){n=calculate(stored,n,op);if(!set(n))return;}

        stored=n;op=k;fresh=true;status.textContent=fmt(n)+' '+k;return;

      }

      if(k==='='){

        if(op){const n=calculate(stored,value(),op);if(!set(n))return;status.textContent=fmt(stored)+' '+op+' '+fmt(value())+' =';stored=null;op=null;fresh=true;}return;

      }

      const old=fresh?'':normalizeAmount(input.value),n=normalizeAmount(old+k);

      input.value=n?fmt(Number(n)):'';input.setCustomValidity('');fresh=false;

    });

    return {finish(){if(op){const n=calculate(stored,value(),op);if(!set(n))return false;reset();}return true;},reset};

  }

  const quickPad=attachPad($('quickPad'),$('quickAmount'));

  $('toggleQuickPad').onclick=()=>{const on=$('quickPad').classList.toggle('pad-open');$('toggleQuickPad').setAttribute('aria-expanded',String(on));};

  function showGroups(){

    const oldWallet=wallet.value;wallet.innerHTML=(data.wallets||['Ví chính']).map(w=>'<option>'+safe(w)+'</option>').join('');if(data.wallets?.includes(oldWallet))wallet.value=oldWallet;wallet.hidden=wallet.options.length<2;
    const freq=new Map();for(const t of data.transactions)if(t.type===moneyType)freq.set(t.groupId,(freq.get(t.groupId)||0)+1);
    const groups=(data.groups||[]).filter(g=>!g.type||g.type==='both'||g.type===moneyType).sort((a,b)=>(freq.get(b.id)||0)-(freq.get(a.id)||0));

    if(groupId&&!groups.some(g=>String(g.id)===groupId))groupId='';

    $('quickGroups').innerHTML=[{id:'',name:'Khác',icon:'•'},...groups].map(g=>'<button type="button" data-quick-group="'+g.id+'" aria-pressed="'+(String(g.id)===groupId)+'"><span>'+safe(g.icon)+'</span>'+safe(g.name)+'</button>').join('');

  }

  function setType(t){moneyType=t;document.querySelectorAll('[data-money-type]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.moneyType===t)));$('quickSave').textContent=t==='income'?'Lưu khoản thu':'Lưu khoản chi';showGroups();}

  quick.addEventListener('click',e=>{

    const type=e.target.closest('[data-money-type]');if(type)setType(type.dataset.moneyType);

    const g=e.target.closest('[data-quick-group]');if(g){groupId=g.dataset.quickGroup;showGroups();}

  });

  $('quickMoneyForm').onsubmit=e=>{

    e.preventDefault();const error=$('quickError');error.hidden=true;

    const fail=s=>{error.textContent=s;error.hidden=false;};

    if(!quickPad.finish())return fail('Phép tính không hợp lệ.');

    const amount=Number(normalizeAmount($('quickAmount').value)),title=$('quickName').value.trim(),date=$('quickDate').value;

    if(!Number.isSafeInteger(amount)||amount<=0)return fail('Nhập số tiền lớn hơn 0.');

    if(!date)return fail('Chọn ngày.');

    const g=data.groups.find(x=>String(x.id)===groupId);

    data.transactions.push({id:uid(),type:moneyType,amount,title:title||g?.name||$('quickNote').value.trim()||(moneyType==='expense'?'Khoản chi':'Khoản thu'),wallet:$('payWallet').value,date,groupId:g?.id||null,category:g?.name||'',note:$('quickNote').value.trim()});

    $('quickAmount').value='';$('quickName').value='';$('quickNote').value='';quickPad.reset();groupId='';

    B.persist();B.setSelected(date);B.showToast('Đã lưu khoản '+(moneyType==='income'?'thu':'chi'));

  };

  let chartType='expense';

  const chart=document.createElement('section');chart.className='surface personal-chart';

  chart.innerHTML='<div class="card-heading"><h2>Thống kê theo nhóm</h2><div class="money-switch"><button type="button" data-chart="expense">Chi</button><button type="button" data-chart="income">Thu</button></div></div><div id="personalChart"></div>';

  const oldGroup=finance.querySelector('.group-summary');oldGroup.before(chart);oldGroup.hidden=true;

  finance.querySelector('.trend-card').hidden=true;

  function renderChart(){

    chart.querySelectorAll('[data-chart]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.chart===chartType)));

    const month=B.getSelected().slice(0,7),items=data.transactions.filter(t=>t.type===chartType&&t.date.startsWith(month)),map=new Map();

    items.forEach(t=>{const g=data.groups.find(x=>x.id===t.groupId),name=g?.name||t.category||'Chưa phân nhóm';map.set(name,(map.get(name)||0)+Number(t.amount));});

    const rows=[...map].sort((a,b)=>b[1]-a[1]),total=rows.reduce((s,x)=>s+x[1],0);

    if(!total){$('personalChart').innerHTML='<p class="section-note">Chưa có khoản '+(chartType==='income'?'thu':'chi')+' trong tháng.</p>';return;}

    let start=0;const stops=rows.map(([name,n],i)=>{const end=start+n/total*100,s=palette[i%palette.length]+' '+start+'% '+end+'%';start=end;return s;});

    $('personalChart').innerHTML='<div class="donut" style="background:conic-gradient('+stops.join(',')+')" role="img" aria-label="Tổng '+cash(total)+'"><div><small>Tổng</small><strong>'+cash(total)+'</strong></div></div><div class="chart-legend">'+rows.map(([name,n],i)=>'<div><i style="background:'+palette[i%palette.length]+'"></i><span>'+safe(name)+'</span><strong>'+cash(n)+'</strong></div>').join('')+'</div>';

  }

  chart.onclick=e=>{const b=e.target.closest('[data-chart]');if(b){chartType=b.dataset.chart;renderChart();}};

  const themes=[['#087f70','Ngọc'],['#3768d5','Lam'],['#a6538e','Mận'],['#bd5d24','Cam đất']];

  data.appearance??={accent:themes[0][0],font:'normal',density:'comfortable'};

  function applyAppearance(){

    const a=data.appearance,accent=/^#[0-9a-f]{6}$/i.test(a.accent)?a.accent:themes[0][0];

    document.documentElement.style.setProperty('--personal-accent',accent);

    document.documentElement.dataset.personalFont=a.font||'normal';

    document.documentElement.dataset.personalDensity=a.density||'comfortable';

    $('themeChoices').innerHTML=themes.map(([color,name])=>'<button type="button" data-theme="'+color+'" aria-pressed="'+(color===accent)+'"><i style="background:'+color+'"></i>'+name+'</button>').join('');

    $('customAccent').value=accent;$('fontChoice').value=a.font||'normal';$('densityChoice').value=a.density||'comfortable';

  }

  function saveAppearance(){applyAppearance();B.persist();}

  $('themeChoices').onclick=e=>{const b=e.target.closest('[data-theme]');if(b){data.appearance.accent=b.dataset.theme;saveAppearance();}};

  $('customAccent').onchange=e=>{data.appearance.accent=e.target.value;saveAppearance();};

  $('fontChoice').onchange=e=>{data.appearance.font=e.target.value;saveAppearance();};

  $('densityChoice').onchange=e=>{data.appearance.density=e.target.value;saveAppearance();};

  data.budgets=Array.isArray(data.budgets)?data.budgets:[];

  $('budgetLimit').addEventListener('input',e=>formattedInput(e.target));

  function renderBudget(){

    const chosen=$('budgetGroup').value;

    $('budgetGroup').innerHTML='<option value="">Chọn nhóm</option>'+(data.groups||[]).filter(g=>!g.type||g.type==='both'||g.type==='expense').map(g=>'<option value="'+g.id+'">'+safe(g.name)+'</option>').join('');

    $('budgetGroup').value=chosen;

    if(!$('budgetMonth').value)$('budgetMonth').value=B.getSelected().slice(0,7);

    const month=$('budgetMonth').value,rows=data.budgets.filter(x=>x.month===month);

    $('budgetList').innerHTML='<h2>Ngân sách tháng</h2>'+ (rows.map(x=>{

      const g=data.groups.find(g=>g.id===x.groupId),spent=data.transactions.filter(t=>t.type==='expense'&&t.groupId===x.groupId&&t.date.startsWith(month)).reduce((s,t)=>s+Number(t.amount),0);

      const pct=Math.min(100,Math.round(spent/x.limit*100));

      return '<article class="budget-row"><strong>'+safe(g?.name||'Nhóm đã xóa')+'</strong><span>'+cash(spent)+' / '+cash(x.limit)+'</span><div class="budget-track"><i style="width:'+pct+'%"></i></div><div><button class="secondary" data-budget-edit="'+x.id+'">Sửa</button> <button class="secondary" data-budget-delete="'+x.id+'">Xóa</button></div></article>';

    }).join('')||'<p class="section-note">Chưa có ngân sách cho tháng này.</p>');

  }

  $('budgetMonth').onchange=renderBudget;

  $('budgetCancel').onclick=()=>{budgetEditing=null;$('budgetLimit').value='';$('budgetCancel').hidden=true;};

  $('budgetForm').onsubmit=e=>{

    e.preventDefault();const month=$('budgetMonth').value,groupId=Number($('budgetGroup').value),limit=Number(normalizeAmount($('budgetLimit').value));

    if(!month||!groupId||!Number.isSafeInteger(limit)||limit<=0)return B.showToast('Chọn nhóm và nhập giới hạn hợp lệ.');

    if(data.budgets.some(x=>x.id!==budgetEditing&&x.month===month&&x.groupId===groupId))return B.showToast('Nhóm này đã có ngân sách trong tháng.');

    const entry=data.budgets.find(x=>x.id===budgetEditing);

    if(entry)Object.assign(entry,{month,groupId,limit});else data.budgets.push({id:uid(),month,groupId,limit});

    $('budgetCancel').click();B.persist();renderBudget();B.showToast('Đã lưu ngân sách');

  };

  $('budgetList').onclick=e=>{

    const edit=e.target.closest('[data-budget-edit]'),del=e.target.closest('[data-budget-delete]');

    if(edit){const x=data.budgets.find(x=>x.id===Number(edit.dataset.budgetEdit));if(!x)return;budgetEditing=x.id;$('budgetMonth').value=x.month;$('budgetGroup').value=String(x.groupId);$('budgetLimit').value=fmt(x.limit);$('budgetCancel').hidden=false;$('budgetForm').scrollIntoView({block:'center'});}

    if(del&&confirm('Xóa ngân sách này?')){data.budgets=data.budgets.filter(x=>x.id!==Number(del.dataset.budgetDelete));B.persist();renderBudget();}

  };

  $('newSaving').onclick=()=>{B.openModal('goal');const u=$('fUnit');if(u)u.value='₫';};

  function renderSavings(){

    const rows=data.goals.filter(g=>g.unit==='₫');

    $('savingList').innerHTML=rows.map(g=>{

      const p=Math.max(0,Math.min(100,Math.round(Number(g.current)/Math.max(1,Number(g.target))*100)));

      return '<article class="budget-row"><strong>'+safe(g.title)+'</strong><span>'+cash(g.current)+' / '+cash(g.target)+'</span><div class="budget-track"><i style="width:'+p+'%"></i></div><div><button class="secondary" data-update-goal="'+g.id+'">Tiến độ</button> <button class="secondary" data-edit-goal="'+g.id+'">Sửa</button></div></article>';

    }).join('')||'<p class="section-note">Chưa có mục tiêu tiết kiệm. Tạo mục tiêu với đơn vị ₫ để theo dõi ở đây.</p>';

  }



  document.addEventListener('click',e=>{

    const route=e.target.closest('[data-route]');if(route){e.preventDefault();B.activate(route.dataset.route);window.scrollTo(0,0);}

  });

  let lastSelectedDate='';

  function syncDateDisplay(){const parts=$('quickDate').value.split('-');$('quickDateText').textContent=parts.length===3?parts.reverse().join('/'):'Chọn ngày';}

  $('quickDate').addEventListener('input',syncDateDisplay);$('quickDate').addEventListener('change',syncDateDisplay);

  $('quickDate').addEventListener('click',e=>{try{e.currentTarget.showPicker?.();}catch{}});

  function pageChanged(page){

    document.body.dataset.view=page;

    document.querySelectorAll('.personal-tabs [data-route]').forEach(b=>{const on=b.dataset.route===page;b.classList.toggle('active',on);b.setAttribute('aria-current',on?'page':'false');});

    if(page==='finance'){

      lastSelectedDate=B.getSelected();$('quickDate').value=lastSelectedDate;syncDateDisplay();showGroups();renderChart();

    }

    if(page==='budget')renderBudget();

    if(page==='savings')renderSavings();

    if(page==='settings')applyAppearance();

    window.scrollTo(0,0);

  }

  function refresh(){

    if(B.getSelected()!==lastSelectedDate){lastSelectedDate=B.getSelected();$('quickDate').value=lastSelectedDate;syncDateDisplay();}

    showGroups();renderChart();renderSavings();

    window.DoiSheets?.refresh();

    if(document.body.dataset.view==='budget')renderBudget();

  }

  window.DoiEnhance={refresh,pageChanged};

  // Use the same numeric keypad when editing an existing transaction.

  const modal=$('modalForm');

  const observer=new MutationObserver(()=>{

    const input=$('fAmount');if(!input||input.dataset.padReady)return;

    input.dataset.padReady='1';input.inputMode='none';input.autocomplete='off';

    const host=document.createElement('div');input.closest('.field').after(host);attachPad(host,input);

    const label=input.closest('.field').querySelector('small');if(label)label.textContent='Dùng bàn phím để nhập hoặc tính số tiền.';

    input.closest('.modal')?.classList.add('has-money-pad');

  });

  observer.observe(modal,{childList:true,subtree:true});

  // Physical keyboard entry remains available on desktop.

  const mobile=matchMedia('(max-width:700px)');

  function syncInputMode(){[$('quickAmount'),$('budgetLimit'),$('fAmount')].filter(Boolean).forEach(el=>{if(el.id!=='budgetLimit')el.readOnly=mobile.matches;});}

  mobile.addEventListener('change',syncInputMode);syncInputMode();

  new MutationObserver(syncInputMode).observe(modal,{childList:true});

  applyAppearance();refresh();

  const initial=location.hash.slice(1)||(mobile.matches?'finance':'home');

  if(['home','finance','journal','planning','goals','tables','menu','settings','budget','savings'].includes(initial)){B.activate(initial,false);pageChanged(initial);}

  else pageChanged('home');

})();

