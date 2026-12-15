const STORAGE_KEY = 'pocket-money-transactions-v1';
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
  $('chart').innerHTML = months.map(d=>{
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    const rows = monthTransactions(key);
    const inc=rows.filter(t=>t.type==='income').reduce((s,t)=>s+Number(t.amount),0);
    const exp=rows.filter(t=>t.type==='expense').reduce((s,t)=>s+Number(t.amount),0);
    const height = n => `${Math.min(100,Math.max(n ? 2 : 0,n/30000*100))}%`;
    const label = new Intl.DateTimeFormat('th-TH',{month:'short'}).format(d);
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
    return `<tr><td><div class="row-name"><span class="row-icon">${CATEGORY_ICONS[t.category]||'◦'}</span>${escapeHtml(t.title)}</div></td><td><span class="category-pill">${category}</span></td><td>${date}</td><td class="align-right ${t.type==='income'?'income-text':'expense-text'}">${amount}</td><td><button class="delete-button" data-delete="${escapeHtml(t.id)}" aria-label="ลบ ${escapeHtml(t.title)}">×</button></td></tr>`;
  }).join('');
  $('empty-state').classList.toggle('visible',visible.length===0);
  $('transaction-rows').closest('table').style.display=visible.length?'table':'none';
}

function fillCategories(type, selected){
  $('entry-category').innerHTML=CATEGORIES[type].map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  if(selected && CATEGORIES[type].includes(selected)) $('entry-category').value=selected;
}
function openDialog(){
  $('transaction-form').reset();
  $('entry-date').value=localDate();
  $('entry-type').value='expense';
  document.querySelectorAll('.type-option').forEach(b=>b.classList.toggle('selected',b.dataset.type==='expense'));
  fillCategories('expense');
  $('transaction-dialog').showModal();
  setTimeout(()=>$('entry-title').focus(),50);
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
  transactions.push({id:crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random()}`,type:$('entry-type').value,title:$('entry-title').value.trim(),amount,category:$('entry-category').value,date:$('entry-date').value});
  persist();$('transaction-dialog').close();$('month-filter').value=$('entry-date').value.slice(0,7);render();toast('บันทึกรายการแล้ว');
});
$('transaction-rows').addEventListener('click',event=>{
  const button=event.target.closest('[data-delete]');if(!button)return;
  transactions=transactions.filter(t=>t.id!==button.dataset.delete);persist();render();toast('ลบรายการแล้ว');
});
$('profile-button').addEventListener('click',()=>toast('ข้อมูลบันทึกอยู่ในอุปกรณ์นี้'));
render();
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
