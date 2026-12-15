const STORAGE_KEY = 'pocket-money-transactions-v1';
const STYLE_KEY = 'pocket-money-style-v1';
const FIREBASE_CONFIG_KEY = 'pocket-money-firebase-config-v1';
const APP_VERSION = '1.1.7';
const CATEGORIES = {
  expense: ['อาหาร', 'เดินทาง', 'ช้อปปิ้ง', 'บิลและค่าสาธารณูปโภค', 'สุขภาพ', 'ความบันเทิง', 'อื่น ๆ'],
  income: ['เงินเดือน', 'งานเสริม', 'ลงทุน', 'ของขวัญ', 'อื่น ๆ'],
};
const CATEGORY_COLORS = ['#77a886', '#eaa388', '#d6bd78', '#a5bb9b', '#c7a7ca', '#82a9bd', '#d8ded6'];
const CATEGORY_ICONS = {อาหาร:'◒',เดินทาง:'↗',ช้อปปิ้ง:'◇','บิลและค่าสาธารณูปโภค':'▤',สุขภาพ:'＋',ความบันเทิง:'♫','อื่น ๆ':'◦',เงินเดือน:'฿',งานเสริม:'✦',ลงทุน:'↗',ของขวัญ:'♡'};
const money = (n, compact = false) => new Intl.NumberFormat('th-TH', { style:'currency', currency:'THB', maximumFractionDigits: compact ? 0 : 2 }).format(n);
const localDate = (date = new Date()) => { const d = new Date(date.getTime() - date.getTimezoneOffset()*60000); return d.toISOString().slice(0,10); };
const monthNow = localDate().slice(0,7);
let transactions = loadTransactions();
let editingTransactionId = null;
const $ = (id) => document.getElementById(id);

