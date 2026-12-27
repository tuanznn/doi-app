(() => {
  'use strict';
  const B=window.DoiBridge, $=id=>document.getElementById(id);
  if(!B)return;
  const data=B.data, safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const colors=['#173033','#3768d5','#087f70','#a6538e','#bd5d24','#ffffff'];
  const fills=['#ffffff','#e6efff','#dff4ed','#f6e7f2','#fff0de','#e6e9ef'];
  const colName=i=>{let s='';for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;};
  const colIndex=s=>[...s].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0)-1;
  function evaluate(table,row,col,seen=new Set()){
    const r=table.rows[row],c=table.columns[col];if(!r||!c)throw Error('#REF!');
    const raw=String(r.values?.[c.id]??'');if(!raw.startsWith('='))return raw;
    const key=row+':'+col;if(seen.has(key))throw Error('#CYCLE!');
    const next=new Set(seen);next.add(key);
    const source=raw.slice(1).toUpperCase().replace(/\s/g,''), tokens=source.match(/SUM|[A-Z]+[1-9]\d*|(?:\d+(?:\.\d*)?|\.\d+)|[()+\-*/:,]/g)||[];
    if(tokens.join('')!==source)throw Error('#VALUE!');
    let p=0;
    const take=t=>tokens[p]===t?(p++,true):false;
    const numeric=v=>{if(Array.isArray(v))throw Error('#VALUE!');if(v==='')return 0;const n=Number(v);if(!Number.isFinite(n))throw Error('#VALUE!');return n;};
    const ref=t=>{const m=/^([A-Z]+)([1-9]\d*)$/.exec(t);if(!m)throw Error('#REF!');return [Number(m[2])-1,colIndex(m[1])];};
    function primary(){
      if(take('(')){const n=expr();if(!take(')'))throw Error('#VALUE!');return n;}
      if(take('SUM')){
        if(!take('('))throw Error('#VALUE!');let total=0;
        if(take(')'))return 0;
        do {const value=expr();for(const v of Array.isArray(value)?value:[value]){const n=Number(v);if(Number.isFinite(n))total+=n;}}while(take(','));
        if(!take(')'))throw Error('#VALUE!');return total;
      }
      const t=tokens[p++];if(!t)throw Error('#VALUE!');
      if(/^[A-Z]+\d+$/.test(t)){
        const [r,c]=ref(t);
        if(take(':')){
          const [r2,c2]=ref(tokens[p++]||'');if(Math.abs(r2-r+1)*Math.abs(c2-c+1)>10000)throw Error('#REF!');
          const a=[];for(let y=Math.min(r,r2);y<=Math.max(r,r2);y++)for(let x=Math.min(c,c2);x<=Math.max(c,c2);x++)a.push(evaluate(table,y,x,next));return a;
        }
        return evaluate(table,r,c,next);
      }
      const n=Number(t);if(!Number.isFinite(n))throw Error('#VALUE!');return n;
    }
    function unary(){if(take('-'))return -numeric(unary());if(take('+'))return numeric(unary());return primary();}
    function term(){let n=unary();while(tokens[p]==='*'||tokens[p]==='/'){const op=tokens[p++],v=numeric(unary());n=op==='*'?numeric(n)*v:numeric(n)/v;if(!Number.isFinite(n))throw Error('#DIV/0!');}return n;}
    function expr(){let n=term();while(tokens[p]==='+'||tokens[p]==='-'){const op=tokens[p++],v=numeric(term());n=op==='+'?numeric(n)+v:numeric(n)-v;}return n;}
    const result=numeric(expr());if(p!==tokens.length||!Number.isFinite(result))throw Error('#VALUE!');return Math.round(result*1e10)/1e10;
  }
  function display(t,r,c){try{return String(evaluate(t,r,c));}catch(e){return /^#/.test(e.message)?e.message:'#ERROR!';}}
  let selected=null;
  function target(){const t=data.tables.find(t=>t.id===selected?.table);return t?{t,r:t.rows.findIndex(x=>x.id===selected.row),c:t.columns.findIndex(x=>x.id===selected.col)}:null;}
  function paintCell(cell,t){
    const r=t.rows.findIndex(x=>x.id===Number(cell.dataset.cellRow)),c=t.columns.findIndex(x=>x.id===cell.dataset.cellCol);
    if(r<0||c<0)return;
    const raw=String(t.rows[r].values?.[t.columns[c].id]??''),style=t.rows[r].cellStyles?.[t.columns[c].id]||{};
    cell.dataset.raw=raw;cell.textContent=display(t,r,c);
    cell.style.color=/^#[0-9a-f]{6}$/i.test(style.color)?style.color:'';
    cell.style.backgroundColor=/^#[0-9a-f]{6}$/i.test(style.background)?style.background:'';
    cell.classList.toggle('sheet-selected',selected?.table===t.id&&selected.row===Number(cell.dataset.cellRow)&&selected.col===cell.dataset.cellCol);
  }
  function repaint(t,card){card.querySelectorAll('.editable-cell').forEach(c=>{if(c!==document.activeElement)paintCell(c,t);});}
  function filterSort(card,t){
    const query=card.querySelector('.sheet-search')?.value.toLowerCase()||'',sort=card.querySelector('.sheet-sort')?.value||'';
    const body=card.querySelector('tbody');if(!body)return;
    const rows=[...body.querySelectorAll('tr')].filter(tr=>tr.querySelector('[data-cell-row]'));
    rows.forEach(tr=>{tr.hidden=!!query&&!tr.textContent.toLowerCase().includes(query);});
    if(sort){const col=Number(sort);rows.sort((a,b)=>{
      const ai=t.rows.findIndex(r=>r.id===Number(a.querySelector('[data-cell-row]').dataset.cellRow)),bi=t.rows.findIndex(r=>r.id===Number(b.querySelector('[data-cell-row]').dataset.cellRow));
      const av=display(t,ai,col),bv=display(t,bi,col);return av.localeCompare(bv,'vi',{numeric:true});
    });rows.forEach(tr=>body.append(tr));}
  }
  function refresh(){
    document.querySelectorAll('.custom-table-card').forEach(card=>{
      const id=Number(card.querySelector('[data-add-table-row]')?.dataset.addTableRow),t=data.tables.find(x=>x.id===id);if(!t)return;
      if(!card.querySelector('.sheet-tools')){
        const tools=document.createElement('div');tools.className='sheet-tools';
        tools.innerHTML='<div class="sheet-controls"><button data-sheet-action="row">＋ Dòng</button><button data-sheet-action="col">＋ Cột</button><button data-sheet-action="delrow">Xóa dòng</button><button data-sheet-action="delcol">Xóa cột</button></div>'+
          '<div class="sheet-controls"><label>Chữ <input class="sheet-color" type="color" data-style="color" value="#173033"></label><label>Ô <input class="sheet-color" type="color" data-style="background" value="#ffffff"></label><button data-sheet-action="clear">Bỏ màu</button></div>'+
          '<div class="sheet-controls"><input class="sheet-search" placeholder="Lọc dòng" aria-label="Lọc dòng"><select class="sheet-sort" aria-label="Sắp xếp"><option value="">Sắp xếp theo cột</option>'+t.columns.map((c,i)=>'<option value="'+i+'">'+colName(i)+' · '+safe(c.name)+'</option>').join('')+'</select></div>'+
          '<small class="sheet-help">Chọn ô để sửa hoặc đổi màu. Công thức hỗ trợ =A1+B1 và =SUM(A1:A3).</small>';
        card.querySelector('.table-wrap').before(tools);
        tools.addEventListener('input',e=>{if(e.target.matches('.sheet-search,.sheet-sort'))filterSort(card,t);});
        tools.addEventListener('change',e=>{
          if(e.target.matches('.sheet-sort'))filterSort(card,t);
          if(e.target.matches('[data-style]')){const sel=target();if(!sel||sel.t!==t||sel.r<0||sel.c<0)return B.showToast('Chọn một ô trước khi đổi màu.');
            const r=t.rows[sel.r],c=t.columns[sel.c].id;r.cellStyles??={};r.cellStyles[c]??={};r.cellStyles[c][e.target.dataset.style]=e.target.value;B.persist();repaint(t,card);}
        });
        tools.addEventListener('click',e=>{
          const action=e.target.closest('[data-sheet-action]')?.dataset.sheetAction;if(!action)return;
          const sel=target();if(action==='row'){t.rows.push({id:Date.now()+Math.floor(Math.random()*1000),values:{}});}
          else if(action==='col'){
            const d=$('sheetDialog');$('sheetTitle').textContent='Thêm cột';
            $('sheetBody').innerHTML='<form id="columnForm" class="personal-form"><label>Tên cột<input id="columnName" required maxlength="80"></label><button class="primary">Thêm cột</button></form>';
            $('columnForm').onsubmit=ev=>{ev.preventDefault();const name=$('columnName').value.trim();if(!name)return;t.columns.push({id:'c'+Date.now()+'_'+Math.floor(Math.random()*1000),name});d.close();B.persist();B.render();};
            d.showModal();return;
          } else {
            if(!sel||sel.t!==t||sel.r<0||sel.c<0)return B.showToast('Chọn một ô trong bảng trước.');
            if(action==='clear'){delete t.rows[sel.r].cellStyles?.[t.columns[sel.c].id];}
            if(action==='delrow'){if(!confirm('Xóa dòng đã chọn?'))return;t.rows.splice(sel.r,1);selected=null;}
            if(action==='delcol'){if(t.columns.length<=1)return B.showToast('Bảng cần ít nhất một cột.');if(!confirm('Xóa cột và dữ liệu của cột này?'))return;
              const [c]=t.columns.splice(sel.c,1);t.rows.forEach(r=>{delete r.values?.[c.id];delete r.cellStyles?.[c.id];});selected=null;}
          }
          B.persist();B.render();
        });
      }
      repaint(t,card);filterSort(card,t);
    });
  }
  document.addEventListener('focusin',e=>{
    const cell=e.target;if(!cell.matches('.editable-cell'))return;
    selected={table:Number(cell.dataset.cellTable),row:Number(cell.dataset.cellRow),col:cell.dataset.cellCol};
    cell.textContent=cell.dataset.raw??cell.textContent;
    const card=cell.closest('.custom-table-card');card?.querySelectorAll('.sheet-selected').forEach(c=>c.classList.remove('sheet-selected'));cell.classList.add('sheet-selected');
  },true);
  document.addEventListener('focusout',e=>{
    const cell=e.target;if(!cell.matches('.editable-cell'))return;
    const t=data.tables.find(x=>x.id===Number(cell.dataset.cellTable)),card=cell.closest('.custom-table-card');
    if(t&&card)queueMicrotask(()=>{repaint(t,card);filterSort(card,t);});
  });
  window.DoiSheets={refresh};refresh();
})();