function loadTransactions(){
  try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY)); return Array.isArray(data) ? data.filter(isValidTransaction) : []; }
  catch { return []; }
}
function isValidTransaction(t){ return t && typeof t.id === 'string' && ['income','expense'].includes(t.type) && Number.isFinite(Number(t.amount)) && Number(t.amount) > 0 && typeof t.title === 'string' && typeof t.date === 'string'; }
function persist(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions)); }
function monthLabel(month){ return new Intl.DateTimeFormat('th-TH',{month:'long',year:'numeric'}).format(new Date(`${month}-01T12:00:00`)); }
function escapeHtml(value){ return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function monthTransactions(month){ return transactions.filter(t => t.date.slice(0,7) === month); }

function render(){
  const month = $('month-filter').value || monthNow;
  const current = monthTransactions(month);
  const income = current.filter(t=>t.type==='income').reduce((s,t)=>s+Number(t.amount),0);
  const expense = current.filter(t=>t.type==='expense').reduce((s,t)=>s+Number(t.amount),0);
  $('period-label').textContent = monthLabel(month);
  $('balance').textContent = money(income-expense);
  $('balance-caption').textContent = income-expense >= 0 ? 'ยอดสุทธิของเดือนนี้' : 'รายจ่ายสูงกว่ารายรับ';
  $('income-total').textContent = money(income);
  $('expense-total').textContent = money(expense);
  $('income-count').textContent = `${current.filter(t=>t.type==='income').length} รายการ`;
  $('expense-count').textContent = `${current.filter(t=>t.type==='expense').length} รายการ`;
  renderChart(month);
  renderBreakdown(current.filter(t=>t.type==='expense'));
  renderRows(current);
}

function renderChart(month){
  const [year, mon] = month.split('-').map(Number);
  const months = Array.from({length:6},(_,i)=>new Date(year,mon-1-5+i,1));
  const series = months.map(d=>{
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    const rows = monthTransactions(key);
    const inc=rows.filter(t=>t.type==='income').reduce((s,t)=>s+Number(t.amount),0);
    const exp=rows.filter(t=>t.type==='expense').reduce((s,t)=>s+Number(t.amount),0);
    const label = new Intl.DateTimeFormat('th-TH',{month:'short'}).format(d);
    return { label, inc, exp };
  });
  const values = series.flatMap(item=>[item.inc,item.exp]);
  const peak = Math.max(...values, 0);
  const rawStep = peak > 0 ? peak / 5 : 10000;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  const step = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
  const scale = step * 5;
  const axisLabel = value => value === 0 ? '฿0' : value >= 1000 && value % 1000 === 0 ? `฿${value/1000}k` : money(value, true);
  $('chart-y-labels').innerHTML = [5,4,3,2,1,0].map(index=>`<span>${axisLabel(step*index)}</span>`).join('');
  $('chart').innerHTML = series.map(({label,inc,exp})=>{
    const height = n => `${Math.min(100,Math.max(n ? 2 : 0,n/scale*100))}%`;
    return `<div class="bar-group" title="${label}: รายรับ ${money(inc)}, รายจ่าย ${money(exp)}"><span class="bar income" style="height:${height(inc)}"></span><span class="bar expense" style="height:${height(exp)}"></span><span class="bar-month">${label}</span></div>`;
  }).join('');
}

function renderBreakdown(expenses){
  const totals = {};
  expenses.forEach(t=>totals[t.category]=(totals[t.category]||0)+Number(t.amount));
  const sorted = Object.entries(totals).sort((a,b)=>b[1]-a[1]);
  const total = sorted.reduce((s,[,n])=>s+n,0);
  $('donut-total').textContent=money(total,true);
  let offset=0;
  const segments=sorted.map(([name,value],i)=>{const start=offset;offset+=total ? value/total*100 : 0;return `${CATEGORY_COLORS[i%CATEGORY_COLORS.length]} ${start}% ${offset}%`;});
  $('donut').style.background=total ? `conic-gradient(${segments.join(',')})` : 'conic-gradient(#edf0ea 0 100%)';
  $('category-list').innerHTML=sorted.length ? sorted.slice(0,4).map(([name,value],i)=>`<div class="category-item"><i style="background:${CATEGORY_COLORS[i%CATEGORY_COLORS.length]}"></i><span>${escapeHtml(name)}</span><span>${Math.round(value/total*100)}%</span></div>`).join('') : '<div class="category-item">ยังไม่มีรายจ่ายในเดือนนี้</div>';
}

function renderRows(rows){
  const filter=$('type-filter').value;
  const visible=rows.filter(t=>filter==='all'||t.type===filter).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
  $('transaction-rows').innerHTML=visible.map(t=>{
    const category=escapeHtml(t.category||'อื่น ๆ');
    const date=new Intl.DateTimeFormat('th-TH',{day:'numeric',month:'short',year:'2-digit'}).format(new Date(`${t.date}T12:00:00`));
    const amount=t.type==='income'?`+ ${money(Number(t.amount))}`:`− ${money(Number(t.amount))}`;
    return `<tr><td><div class="row-name"><span class="row-icon">${CATEGORY_ICONS[t.category]||'◦'}</span>${escapeHtml(t.title)}</div></td><td><span class="category-pill">${category}</span></td><td>${date}</td><td class="align-right ${t.type==='income'?'income-text':'expense-text'}">${amount}</td><td><div class="row-actions"><button class="edit-button" data-edit="${escapeHtml(t.id)}" aria-label="แก้ไข ${escapeHtml(t.title)}">แก้ไข</button><button class="delete-button" data-delete="${escapeHtml(t.id)}" aria-label="ลบ ${escapeHtml(t.title)}">×</button></div></td></tr>`;
  }).join('');
  $('empty-state').classList.toggle('visible',visible.length===0);
  $('transaction-rows').closest('table').style.display=visible.length?'table':'none';
}

function fillCategories(type, selected){
  $('entry-category').innerHTML=CATEGORIES[type].map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  if(selected && CATEGORIES[type].includes(selected)) $('entry-category').value=selected;
}
function openDialog(){
  editingTransactionId=null;
  $('transaction-form').reset();
  $('entry-date').value=localDate();
  $('entry-type').value='expense';
  $('transaction-eyebrow').textContent='รายการใหม่';
  $('transaction-dialog-title').textContent='เพิ่มธุรกรรม';
  $('save-transaction').textContent='บันทึกรายการ';
  document.querySelectorAll('.type-option').forEach(b=>b.classList.toggle('selected',b.dataset.type==='expense'));
  fillCategories('expense');
  $('transaction-dialog').showModal();
  setTimeout(()=>$('entry-title').focus(),50);
}
function openEditDialog(id){
  const transaction=transactions.find(t=>t.id===id);
  if(!transaction)return;
  editingTransactionId=id;
  $('transaction-form').reset();
  $('entry-type').value=transaction.type;
  $('entry-title').value=transaction.title;
  $('entry-amount').value=Number(transaction.amount);
  $('entry-date').value=transaction.date;
  document.querySelectorAll('.type-option').forEach(button=>button.classList.toggle('selected',button.dataset.type===transaction.type));
  fillCategories(transaction.type,transaction.category);
  $('transaction-eyebrow').textContent='แก้ไขรายการ';
  $('transaction-dialog-title').textContent='แก้ไขธุรกรรม';
  $('save-transaction').textContent='บันทึกการแก้ไข';
  $('transaction-dialog').showModal();
  setTimeout(()=>$('entry-date').focus(),50);
}
function toast(message){ const el=$('toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2200); }

$('month-filter').value=monthNow;
$('month-filter').addEventListener('change',render);
$('type-filter').addEventListener('change',render);
$('add-transaction').addEventListener('click',openDialog);
$('empty-add').addEventListener('click',openDialog);
$('close-dialog').addEventListener('click',()=>$('transaction-dialog').close());
document.querySelectorAll('.type-option').forEach(button=>button.addEventListener('click',()=>{
  const type=button.dataset.type;$('entry-type').value=type;
  document.querySelectorAll('.type-option').forEach(b=>b.classList.toggle('selected',b===button));fillCategories(type);
}));
$('transaction-form').addEventListener('submit',event=>{
  event.preventDefault();
  const amount=Number($('entry-amount').value);
  if(!Number.isFinite(amount)||amount<=0){$('entry-amount').setCustomValidity('กรุณาระบุจำนวนเงินที่มากกว่า 0');$('entry-amount').reportValidity();$('entry-amount').setCustomValidity('');return;}
  const entry={type:$('entry-type').value,title:$('entry-title').value.trim(),amount,category:$('entry-category').value,date:$('entry-date').value};
  if(editingTransactionId){
    transactions=transactions.map(transaction=>transaction.id===editingTransactionId?{...transaction,...entry}:transaction);
    editingTransactionId=null;
    persist();$('transaction-dialog').close();$('month-filter').value=entry.date.slice(0,7);render();toast('แก้ไขรายการแล้ว');
    return;
  }
  transactions.push({id:crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random()}`,...entry});
  persist();$('transaction-dialog').close();$('month-filter').value=$('entry-date').value.slice(0,7);render();toast('บันทึกรายการแล้ว');
});
$('transaction-rows').addEventListener('click',event=>{
  const editButton=event.target.closest('[data-edit]');
  if(editButton){openEditDialog(editButton.dataset.edit);return;}
  const button=event.target.closest('[data-delete]');if(!button)return;
  transactions=transactions.filter(t=>t.id!==button.dataset.delete);persist();render();toast('ลบรายการแล้ว');
});
$('profile-button').addEventListener('click',()=>toast('ข้อมูลบันทึกอยู่ในอุปกรณ์นี้'));
$('app-version').textContent=APP_VERSION;
$('about-version').textContent=APP_VERSION;
$('about-open').addEventListener('click',()=>$('about-dialog').showModal());
$('close-about-dialog').addEventListener('click',()=>$('about-dialog').close());
$('firebase-settings').addEventListener('click',()=>{
  try{
    const config=JSON.parse(localStorage.getItem(FIREBASE_CONFIG_KEY)||'{}');
    $('firebase-api-key').value=config.apiKey||'';
    $('firebase-auth-domain').value=config.authDomain||'';
    $('firebase-project-id').value=config.projectId||'';
    $('firebase-app-id').value=config.appId||'';
  }catch{}
  $('firebase-dialog').showModal();
});
$('close-firebase-dialog').addEventListener('click',()=>$('firebase-dialog').close());
$('firebase-form').addEventListener('submit',event=>{
  event.preventDefault();
  const config={apiKey:$('firebase-api-key').value.trim(),authDomain:$('firebase-auth-domain').value.trim(),projectId:$('firebase-project-id').value.trim(),appId:$('firebase-app-id').value.trim()};
  try{localStorage.setItem(FIREBASE_CONFIG_KEY,JSON.stringify(config));$('firebase-dialog').close();toast('บันทึก Firebase config ในอุปกรณ์แล้ว');}
  catch{toast('บันทึก config ไม่สำเร็จ');}
});
$('export-backup').addEventListener('click',()=>{
  const backup={format:'pocket-money-backup',version:1,exportedAt:new Date().toISOString(),transactions};
  const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=`pocket-money-backup-${localDate()}.json`;
  document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
  toast('ดาวน์โหลดไฟล์สำรองแล้ว');
});
$('import-backup').addEventListener('click',()=>$('backup-file').click());
$('backup-file').addEventListener('change',async event=>{
  const file=event.target.files[0];if(!file)return;
  try{
    const data=JSON.parse(await file.text());
    const rows=Array.isArray(data)?data:data?.transactions;
    if(!Array.isArray(rows)||!rows.every(isValidTransaction))throw new Error('invalid backup');
    if(!confirm(`กู้คืนข้อมูล ${rows.length} รายการหรือไม่? ข้อมูลปัจจุบันจะถูกแทนที่`))return;
    transactions=rows.map(t=>({id:t.id,type:t.type,title:t.title,amount:Number(t.amount),category:t.category||'อื่น ๆ',date:t.date}));
    persist();render();toast(`กู้คืนข้อมูล ${transactions.length} รายการแล้ว`);
  }catch{toast('ไฟล์ JSON ไม่ถูกต้อง หรืออ่านไฟล์ไม่ได้');}
  finally{event.target.value='';}
});
function applyStyle(style,save=false){
  const original=style==='original';
  $('theme-stylesheet').href=original?'./style-original.css':'./style.css';
  $('style-toggle').textContent=original?'✦':'◐';
  $('style-toggle').setAttribute('aria-label',original?'เปลี่ยนเป็นสไตล์ใหม่':'เปลี่ยนเป็นสไตล์ดั้งเดิม');
  $('style-toggle').setAttribute('aria-pressed',String(original));
  if(save)try{localStorage.setItem(STYLE_KEY,original?'original':'professional');}catch{}
}
$('style-toggle').addEventListener('click',()=>{
  const style=$('theme-stylesheet').getAttribute('href').includes('style-original.css')?'professional':'original';
  applyStyle(style,true);
  toast(style==='original'?'เปลี่ยนเป็นสไตล์ดั้งเดิมแล้ว':'เปลี่ยนเป็นสไตล์ใหม่แล้ว');
});
try{applyStyle(localStorage.getItem(STYLE_KEY)==='original'?'original':'professional');}catch{applyStyle('professional');}
render();
if('serviceWorker' in navigator) window.addEventListener('load',()=>{
  let waitingWorker=null;
  let refreshing=false;
  const updateDialog=$('update-dialog');
  const showUpdate=worker=>{
    if(!navigator.serviceWorker.controller||!worker)return;
    waitingWorker=worker;
    if(!updateDialog.open)updateDialog.showModal();
  };
  const register=async()=>{
    try{
      const registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
      if(registration.waiting)showUpdate(registration.waiting);
      registration.addEventListener('updatefound',()=>{
        const installing=registration.installing;
        if(!installing)return;
        installing.addEventListener('statechange',()=>{
          if(installing.state==='installed'&&navigator.serviceWorker.controller)showUpdate(installing);
        });
      });
      const checkForUpdate=()=>{
        if(navigator.onLine)registration.update().catch(()=>{});
      };
      checkForUpdate();
      window.addEventListener('pageshow',checkForUpdate);
      window.addEventListener('focus',checkForUpdate);
      window.addEventListener('online',checkForUpdate);
      document.addEventListener('visibilitychange',()=>{
        if(document.visibilityState==='visible')checkForUpdate();
      });
      // Home Screen PWAs on iOS may sleep for long periods; check again when resumed
      // and periodically while the app stays open.
      window.setInterval(checkForUpdate,10*60*1000);
    }catch{}
  };
  $('close-update-dialog').addEventListener('click',()=>updateDialog.close());
  $('later-update').addEventListener('click',()=>updateDialog.close());
  $('apply-update').addEventListener('click',()=>{
    if(!waitingWorker)return;
    const applyButton=$('apply-update');
    applyButton.disabled=true;
    applyButton.setAttribute('aria-live','polite');
    applyButton.textContent='กำลังโหลด 5%';
    let progress=5;
    const progressTimer=window.setInterval(()=>{
      progress=Math.min(progress+Math.ceil(Math.random()*9),92);
      applyButton.textContent=`กำลังโหลด ${progress}%`;
    },140);
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(refreshing)return;
      refreshing=true;
      window.clearInterval(progressTimer);
      applyButton.textContent='กำลังโหลด 100%';
      window.setTimeout(()=>window.location.reload(),250);
    },{once:true});
    waitingWorker.postMessage({type:'SKIP_WAITING'});
  });
  navigator.serviceWorker.addEventListener('controllerchange',()=>{refreshing=true;});
  register();
});
