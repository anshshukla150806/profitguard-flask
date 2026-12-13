const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=n=>'₹'+(Math.round(n*100)/100).toLocaleString('en-IN');
const P=n=>(n<0?'−':'')+R(Math.abs(n));
const day=d=>{d=new Date(d);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const today=()=>day(new Date());
let mem={};
const store={get(k){try{const v=localStorage.getItem(k);if(v!==null)return JSON.parse(v)}catch(e){}return mem[k]??null},
set(k,v){mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

function seed(){
 const products=[
 {id:1,name:'Pen',cost:2,price:5,qty:100,min:20},{id:2,name:'Notebook',cost:25,price:40,qty:30,min:10},
 {id:3,name:'Pencil',cost:3,price:5,qty:60,min:20},{id:4,name:'Eraser',cost:2,price:4,qty:8,min:10},
 {id:5,name:'Rice 1 kg',cost:48,price:60,qty:25,min:10},{id:6,name:'Biscuits',cost:8,price:10,qty:40,min:15}];
 const sales=[];let id=1;
 for(let i=6;i>=1;i--){const d=new Date();d.setDate(d.getDate()-i);d.setHours(11+i%5,15);
  for(let k=0;k<2+i%3;k++){const a=products[(i+k)%6],b=products[(i*2+k+1)%6],qa=1+(k+i)%3,qb=1+k%2;
   const items=[a,b].map((p,j)=>({pid:p.id,name:p.name,qty:j?qb:qa,price:p.price,cost:p.cost}));
   const sub=items.reduce((s,x)=>s+x.qty*x.price,0),disc=k%3==0?Math.round(sub*.05):0,total=sub-disc;
   sales.push({id:id++,date:d.toISOString(),items,sub,disc,total,profit:total-items.reduce((s,x)=>s+x.qty*x.cost,0)})}}
 const ad=n=>{const x=new Date();x.setDate(x.getDate()+n);return day(x)};
 products.forEach(p=>p.batches=[{q:p.qty,exp:''}]);
 products[4].batches=[{q:25,exp:ad(120)}];products[5].batches=[{q:5,exp:ad(-3)},{q:12,exp:ad(9)},{q:23,exp:ad(90)}];
 products.forEach(sync);products.forEach((p,i)=>p.barcode='89010'+(i+1));
 const parties=[{id:1,kind:'customer',name:'Ravi Kumar',phone:'9876543210'},{id:2,kind:'customer',name:'Suresh',phone:'9123456780'},{id:3,kind:'supplier',name:'Sharma Traders',phone:'9000000001'}];
 const E=(id,pid,type,amount,date,due,mode,note)=>({id,pid,type,amount,date,due,note:note||'',mode,saleId:null});
 const entries=[E(1,1,'due',1000,ad(-20),ad(-5),'credit','Groceries'),E(2,1,'paid',200,ad(-3),'','cash'),E(3,2,'due',450,ad(-2),ad(2),'credit'),E(4,3,'due',3000,ad(-10),ad(4),'credit','Stationery stock')];
 const expenses=[{id:1,date:ad(-2),note:'Electricity bill',amount:650,mode:'upi'},{id:2,date:ad(-1),note:'Helper salary',amount:300,mode:'cash'}];
 return{products,sales,losses:[],parties,entries,expenses,settings:{shop:'Profit Guider Store',upi:'',phone:'',addr:'',gstin:'',gst:5}};
}
const expired=b=>b.exp&&b.exp<today();
const dleft=e=>Math.round((new Date(e)-new Date(today()))/864e5);
function sync(p){p.qty=Math.round(p.batches.filter(b=>!expired(b)).reduce((s,b)=>s+b.q,0)*1000)/1000}
const expQ=p=>p.batches.filter(expired).reduce((s,b)=>s+b.q,0);
function nearest(p){const b=p.batches.filter(b=>b.exp&&!expired(b)&&b.q>0).sort((a,c)=>a.exp<c.exp?-1:1)[0];return b?{q:b.q,exp:b.exp,d:dleft(b.exp)}:null}
const nearTxt=p=>{const n=nearest(p);return n&&n.d<=15?' · exp '+n.d+'d':''};
function deduct(p,n){const bs=p.batches.filter(b=>!expired(b)).sort((a,c)=>(a.exp||'9999')<(c.exp||'9999')?-1:1);for(const b of bs){const t=Math.min(b.q,n);b.q=Math.round((b.q-t)*1000)/1000;n=Math.round((n-t)*1000)/1000;if(n<=0)break}p.batches=p.batches.filter(b=>b.q>0);sync(p)}
function writeOff(id){const p=S.products.find(x=>x.id===id);p.batches.filter(expired).forEach(b=>S.losses.push({date:new Date().toISOString(),name:p.name,qty:b.q,cost:p.cost,reason:'Expired'}));p.batches=p.batches.filter(b=>!expired(b));sync(p);save()}
function expAlerts(){const a=[];S.products.forEach(p=>{const e=expQ(p);if(e)a.push(p.name+': '+e+' expired. Write it off in Stock.');const n=nearest(p);if(n&&n.d<=15)a.push(p.name+': '+n.q+' expire in '+n.d+' day'+(n.d==1?'':'s')+'. Sell first or offer a discount.')});return a}
function expCell(p){const n=nearest(p),e=expQ(p);return(n?`<span class="${n.d<=15?'neg':''}">${n.q} by ${new Date(n.exp).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'2-digit'})}</span>`:'—')+(e?` <span class="neg">${e} expired</span> <button class="btn bad sm" data-wo="${p.id}">Write off</button>`:'')}
function forecast(){const k=new Date();k.setDate(k.getDate()-7);const cut=day(k),sold={};S.sales.filter(s=>day(s.date)>=cut).forEach(s=>s.items.forEach(i=>sold[i.pid]=(sold[i.pid]||0)+i.qty));
 return S.products.map(p=>{const d=sold[p.id]||0;return{p,d,o:Math.max(0,d+p.min-p.qty)}}).filter(f=>f.o>0)}
function slow(){const c=new Date();c.setDate(c.getDate()-30);const k=day(c),sold=new Set();S.sales.filter(s=>day(s.date)>=k).forEach(s=>s.items.forEach(i=>sold.add(i.pid)));const l=S.products.filter(p=>p.qty>0&&!sold.has(p.id));
 return `<div class="card"><h3>Not selling (last 30 days)</h3>${l.length?l.map(p=>`<div class="tot"><span>${esc(p.name)}</span><span>${p.qty} in stock · ${R(p.qty*p.cost)} tied up</span></div>`).join('')+'<p style="color:var(--mute);font-size:14px">Try a discount, or skip reordering these.</p>':'<p class="empty">Everything is selling.</p>'}</div>`}
let S={products:[],sales:[],losses:[]};
const addDays=n=>{const x=new Date();x.setDate(x.getDate()+n);return day(x)};
let ui={user:null,tab:'home',cart:[],dtype:'pct',dval:'',rep:'sales',per:'day',pd:today(),pm:today().slice(0,7),edit:null,mode:'cash',cust:'',due:addDays(15),nn:'',np:'',mp:'cust',cd:today()};
const api=async(u,o)=>{const r=await fetch(u,o===undefined?undefined:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)});if(!r.ok)throw new Error(r.status);return r.json()};
let saving=Promise.resolve();
const save=()=>{saving=saving.then(()=>api('/api/state',S)).catch(()=>toast('Could not save. Is the server running?'))};
function norm(){S.parties=S.parties||[];S.entries=S.entries||[];S.expenses=S.expenses||[];S.settings={shop:'My Shop',upi:'',phone:'',addr:'',gstin:'',gst:0,...(S.settings||{})};S.losses=S.losses||[];S.products.forEach(p=>{if(!p.batches)p.batches=[{q:p.qty,exp:''}];sync(p)})}
async function loadState(){const r=await api('/api/state');S=r.seeded?r:seed();norm();if(!r.seeded)save()}
async function init(){try{const m=await api('/api/me');if(m.user){ui.user=m.user;ui.role=m.role;await loadState()}}catch(e){ui.down=e instanceof TypeError}render()}
function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2200)}
const low=()=>S.products.filter(p=>p.qty<=p.min);
const sumS=l=>({n:l.length,rev:l.reduce((s,x)=>s+x.total,0),disc:l.reduce((s,x)=>s+x.disc,0),profit:l.reduce((s,x)=>s+x.profit,0)});

function login(){
 $('#app').innerHTML=`<div class="login"><h1 style="color:var(--pri);font-size:32px">Profit Guider</h1><p style="color:var(--mute)">Your shop, without the notebook.</p>
 <div class="card"><label>Username</label><input id="u" value="owner" autocomplete="username"><label style="margin-top:8px">PIN</label><input id="p" type="password" inputmode="numeric" placeholder="1234" autocomplete="current-password">
 <p id="err" class="neg" style="margin:6px 0">${ui.down?'⚠ Cannot reach the server. Start it with: python app.py, then refresh this page.':''}</p><button class="btn" style="width:100%" id="go">Open my shop</button>
 <p style="font-size:13px;color:var(--mute);margin:10px 0 0">Default login: owner / 1234</p></div></div>`;
 const go=async()=>{try{const m=await api('/api/login',{username:$('#u').value.trim(),pin:$('#p').value});ui.user=m.user;ui.role=m.role;await loadState();render()}catch(e){$('#err').textContent=e instanceof TypeError?'⚠ Cannot reach the server. Start it with: python app.py':'Wrong username or PIN.'}};
 $('#go').onclick=go;$('#p').onkeydown=e=>{if(e.key==='Enter')go()};
}

function render(){
 if(!ui.user)return login();
 const own=ui.role!=='cashier';if(!own)ui.tab='bill';const tabs=own?[['home','Home'],['bill','Billing'],['stock','Stock'],['money','Money'],['rep','Reports'],['smart','Smart ✨']]:[['bill','Billing']];
 $('#app').innerHTML=`<div class="wrap"><div class="top"><div><h1>Profit Guider</h1><small>${new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}</small></div>
 <div style="display:flex;gap:6px">${own?'<button class="btn alt sm" id="bk">Backup</button><button class="btn alt sm" id="cv">Export CSV</button><button class="btn alt sm" id="rs" title="Reset demo data">Reset demo</button>':''}<button class="btn alt sm" onclick="pinModal()">Change PIN</button><button class="btn alt sm" id="lo">Log out</button></div></div>
 <nav>${tabs.map(t=>`<button class="${ui.tab===t[0]?'on':''}" data-t="${t[0]}">${t[1]}${t[0]==='stock'&&low().length?' ('+low().length+')':''}</button>`).join('')}</nav>
 <div id="view"></div></div>`;
 document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{ui.tab=b.dataset.t;render()});
 $('#lo').onclick=async()=>{try{await api('/api/logout',{})}catch(e){}ui.user=null;ui.role=null;ui.tab='home';S={products:[],sales:[],losses:[]};render()};
 const dl=(name,text,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'text/plain'}));a.download=name;a.click()};
 if($('#bk'))$('#bk').onclick=()=>{dl('profit-guider-backup-'+today()+'.json',JSON.stringify(S,null,1),'application/json');toast('Backup downloaded')};
 if($('#cv'))$('#cv').onclick=()=>{const q=v=>'"'+String(v).replace(/"/g,'""')+'"';const t='Bill,Date,Payment,Items,Discount,Total,Profit\n'+S.sales.map(s=>[s.id,day(s.date),s.mode||'cash',s.items.map(i=>i.name+' x'+i.qty).join('; '),s.disc,s.total,s.profit].map(q).join(',')).join('\n')+'\n\nProduct,Cost,Price,In stock,Alert level\n'+S.products.map(p=>[p.name,p.cost,p.price,p.qty,p.min].map(q).join(',')).join('\n');dl('profit-guider-report-'+today()+'.csv','\ufeff'+t,'text/csv');toast('CSV downloaded')};
 if($('#rs'))$('#rs').onclick=()=>{S=seed();save();ui.cart=[];toast('Demo data restored');render()};
 ({home,bill,stock,money,rep,smart})[ui.tab]();
}
function smart(){
 const dd=n=>{const x=new Date();x.setDate(x.getDate()-n);return day(x)},l=low(),ea=expAlerts();
 const dsc=S.products.map(p=>({p,n:nearest(p)})).filter(x=>x.n&&x.n.d<=15&&x.p.price>x.p.cost).map(x=>{const mx=(1-x.p.cost/x.p.price)*100,sg=Math.floor(Math.min(mx,10+(15-x.n.d)*2));return{...x,sg,np:Math.round(x.p.price*(1-sg/100)*100)/100}});
 const pr={};S.sales.forEach(s=>s.items.forEach(i=>{pr[i.name]=(pr[i.name]||0)+(i.price-i.cost)*i.qty}));
 const ab=Object.entries(pr).sort((a,b)=>b[1]-a[1]),tt=ab.reduce((s,x)=>s+x[1],0)||1;let c=0;const abc=ab.map(([n,v])=>{const g=c/tt<.7?'A':c/tt<.9?'B':'C';c+=v;return[n,v,g]});
 const wd=[0,0,0,0,0,0,0],wn=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];S.sales.forEach(s=>wd[new Date(s.date).getDay()]+=s.total);const wm=Math.max(...wd,1),best=wd.indexOf(Math.max(...wd));
 const s30=S.sales.filter(s=>day(s.date)>=dd(30)),rev=s30.reduce((a,s)=>a+s.total,0),pf=s30.reduce((a,s)=>a+s.profit,0),mg=rev?pf/rev:0;
 const ex=S.expenses.filter(x=>x.date>=dd(30)).reduce((a,x)=>a+x.amount,0)/30,be=mg>0?ex/mg:0,td=sumS(S.sales.filter(s=>day(s.date)===today())).rev;
 const cu={};S.sales.forEach(s=>{if(s.pid)cu[s.pid]=(cu[s.pid]||0)+s.total});const top=Object.entries(cu).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,v])=>[(S.parties.find(p=>p.id==id)||{name:'Customer'}).name,v]);
 const todo=[l.length&&'Reorder '+l.length+' low-stock item(s): '+l.slice(0,3).map(p=>p.name).join(', '),ea.length&&ea.length+' expiry alert(s) need action',dsc.length&&'Discount '+dsc.length+' near-expiry item(s) today'].filter(Boolean);
 $('#view').innerHTML=`<div class="card"><h3>Today's to-do</h3>${todo.length?todo.map(t=>`<div class="alert">${esc(t)}</div>`).join(''):'<p class="empty">All clear. Nothing urgent.</p>'}</div>
 <div class="card"><h3>Smart discount for expiring stock</h3><p style="color:var(--mute);font-size:14px;margin:4px 0">Biggest discount that still never sells below cost.</p>${dsc.length?`<div class="tw"><table><tr><th>Item</th><th class="n">Days left</th><th class="n">Discount</th><th class="n">Sell at</th></tr>${dsc.map(x=>`<tr><td>${esc(x.p.name)}</td><td class="n">${x.n.d}</td><td class="n">${x.sg}%</td><td class="n">${R(x.np)}</td></tr>`).join('')}</table></div>`:'<p class="empty">Nothing expiring soon.</p>'}</div>
 <div class="card"><h3>Break-even today</h3><div class="tot"><span>Sales needed per day to cover expenses</span><b>${be?R(be):'Add expenses'}</b></div><div class="tot"><span>Sold today</span><b class="${be&&td>=be?'pos':'neg'}">${R(td)}</b></div></div>
 <div class="card"><h3>Busiest day: ${rev?wn[best]:'-'}</h3><div class="bars">${wd.map((v,i)=>`<div class="bar"><i style="height:${v/wm*100}%"></i>${wn[i]}</div>`).join('')}</div></div>
 <div class="grid g2"><div class="card"><h3>ABC analysis (by profit)</h3>${abc.length?`<div class="tw"><table>${abc.map(a=>`<tr><td>${esc(a[0])}</td><td class="n">${R(a[1])}</td><td class="n"><b>${a[2]}</b></td></tr>`).join('')}</table></div><p style="color:var(--mute);font-size:14px">A = earns 70% of profit. Never run out of these.</p>`:'<p class="empty">Make some sales first.</p>'}</div>
 <div class="card"><h3>Top customers</h3>${top.length?top.map(t=>`<div class="tot"><span>${esc(t[0])}</span><b>${R(t[1])}</b></div>`).join(''):'<p class="empty">Bill to a named customer to see them here.</p>'}</div></div>`}

function home(){
 const ts=S.sales.filter(s=>day(s.date)===today()),t=sumS(ts),l=low(),ex=expAlerts(),fc=forecast(),cs=ledgerTotals('customer'),ss=ledgerTotals('supplier'),ma=moneyAlerts();
 const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const k=day(d);return{k,l:d.toLocaleDateString('en-IN',{weekday:'short'}),v:sumS(S.sales.filter(s=>day(s.date)===k)).rev}});
 const mx=Math.max(1,...days.map(d=>d.v));
 const top={};S.sales.filter(s=>day(s.date)>=days[0].k).forEach(s=>s.items.forEach(i=>top[i.name]=(top[i.name]||0)+i.qty));
 const best=Object.entries(top).sort((a,b)=>b[1]-a[1]).slice(0,3);
 $('#view').innerHTML=`<div class="card hello">${ts.length?`Today you made <b class="${t.profit<0?'neg':''}">${P(t.profit)}</b> ${t.profit<0?'loss':'profit'} from ${t.n} bill${t.n>1?'s':''}. ${t.profit>=0?'Nice work!':'Check your prices.'}`:'No sales yet today. Tap Billing when your first customer arrives.'}</div>
 <div class="grid g4"><div class="stat"><span>Today's sales</span><b>${R(t.rev)}</b></div><div class="stat"><span>Today's profit</span><b class="${t.profit<0?'neg':''}">${P(t.profit)}</b></div>
 <div class="stat"><span>Discount given</span><b>${R(t.disc)}</b></div><div class="stat"><span>Items low in stock</span><b>${l.length}</b></div><div class="stat"><span>Expiry loss (this month)</span><b>${R(S.losses.filter(x=>day(x.date).slice(0,7)===today().slice(0,7)).reduce((s,x)=>s+x.qty*x.cost,0))}</b></div></div>
 <div class="card"><h3>Money to collect &amp; pay</h3><div class="grid g4"><div class="stat"><span>Customers owe you</span><b>${R(cs.tot)}</b></div><div class="stat"><span>Overdue</span><b class="${cs.over?'neg':''}">${R(cs.over)}</b></div><div class="stat"><span>You owe suppliers</span><b>${R(ss.tot)}</b></div></div>${ma.map(t=>`<div class="alert">${esc(t)}</div>`).join('')}</div>
 <div class="grid g2"><div class="card"><h3>Last 7 days sales</h3><div class="bars">${days.map(d=>`<div class="bar" title="${R(d.v)}">${d.v?Math.round(d.v):''}<i style="height:${d.v/mx*85}%"></i>${d.l}</div>`).join('')}</div></div>
 <div class="card"><h3>Expiry watch</h3>${ex.length?ex.map(t=>`<div class="alert">${esc(t)}</div>`).join(''):'<p class="empty">Nothing is close to expiring.</p>'}<h3 style="margin-top:12px">Predicted demand &amp; reorder</h3><button class="btn sm" onclick="reorderModal()" style="margin-bottom:6px">Message supplier</button>${fc.length?fc.map(f=>`<div class="alert">${esc(f.p.name)}: about ${f.d} expected to sell next week, ${f.p.qty} in stock. Order ${f.o} more.</div>`).join(''):'<p class="empty">Stock covers next week\'s predicted demand.</p>'}
 ${profitBars()}<h3 style="margin-top:12px">Best sellers this week</h3>${best.length?best.map(b=>`<div class="tot"><span>${esc(b[0])}</span><b>${b[1]} sold</b></div>`).join(''):'<p class="empty">No data yet.</p>'}</div></div>`;
}

function bill(){
 const c=ui.cart,sub=c.reduce((s,x)=>s+x.qty*x.price,0),cost=c.reduce((s,x)=>s+x.qty*x.cost,0);
 let d=Math.max(0,parseFloat(ui.dval)||0);d=ui.dtype==='pct'?sub*Math.min(d,100)/100:Math.min(d,sub);
 const tot=sub-d,pr=tot-cost;
 $('#view').innerHTML=`<div class="grid g2"><div class="card"><h3>Tap items, or scan a barcode / type a name</h3><input id="sq" placeholder="Scan barcode or search, press Enter" value="${esc(ui.q||'')}" autocomplete="off">
 <div class="tiles">${S.products.filter(p=>!ui.q||p.name.toLowerCase().includes(ui.q.toLowerCase())||p.barcode===ui.q).map(p=>`<button class="tile" data-a="${p.id}" ${p.qty<=0?'disabled':''}><b>${esc(p.name)}</b><span>${R(p.price)} · ${p.qty} left${nearTxt(p)}</span></button>`).join('')}</div></div>
 <div class="card"><h3>Current bill</h3>${c.length?`<div class="tw"><table><tr><th>Item</th><th>Qty</th><th class="n">Price</th><th class="n">Total</th><th></th></tr>
 ${c.map((x,i)=>`<tr><td>${esc(x.name)}</td><td><span class="qty"><button data-m="${i}" aria-label="Less">−</button><input type="number" step="any" min="0" data-q="${i}" value="${x.qty}" style="width:72px;padding:6px"><button data-p="${i}" aria-label="More">+</button></span></td><td class="n">${R(x.price)}</td><td class="n">${R(x.qty*x.price)}</td><td><button class="btn bad sm" data-r="${i}" aria-label="Remove">✕</button></td></tr>`).join('')}</table></div>
 <div class="row" style="margin:10px 0"><div><label>Discount type</label><select id="dt"><option value="pct" ${ui.dtype==='pct'?'selected':''}>Percentage (%)</option><option value="amt" ${ui.dtype==='amt'?'selected':''}>Fixed amount (₹)</option></select></div>
 <div><label>Discount</label><input id="dv" type="number" min="0" inputmode="decimal" value="${esc(ui.dval)}" placeholder="0"></div></div>
 <div class="seg">${[['cash','Cash'],['upi','UPI'],['credit','Credit (Udhaar)']].map(m=>`<button data-pm="${m[0]}" class="${ui.mode===m[0]?'on':''}">${m[1]}</button>`).join('')}</div>
 ${ui.mode==='credit'?`<div class="row"><div><label>Customer</label><select id="cu"><option value="">Select…</option>${S.parties.filter(p=>p.kind==='customer').map(p=>`<option value="${p.id}" ${ui.cust==p.id?'selected':''}>${esc(p.name)}</option>`).join('')}<option value="new" ${ui.cust==='new'?'selected':''}>+ New customer</option></select></div><div><label>Pay by (due date)</label><input type="date" id="du" value="${ui.due}"></div></div>${ui.cust==='new'?`<div class="row"><div><label>Name</label><input id="nn" value="${esc(ui.nn)}"></div><div><label>Phone</label><input id="np" inputmode="tel" value="${esc(ui.np)}"></div></div>`:''}`:''}
 <div class="tot"><span>Subtotal</span><span>${R(sub)}</span></div><div class="tot"><span>Discount</span><span>− ${R(d)}</span></div>
 <div class="tot big"><span>Total</span><span>${R(tot)}</span></div>${ui.role==='cashier'?'':`<div class="tot" style="color:var(--mute)"><span>Profit on this bill</span><span class="${pr<0?'neg':'pos'}">${P(pr)}</span></div>`}
 ${pr<0?'<div class="alert">This discount makes the bill a loss.</div>':''}
 ${c.filter(x=>{const n=nearest(S.products.find(p=>p.id===x.pid));return n&&n.d<=7}).map(x=>`<div class="alert">${esc(x.name)} is close to expiry. A discount can help sell it.</div>`).join('')}
 <div class="row" style="margin-top:10px"><button class="btn" id="gen">Generate bill</button><button class="btn alt" id="clr">Clear</button></div>`:'<p class="empty">The bill is empty. Tap an item on the left.</p>'}</div></div>`;
 document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>add(+b.dataset.a));
 const sq=$('#sq');sq.oninput=e=>{ui.q=e.target.value;bill();const s=$('#sq');s.focus();s.setSelectionRange(1e3,1e3)};
 sq.onkeydown=e=>{if(e.key!=='Enter')return;const v=sq.value.trim().toLowerCase();if(!v)return;const hit=S.products.find(p=>p.barcode&&p.barcode.toLowerCase()===v)||S.products.find(p=>p.name.toLowerCase().includes(v));if(!hit)return toast('No product found');ui.q='';add(hit.id);$('#sq').focus()};
 document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>add(c[+b.dataset.p].pid));
 document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const x=c[+b.dataset.m];x.qty=Math.round((x.qty-1)*1000)/1000;if(x.qty<=0)c.splice(+b.dataset.m,1);bill()});
 document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{c.splice(+b.dataset.r,1);bill()});
 document.querySelectorAll('[data-q]').forEach(b=>b.onchange=()=>{const x=c[+b.dataset.q],p=S.products.find(q=>q.id===x.pid);let v=parseFloat(b.value);if(!(v>0))v=x.qty;if(v>p.qty){toast('Only '+p.qty+' '+p.name+' in stock');v=p.qty}x.qty=Math.round(v*1000)/1000;bill()});
 if(c.length){$('#dt').onchange=e=>{ui.dtype=e.target.value;bill()};
  document.querySelectorAll('[data-pm]').forEach(b=>b.onclick=()=>{ui.dval=$('#dv').value;ui.mode=b.dataset.pm;bill()});
  if($('#cu'))$('#cu').onchange=e=>{ui.dval=$('#dv').value;ui.cust=e.target.value;bill()};
  if($('#du'))$('#du').onchange=e=>{ui.due=e.target.value||addDays(15)};
  if($('#nn')){$('#nn').oninput=e=>ui.nn=e.target.value;$('#np').oninput=e=>ui.np=e.target.value}
  $('#dv').onchange=e=>{ui.dval=e.target.value;bill()};$('#clr').onclick=()=>{ui.cart=[];ui.dval='';bill()};
  $('#gen').onclick=()=>{ui.dval=$('#dv').value;checkout()}}
}
function add(id){const p=S.products.find(x=>x.id===id),x=ui.cart.find(i=>i.pid===id);
 if((x?x.qty:0)+1>p.qty)return toast('Only '+p.qty+' '+p.name+' in stock');
 x?x.qty++:ui.cart.push({pid:id,name:p.name,qty:1,price:p.price,cost:p.cost});bill()}
function checkout(){
 const c=ui.cart;for(const x of c){const p=S.products.find(q=>q.id===x.pid);if(!p||x.qty>p.qty)return toast('Not enough '+x.name+' in stock')}
 const sub=Math.round(c.reduce((s,x)=>s+x.qty*x.price,0)*100)/100;let d=Math.max(0,parseFloat(ui.dval)||0);d=ui.dtype==='pct'?sub*Math.min(d,100)/100:Math.min(d,sub);d=Math.round(d*100)/100;
 const total=Math.round((sub-d)*100)/100,profit=Math.round((total-c.reduce((s,x)=>s+x.qty*x.cost,0))*100)/100;
 let pid=null;
 if(ui.mode==='credit'){if(ui.cust==='new'){const n=ui.nn.trim();if(!n)return toast('Enter the customer name');pid=nid(S.parties);S.parties.push({id:pid,kind:'customer',name:n,phone:ui.np.replace(/\D/g,'')})}else if(ui.cust){pid=+ui.cust;const cp=S.parties.find(p=>p.id===pid),st=pstat(cp);if(st.over>0)return toast(cp.name+' has '+R(st.over)+' overdue. Credit is blocked until it is paid.');if(cp.limit>0&&st.bal+total>cp.limit)return toast('Credit limit '+R(cp.limit)+' would be crossed (already owes '+R(st.bal)+')')}else return toast('Select a customer for credit')}
 const sale={id:Math.max(0,...S.sales.map(s=>s.id))+1,date:new Date().toISOString(),items:c.map(x=>({...x})),sub,disc:d,total,profit,mode:ui.mode,pid};
 c.forEach(x=>deduct(S.products.find(q=>q.id===x.pid),x.qty));S.sales.push(sale);if(pid)S.entries.push({id:nid(S.entries),pid,type:'due',amount:total,date:today(),due:ui.due||addDays(15),note:'Bill #'+sale.id,mode:'credit',saleId:sale.id});save();
 ui.cart=[];ui.dval='';ui.mode='cash';ui.cust='';ui.nn='';ui.np='';ui.due=addDays(15);receipt(sale);bill();
}
function receipt(s){
 const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<div class="bill"><h3 style="text-align:center">${esc(S.settings.shop||'Profit Guider')}</h3>${S.settings.addr||S.settings.phone?`<div style="text-align:center;font-size:12px">${esc(S.settings.addr||'')} ${S.settings.phone?'Ph: '+esc(S.settings.phone):''}</div>`:''}${S.settings.gstin?`<div style="text-align:center;font-size:12px">GSTIN: ${esc(S.settings.gstin)}</div>`:''}<div style="text-align:center">Bill #${s.id} · ${new Date(s.date).toLocaleString('en-IN')}</div><hr>
 <table><tr><th>Item</th><th>Qty</th><th class="n">Price</th><th class="n">Amt</th></tr>${s.items.map(i=>`<tr><td>${esc(i.name)}</td><td>${i.qty}</td><td class="n">${R(i.price)}</td><td class="n">${R(i.qty*i.price)}</td></tr>`).join('')}</table><hr>
 <div class="tot"><span>Subtotal</span><span>${R(s.sub)}</span></div><div class="tot"><span>Discount</span><span>− ${R(s.disc)}</span></div><div class="tot big"><span>TOTAL</span><span>${R(s.total)}</span></div>
 ${S.settings.gst>0?`<div class="tot"><span>Includes GST @${S.settings.gst}%</span><span>${R(s.total*S.settings.gst/(100+S.settings.gst))}</span></div>`:''}<p style="text-align:center">Payment: ${(s.mode||'cash').toUpperCase()}${s.mode==='credit'?' (udhaar)':''}</p><p style="text-align:center">Thank you! Visit again.</p><input id="wp" inputmode="tel" placeholder="Customer phone (optional)" value="${esc(((S.parties.find(p=>p.id===s.pid)||{}).phone)||'')}" style="margin:6px 0;font-family:Hind,sans-serif"><div class="row" style="font-family:Hind,sans-serif"><button class="btn" id="pr">Print</button><button class="btn alt" id="ws">WhatsApp</button><button class="btn alt" id="cl">Close</button></div></div>`;
 document.body.appendChild(m);$('#cl').onclick=()=>m.remove();$('#pr').onclick=()=>window.print();
 $('#ws').onclick=()=>{const ph=$('#wp').value.replace(/\D/g,'');const t='Bill #'+s.id+' - '+(S.settings.shop||'Shop')+'\n'+s.items.map(i=>i.name+' x'+i.qty+' = '+R(i.qty*i.price)).join('\n')+'\nDiscount: '+R(s.disc)+'\nTotal: '+R(s.total)+' ('+(s.mode||'cash').toUpperCase()+')\nThank you!';window.open('https://wa.me/'+(ph.length===10?'91'+ph:ph)+'?text='+encodeURIComponent(t),'_blank')};
}

function stock(){
 const e=ui.edit,p=e&&e!=='new'?S.products.find(x=>x.id===e):null;
 $('#view').innerHTML=`${expAlerts().map(t=>`<div class="alert">${esc(t)}</div>`).join('')}${low().map(p=>`<div class="alert">Low stock: ${esc(p.name)} has ${p.qty} left (alert level ${p.min}).</div>`).join('')}
 <div class="card"><div class="row" style="justify-content:space-between"><h3 style="flex:2">Your products</h3><button class="btn alt sm" id="cnt" style="flex:0 0 auto">Count stock</button><button class="btn sm" id="new" style="flex:0 0 auto">+ Add product</button></div>
 ${e?`<form id="f" class="card" style="background:var(--bg)"><div class="row"><div style="flex:2 1 160px"><label>Product name</label><input name="name" required value="${p?esc(p.name):''}"></div><div><label>Barcode (optional)</label><input name="barcode" value="${p?esc(p.barcode||''):''}"></div>
 <div><label>Cost price ₹</label><input name="cost" type="number" step="0.01" min="0" required value="${p?p.cost:''}"></div><div><label>Selling price ₹</label><input name="price" type="number" step="0.01" min="0" required value="${p?p.price:''}"></div>
 ${p?'':'<div><label>Stock quantity</label><input name="qty" type="number" step="any" min="0" required></div><div><label>Expiry date (optional)</label><input name="exp" type="date"></div>'}<div><label>Low-stock alert at</label><input name="min" type="number" min="0" required value="${p?p.min:5}"></div></div>
 <div class="row" style="margin-top:8px"><button class="btn">Save product</button><button type="button" class="btn alt" id="cx">Cancel</button></div></form>`:''}
 ${S.products.length?`<div class="tw"><table><tr><th>Product</th><th class="n">Cost</th><th class="n">Price</th><th class="n">Margin</th><th class="n">Stock</th><th>Expiry</th><th>Add stock</th><th></th></tr>
 ${S.products.map(p=>`<tr><td>${esc(p.name)}${p.qty<=p.min?' <span class="neg">●</span>':''}</td><td class="n">${R(p.cost)}</td><td class="n">${R(p.price)}</td><td class="n ${p.price<p.cost?'neg':'pos'}">${P(p.price-p.cost)}</td><td class="n"><b>${p.qty}</b></td><td>${expCell(p)}</td>
 <td><span class="qty"><input type="number" step="any" min="0" style="width:70px;padding:6px" id="rq${p.id}" placeholder="qty"><input type="date" id="rd${p.id}" style="width:135px;padding:6px" title="Expiry date (optional)"><button data-rs="${p.id}" aria-label="Add stock">+</button></span></td>
 <td style="white-space:nowrap"><button class="btn alt sm" data-e="${p.id}">Edit</button> <button class="btn bad sm" data-d="${p.id}" aria-label="Delete">✕</button></td></tr>`).join('')}</table></div>`:'<p class="empty">No products yet. Add your first product above.</p>'}</div>`;
 $('#new').onclick=()=>{ui.edit='new';stock()};
 $('#cnt').onclick=countModal;
 if(e){$('#cx').onclick=()=>{ui.edit=null;stock()};$('#f').onsubmit=ev=>{ev.preventDefault();const f=new FormData(ev.target),o={name:f.get('name').trim(),cost:+f.get('cost'),price:+f.get('price'),min:Math.floor(+f.get('min')),barcode:(f.get('barcode')||'').trim()};
  if(p)Object.assign(p,o);else{const np={id:Math.max(0,...S.products.map(x=>x.id))+1,...o,qty:0,batches:[{q:parseFloat(f.get('qty')),exp:f.get('exp')||''}]};sync(np);S.products.push(np)}save();ui.edit=null;toast('Product saved');render()}}
 document.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{ui.edit=+b.dataset.e;stock();window.scrollTo(0,0)});
 document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{if(b.dataset.c){S.products=S.products.filter(x=>x.id!==+b.dataset.d);save();render()}else{b.dataset.c=1;b.textContent='Sure?'}});
 document.querySelectorAll('[data-rs]').forEach(b=>b.onclick=()=>{const q=parseFloat($('#rq'+b.dataset.rs).value);if(!(q>0))return toast('Enter a quantity first');const pp=S.products.find(x=>x.id===+b.dataset.rs);pp.batches.push({q,exp:$('#rd'+b.dataset.rs).value||''});sync(pp);save();toast('Stock added');render()});
 document.querySelectorAll('[data-wo]').forEach(b=>b.onclick=()=>{writeOff(+b.dataset.wo);toast('Expired stock written off');render()});
}

function rep(){
 const seg=(k,opts)=>`<div class="seg">${opts.map(o=>`<button class="${ui[k]===o[0]?'on':''}" data-k="${k}" data-v="${o[0]}">${o[1]}</button>`).join('')}</div>`;
 let h=seg('rep',[['sales','Sales summary'],['pl','Profit & loss'],['stk','Stock report']]);
 if(ui.rep==='stk'){
  const v=S.products.reduce((s,p)=>s+p.qty*p.cost,0),rv=S.products.reduce((s,p)=>s+p.qty*p.price,0);
  h+=`<div class="grid g4"><div class="stat"><span>Products</span><b>${S.products.length}</b></div><div class="stat"><span>Stock value (cost)</span><b>${R(v)}</b></div><div class="stat"><span>Stock value (selling)</span><b>${R(rv)}</b></div></div>
  <div class="card tw"><table><tr><th>Product</th><th class="n">In stock</th><th class="n">Alert at</th><th class="n">Expired</th><th>Status</th><th class="n">Value</th></tr>${S.products.map(p=>`<tr><td>${esc(p.name)}</td><td class="n">${p.qty}</td><td class="n">${p.min}</td><td class="n ${expQ(p)?'neg':''}">${expQ(p)}</td><td class="${p.qty<=p.min?'neg':'pos'}">${p.qty<=0?'Out of stock':p.qty<=p.min?'Low':'OK'}</td><td class="n">${R(p.qty*p.cost)}</td></tr>`).join('')}</table></div>`+slow();
 }else{
  h+=seg('per',[['day','Daily'],['month','Monthly']])+`<div style="max-width:220px;margin-bottom:8px">${ui.per==='day'?`<input type="date" id="pd" value="${ui.pd}">`:`<input type="month" id="pm" value="${ui.pm}">`}</div>`;
  const pf=s=>ui.per==='day'?day(s.date)===ui.pd:day(s.date).slice(0,7)===ui.pm,l=S.sales.filter(pf),t=sumS(l),wl=S.losses.filter(pf),lo=wl.reduce((s,x)=>s+x.qty*x.cost,0),xp=S.expenses.filter(pf).reduce((s,x)=>s+x.amount,0),net=t.profit-lo-xp;
  if(ui.rep==='sales'){
   h+=`<div class="grid g4"><div class="stat"><span>Bills</span><b>${t.n}</b></div><div class="stat"><span>Total sales</span><b>${R(t.rev)}</b></div><div class="stat"><span>Discounts</span><b>${R(t.disc)}</b></div></div>
   <div class="card tw">${l.length?`<table><tr><th>Bill</th><th>Time</th><th>Items</th><th class="n">Discount</th><th class="n">Total</th><th></th></tr>${[...l].reverse().map(s=>`<tr><td>#${s.id}</td><td>${new Date(s.date).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td>${s.items.map(i=>esc(i.name)+' ×'+i.qty).join(', ')}</td><td class="n">${R(s.disc)}</td><td class="n">${R(s.total)}</td><td><button class="btn alt sm" data-ret="${s.id}">Return</button></td></tr>`).join('')}</table>`:'<p class="empty">No sales in this period.</p>'}</div>`;
  }else{
   const by={};l.forEach(s=>{const sc=s.sub?s.total/s.sub:1;s.items.forEach(i=>{const r=by[i.name]||(by[i.name]={q:0,rev:0,cost:0});r.q+=i.qty;r.rev+=i.qty*i.price*sc;r.cost+=i.qty*i.cost})});
   h+=`<div class="grid g4"><div class="stat"><span>Revenue (after discount)</span><b>${R(t.rev)}</b></div><div class="stat"><span>Cost of goods</span><b>${R(t.rev-t.profit)}</b></div><div class="stat"><span>Profit from sales</span><b class="${t.profit<0?'neg':'pos'}">${P(t.profit)}</b></div><div class="stat"><span>Expiry / write-off loss</span><b class="${lo?'neg':''}">${P(-lo)}</b></div><div class="stat"><span>Shop expenses</span><b class="${xp?'neg':''}">${P(-xp)}</b></div><div class="stat"><span>${net<0?'Net loss':'Net profit'}</span><b class="${net<0?'neg':'pos'}">${P(net)}</b></div></div>
   <div class="card tw">${Object.keys(by).length?`<table><tr><th>Product</th><th class="n">Sold</th><th class="n">Revenue</th><th class="n">Cost</th><th class="n">Profit / loss</th></tr>${Object.entries(by).map(([n,r])=>`<tr><td>${esc(n)}</td><td class="n">${r.q}</td><td class="n">${R(r.rev)}</td><td class="n">${R(r.cost)}</td><td class="n ${r.rev-r.cost<0?'neg':'pos'}">${P(r.rev-r.cost)}</td></tr>`).join('')}</table>`:'<p class="empty">No sales in this period.</p>'}</div>
   <p style="color:var(--mute);font-size:14px">Profit is worked out after discount, using the cost price saved on each bill. Expired stock is counted at cost price.</p>
   ${wl.length?`<div class="card tw"><h3>Written-off stock</h3><table><tr><th>Product</th><th class="n">Qty</th><th>Reason</th><th class="n">Loss</th></tr>${wl.map(x=>`<tr><td>${esc(x.name)}</td><td class="n">${x.qty}</td><td>${x.reason}</td><td class="n neg">${R(x.qty*x.cost)}</td></tr>`).join('')}</table></div>`:''}`;
  }}
 $('#view').innerHTML=h;
 document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ui[b.dataset.k]=b.dataset.v;rep()});
 if($('#pd'))$('#pd').onchange=e=>{ui.pd=e.target.value||today();rep()};if($('#pm'))$('#pm').onchange=e=>{ui.pm=e.target.value||today().slice(0,7);rep()};
 document.querySelectorAll('[data-ret]').forEach(b=>b.onclick=()=>returnModal(+b.dataset.ret));
}
const nid=a=>Math.max(0,...a.map(x=>x.id))+1;
function pstat(p){const es=S.entries.filter(e=>e.pid===p.id);let pool=es.filter(e=>e.type==='paid').reduce((s,e)=>s+e.amount,0),bal=0,over=0,next=null;
 es.filter(e=>e.type==='due').sort((a,b)=>a.date<b.date?-1:1).forEach(e=>{const c=Math.min(pool,e.amount);pool-=c;const r=e.amount-c,dd=e.due||e.date;if(r>0){bal+=r;if(dd<today())over+=r;if(!next||dd<next)next=dd}});
 return{bal:Math.round(bal*100)/100,over:Math.round(over*100)/100,next}}
function ledgerTotals(kind){let tot=0,over=0;S.parties.filter(p=>p.kind===kind).forEach(p=>{const s=pstat(p);tot+=s.bal;over+=s.over});return{tot,over}}
function moneyAlerts(){const a=[];S.parties.forEach(p=>{const s=pstat(p);if(s.bal<=0)return;
 if(p.kind==='customer'){if(s.over)a.push(p.name+' owes '+R(s.over)+' and is overdue. Send a reminder in Money.');else if(s.next<=addDays(3))a.push(p.name+' should pay '+R(s.bal)+' by '+s.next+'.')}
 else if(s.next<=addDays(7))a.push('You owe '+p.name+' '+R(s.bal)+', due '+s.next+(s.over?' (overdue).':'.'))});return a}
function remind(id){const p=S.parties.find(x=>x.id===id),s=pstat(p),st=S.settings,sh=st.shop||'our shop';
 const dl=Math.round((new Date(s.next)-new Date(today()))/864e5);
 const tone=s.over?'your payment of '+R(s.bal)+' is overdue (it was due on '+s.next+'). Please pay today. Further credit will be paused until it is cleared.':dl<=3?'a friendly reminder that '+R(s.bal)+' is due on '+s.next+'.':'your pending balance is '+R(s.bal)+', due on '+s.next+'.';
 const upi=st.upi?'upi://pay?pa='+encodeURIComponent(st.upi)+'&pn='+encodeURIComponent(sh)+'&am='+s.bal+'&cu=INR':'';
 const msg='Hello '+p.name+', '+tone+'\nPay online by UPI'+(st.upi?' to '+st.upi:'')+' or visit '+sh+(st.phone?' (call '+st.phone+')':'')+'.'+(upi?'\n'+upi:'')+'\nThank you.';
 const m=document.createElement('div');m.className='modal';
 m.innerHTML='<div class="card" style="max-width:440px;width:100%"><h3>Reminder to '+esc(p.name)+'</h3><p style="color:var(--mute);margin:4px 0">Edit if you like, then send.</p><textarea id="rt" rows="8" style="width:100%;padding:10px;border:2px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:inherit"></textarea><div class="row" style="margin-top:8px"><button class="btn" id="wa">Open WhatsApp</button><button class="btn alt" id="cp">Copy</button><button class="btn alt" id="x">Close</button></div></div>';
 document.body.appendChild(m);$('#rt').value=msg;
 $('#wa').onclick=()=>{const ph=p.phone.length===10?'91'+p.phone:p.phone;window.open('https://wa.me/'+ph+'?text='+encodeURIComponent($('#rt').value),'_blank')};
 $('#cp').onclick=()=>{try{navigator.clipboard.writeText($('#rt').value);toast('Copied')}catch(e){$('#rt').select()}};$('#x').onclick=()=>m.remove()}
function money(){
 const k=ui.mp,isC=k==='cust',kind=isC?'customer':'supplier';
 let h='<div class="seg">'+[['cust','Customers (Udhaar)'],['sup','Suppliers I owe'],['exp','Expenses'],['cash','Cash closing']].map(s=>`<button class="${k===s[0]?'on':''}" data-mp="${s[0]}">${s[1]}</button>`).join('')+'</div>';
 if(k==='cust'||k==='sup'){
  const ps=S.parties.filter(p=>p.kind===kind),tt=ledgerTotals(kind),who=isC?'Customer':'Supplier';
  h+=`<div class="grid g4"><div class="stat"><span>${isC?'Customers owe you':'You owe suppliers'}</span><b>${R(tt.tot)}</b></div><div class="stat"><span>Overdue</span><b class="${tt.over?'neg':''}">${R(tt.over)}</b></div></div>
  <div class="card"><h3>Add ${who.toLowerCase()}</h3><div class="row"><div><label>Name</label><input id="pn"></div><div><label>Phone</label><input id="pp" inputmode="tel"></div>${isC?'<div><label>Credit limit ₹ (0 = none)</label><input id="pl" type="number" min="0" value="0"></div>':''}<button class="btn" id="addp" style="flex:0 0 auto">Add</button></div></div>
  <div class="card"><h3>Record an entry</h3><div class="row"><div><label>${who}</label><select id="ep">${ps.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>
  <div><label>Type</label><select id="et"><option value="due">${isC?'Gave on credit':'Bought on credit'}</option><option value="paid">${isC?'Received payment':'I paid'}</option></select></div>
  <div><label>Amount ₹</label><input id="ea" type="number" min="0" step="0.01"></div><div><label>Due date (for credit)</label><input id="ed" type="date" value="${addDays(15)}"></div>
  <div><label>Mode</label><select id="em"><option value="cash">Cash</option><option value="upi">UPI</option></select></div><button class="btn" id="adde" style="flex:0 0 auto">Save</button></div></div>
  <div class="card tw">${ps.length?`<table><tr><th>${who}</th><th class="n">Balance</th><th>Next due</th><th>Status</th><th></th></tr>${ps.map(p=>{const s=pstat(p);return`<tr><td>${esc(p.name)}<br><small style="color:var(--mute)">${esc(p.phone)}${p.limit>0?' · limit '+R(p.limit):''}</small></td><td class="n"><b>${R(s.bal)}</b></td><td>${s.bal>0?s.next:'-'}</td><td class="${s.over?'neg':s.bal>0?'':'pos'}">${s.over?'Overdue '+R(s.over):s.bal>0?'Pending':'Clear'}</td><td><button class="btn alt sm" data-h="${p.id}">History</button> ${isC&&s.bal>0?`<button class="btn sm" data-rm="${p.id}">Remind</button> <button class="btn bad sm" data-bd="${p.id}">Write off</button>`:''}</td></tr>`}).join('')}</table>`:'<p class="empty">Add a '+who.toLowerCase()+' first.</p>'}</div>`;
  if(isC)h+=`<div class="card"><h3>Shop details (bills &amp; reminders)</h3><div class="row"><div><label>Shop name</label><input id="sn" value="${esc(S.settings.shop)}"></div><div><label>UPI ID (e.g. shop@upi)</label><input id="su" value="${esc(S.settings.upi)}"></div><div><label>Shop phone</label><input id="sp" value="${esc(S.settings.phone)}"></div><div><label>Address</label><input id="sa" value="${esc(S.settings.addr||'')}"></div><div><label>GSTIN (optional)</label><input id="sg" value="${esc(S.settings.gstin||'')}"></div><div><label>GST % included in prices</label><input id="sr" type="number" min="0" step="0.01" value="${S.settings.gst||0}"></div><button class="btn alt" id="sv" style="flex:0 0 auto">Save</button></div></div>`;
 }else if(k==='exp'){
  const mm=today().slice(0,7),mt=S.expenses.filter(x=>day(x.date).slice(0,7)===mm).reduce((s,x)=>s+x.amount,0),l=[...S.expenses].sort((a,b)=>a.date<b.date?1:-1).slice(0,25);
  h+=`<div class="card"><h3>Add expense</h3><div class="row"><div><label>What for (rent, electricity, salary…)</label><input id="xn"></div><div><label>Amount ₹</label><input id="xa" type="number" min="0" step="0.01"></div><div><label>Date</label><input id="xd" type="date" value="${today()}"></div><div><label>Paid by</label><select id="xm"><option value="cash">Cash</option><option value="upi">UPI</option></select></div><button class="btn" id="addx" style="flex:0 0 auto">Add</button></div></div>
  <div class="card tw"><h3>This month: ${R(mt)}</h3>${l.length?`<table><tr><th>Date</th><th>For</th><th>Mode</th><th class="n">Amount</th><th></th></tr>${l.map(x=>`<tr><td>${x.date}</td><td>${esc(x.note)}</td><td>${x.mode.toUpperCase()}</td><td class="n">${R(x.amount)}</td><td><button class="btn bad sm" data-xd="${x.id}" aria-label="Delete">✕</button></td></tr>`).join('')}</table>`:'<p class="empty">No expenses yet.</p>'}</div>`;
 }else{
  const dd=ui.cd,sl=S.sales.filter(s=>day(s.date)===dd),sm=m=>sl.filter(s=>(s.mode||'cash')===m).reduce((s,x)=>s+(x.total0??x.total),0);
  const en=(t,kd,m)=>S.entries.filter(e=>e.type==='paid'&&e.date===dd&&e.mode===m&&(S.parties.find(p=>p.id===e.pid)||{}).kind===kd).reduce((s,e)=>s+e.amount,0);
  const ex=m=>S.expenses.filter(x=>x.date===dd&&x.mode===m).reduce((s,x)=>s+x.amount,0);
  const rf=S.sales.filter(s=>(s.mode||'cash')==='cash').flatMap(s=>(s.rets||[]).filter(r=>r.date===dd)).reduce((a,r)=>a+r.refund,0);
  const cashIn=sm('cash')+en('paid','customer','cash'),cashOut=en('paid','supplier','cash')+ex('cash')+rf,exp=cashIn-cashOut;
  const row=(a,b,c)=>`<div class="tot"><span>${a}</span><span class="${c||''}">${b}</span></div>`;
  h+=`<div class="card"><div style="max-width:220px"><label>Closing date</label><input type="date" id="cdt" value="${dd}"></div>
  <h3 style="margin-top:12px">Cash drawer</h3>${row('Cash sales',R(sm('cash')))}${row('Udhaar collected in cash',R(en('paid','customer','cash')))}${row('Supplier payments in cash','− '+R(en('paid','supplier','cash')))}${row('Expenses paid in cash','− '+R(ex('cash')))}${row('Refunds paid in cash','− '+R(rf))}
  <div class="tot big"><span>Cash you should have</span><span data-v="${exp}">${R(exp)}</span></div>
  <div class="row" style="margin-top:8px"><div><label>Cash you counted ₹</label><input id="cc" type="number" min="0" step="0.01"></div><div id="cdiff" style="font-weight:700"></div></div><button class="btn" id="dsum" style="margin-top:10px">Share day summary on WhatsApp</button></div>
  <div class="card"><h3>Other payment modes</h3>${row('UPI sales',R(sm('upi')))}${row('UPI received for udhaar',R(en('paid','customer','upi')))}${row('Sold on credit today (to collect later)',R(sm('credit')))}</div>`;
 }
 $('#view').innerHTML=h;
 document.querySelectorAll('[data-mp]').forEach(b=>b.onclick=()=>{ui.mp=b.dataset.mp;money()});
 if($('#addp'))$('#addp').onclick=()=>{const n=$('#pn').value.trim();if(!n)return toast('Enter a name');S.parties.push({id:nid(S.parties),kind,name:n,phone:$('#pp').value.replace(/\D/g,''),limit:isC?(parseFloat($('#pl').value)||0):0});save();toast('Added');money()};
 if($('#adde'))$('#adde').onclick=()=>{const pid=+$('#ep').value,a=parseFloat($('#ea').value),t=$('#et').value;if(!pid||!(a>0))return toast('Choose a name and enter an amount');S.entries.push({id:nid(S.entries),pid,type:t,amount:a,date:today(),due:t==='due'?($('#ed').value||addDays(15)):'',note:'',mode:t==='due'?'credit':$('#em').value,saleId:null});save();toast('Saved');money()};
 document.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>remind(+b.dataset.rm));
 document.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>historyModal(+b.dataset.h));
 document.querySelectorAll('[data-bd]').forEach(b=>b.onclick=()=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Sure?';return}const p=S.parties.find(x=>x.id===+b.dataset.bd),s=pstat(p);S.entries.push({id:nid(S.entries),pid:p.id,type:'paid',amount:s.bal,date:today(),due:'',note:'Bad debt written off',mode:'writeoff',saleId:null});S.losses.push({date:new Date().toISOString(),name:'Bad debt: '+p.name,qty:1,cost:s.bal,reason:'Bad debt'});save();toast('Written off as a loss');money()});
 if($('#sv'))$('#sv').onclick=()=>{S.settings={shop:$('#sn').value.trim(),upi:$('#su').value.trim(),phone:$('#sp').value.replace(/\D/g,''),addr:$('#sa').value.trim(),gstin:$('#sg').value.trim(),gst:parseFloat($('#sr').value)||0};save();toast('Saved')};
 if($('#addx'))$('#addx').onclick=()=>{const a=parseFloat($('#xa').value),n=$('#xn').value.trim();if(!n||!(a>0))return toast('Enter what it was for and the amount');S.expenses.push({id:nid(S.expenses),date:$('#xd').value||today(),note:n,amount:a,mode:$('#xm').value});save();toast('Expense added');money()};
 document.querySelectorAll('[data-xd]').forEach(b=>b.onclick=()=>{S.expenses=S.expenses.filter(x=>x.id!==+b.dataset.xd);save();money()});
 if($('#cdt'))$('#cdt').onchange=e=>{ui.cd=e.target.value||today();money()};
 if($('#dsum'))$('#dsum').onclick=()=>daySummary(ui.cd);
 if($('#cc'))$('#cc').oninput=e=>{const exp=+($('.tot.big span:last-child').textContent.replace(/[^\d.-]/g,'')||0),v=parseFloat(e.target.value);const t=$('#cdiff');if(isNaN(v)){t.textContent='';return}const df=Math.round((v-Number($('.tot.big span:last-child').dataset.v))*100)/100;t.textContent=df===0?'Cash matches ✔':df<0?'Short by '+R(-df):'Extra '+R(df);t.className=df===0?'pos':'neg'};
}

function returnModal(id){const s=S.sales.find(x=>x.id===id),m=document.createElement('div');m.className='modal';
 m.innerHTML='<div class="card" style="max-width:440px;width:100%"><h3>Return from bill #'+id+'</h3><p style="color:var(--mute);margin:4px 0">Enter how many units the customer is returning.</p>'+(s.items.length?s.items.map((i,k)=>'<div class="row" style="margin:6px 0"><div style="flex:2"><b>'+esc(i.name)+'</b><br><small>on bill: '+i.qty+' at '+R(i.price)+'</small></div><div><input type="number" step="any" min="0" max="'+i.qty+'" value="0" data-k="'+k+'"></div></div>').join(''):'<p class="empty">Everything on this bill was already returned.</p>')+'<div class="row"><button class="btn" id="ok">Return &amp; refund</button><button class="btn alt" id="x">Cancel</button></div></div>';
 document.body.appendChild(m);$('#x').onclick=()=>m.remove();
 $('#ok').onclick=()=>{const q=[...m.querySelectorAll('[data-k]')].map(e=>Math.min(Math.max(parseFloat(e.value)||0,0),s.items[+e.dataset.k].qty));if(!q.some(v=>v>0))return toast('Enter a quantity to return');
  if(s.total0===undefined)s.total0=s.total;s.rets=s.rets||[];const oldSub=s.sub,oldDisc=s.disc,ratio=oldSub>0?s.total/oldSub:1;let refund=0;
  s.items.forEach((i,k)=>{const r=q[k];if(!r)return;const p=S.products.find(x=>x.id===i.pid);if(p){p.batches.push({q:r,exp:''});sync(p)}
   const rf=Math.round(r*i.price*ratio*100)/100;refund+=rf;s.rets.push({name:i.name,qty:r,refund:rf,date:today()});i.qty=Math.round((i.qty-r)*1000)/1000});
  s.items=s.items.filter(i=>i.qty>0);
  s.sub=Math.round(s.items.reduce((a,i)=>a+i.qty*i.price,0)*100)/100;
  s.disc=oldSub>0?Math.round(oldDisc*(s.sub/oldSub)*100)/100:0;
  s.total=Math.round((s.sub-s.disc)*100)/100;
  s.profit=Math.round((s.total-s.items.reduce((a,i)=>a+i.qty*i.cost,0))*100)/100;
  const en=S.entries.find(e=>e.saleId===s.id);if(en)en.amount=s.total;
  save();m.remove();toast('Returned. Refund '+R(refund));render()}}

function countModal(){const m=document.createElement('div');m.className='modal';
 m.innerHTML='<div class="card" style="max-width:480px;width:100%;max-height:90%;overflow:auto"><h3>Count your stock</h3><p style="color:var(--mute);margin:4px 0">Type what you actually counted on the shelf. Differences are corrected and shortages are recorded as a loss.</p>'+S.products.map(p=>'<div class="row" style="margin:5px 0"><div style="flex:2"><b>'+esc(p.name)+'</b><br><small>system: '+p.qty+'</small></div><div><input type="number" step="any" min="0" data-c="'+p.id+'" value="'+p.qty+'"></div></div>').join('')+'<div class="row" style="margin-top:8px"><button class="btn" id="ok">Save count</button><button class="btn alt" id="x">Cancel</button></div></div>';
 document.body.appendChild(m);$('#x').onclick=()=>m.remove();
 $('#ok').onclick=()=>{let short=0,n=0;m.querySelectorAll('[data-c]').forEach(e=>{const p=S.products.find(x=>x.id===+e.dataset.c),v=parseFloat(e.value);if(isNaN(v)||v<0)return;const df=Math.round((v-p.qty)*1000)/1000;if(!df)return;n++;
  if(df<0){deduct(p,-df);short+=-df*p.cost;S.losses.push({date:new Date().toISOString(),name:p.name,qty:-df,cost:p.cost,reason:'Stock count shortage'})}else{p.batches.push({q:df,exp:''});sync(p)}});
  save();m.remove();toast(n?n+' item(s) corrected. Shortage loss '+R(short):'Stock matches. Nothing to correct');render()}}
function historyModal(id){const p=S.parties.find(x=>x.id===id),s=pstat(p),c=p.kind==='customer',es=S.entries.filter(e=>e.pid===id).sort((a,b)=>a.date<b.date?1:-1);
 const m=document.createElement('div');m.className='modal';
 m.innerHTML='<div class="card" style="max-width:480px;width:100%;max-height:90%;overflow:auto"><h3>'+esc(p.name)+' · balance '+R(s.bal)+'</h3>'+(es.length?'<div class="tw"><table><tr><th>Date</th><th>What</th><th class="n">Amount</th><th>Due</th></tr>'+es.map(e=>'<tr><td>'+e.date+'</td><td>'+(e.type==='due'?(c?'Credit given':'Bought on credit'):(e.mode==='writeoff'?'Written off':(c?'Payment received':'Paid')))+(e.note?' <small>('+esc(e.note)+')</small>':'')+'</td><td class="n '+(e.type==='due'?'':'pos')+'">'+R(e.amount)+'</td><td>'+(e.type==='due'?e.due:'')+'</td></tr>').join('')+'</table></div>':'<p class="empty">No entries yet.</p>')+'<div class="row" style="margin-top:8px"><button class="btn alt" id="x">Close</button></div></div>';
 document.body.appendChild(m);$('#x').onclick=()=>m.remove()}

function profitBars(){const k=addDays(-30),m={};S.sales.filter(s=>day(s.date)>=k).forEach(s=>{const r=s.sub>0?s.total/s.sub:1;s.items.forEach(i=>m[i.name]=(m[i.name]||0)+i.qty*i.price*r-i.qty*i.cost)});
 const l=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,5),mx=Math.max(1,...l.map(x=>Math.abs(x[1])));
 return '<h3 style="margin-top:12px">Profit by product (30 days)</h3>'+(l.length?l.map(([n,v])=>'<div style="margin:4px 0"><div class="tot" style="padding:0"><span>'+esc(n)+'</span><b class="'+(v<0?'neg':'pos')+'">'+P(v)+'</b></div><div style="height:8px;border-radius:4px;background:var(--bg)"><div style="height:8px;border-radius:4px;width:'+(Math.abs(v)/mx*100)+'%;background:'+(v<0?'var(--bad)':'var(--pri)')+'"></div></div></div>').join(''):'<p class="empty">No sales yet.</p>')}
function shareModal(title,text,phone){const m=document.createElement('div');m.className='modal';
 m.innerHTML='<div class="card" style="max-width:460px;width:100%"><h3>'+esc(title)+'</h3><label>Phone (optional - leave empty to pick the contact in WhatsApp)</label><input id="sp2" inputmode="tel" value="'+esc(phone||'')+'"><label style="margin-top:6px">Message (you can edit it)</label><textarea id="st" rows="9" style="width:100%;padding:10px;border:2px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:inherit"></textarea><div class="row" style="margin-top:8px"><button class="btn" id="wa2">Open WhatsApp</button><button class="btn alt" id="cp2">Copy</button><button class="btn alt" id="x2">Close</button></div></div>';
 document.body.appendChild(m);$('#st').value=text;
 $('#wa2').onclick=()=>{const p=$('#sp2').value.replace(/\D/g,'');window.open('https://wa.me/'+(p.length===10?'91'+p:p)+'?text='+encodeURIComponent($('#st').value),'_blank')};
 $('#cp2').onclick=()=>{try{navigator.clipboard.writeText($('#st').value);toast('Copied')}catch(e){$('#st').select()}};$('#x2').onclick=()=>m.remove()}
function reorderModal(){const fc=forecast();if(!fc.length)return toast('Nothing to reorder right now');const sup=S.parties.find(p=>p.kind==='supplier');
 shareModal('Message to supplier','Hello'+(sup?' '+sup.name:'')+', this is '+(S.settings.shop||'our shop')+'. Please send:\n'+fc.map(f=>'- '+f.p.name+': '+Math.ceil(f.o)).join('\n')+'\nThank you.',sup?sup.phone:'')}
function daySummary(dd){const sl=S.sales.filter(s=>day(s.date)===dd),t=sumS(sl),ex=S.expenses.filter(x=>x.date===dd).reduce((a,x)=>a+x.amount,0),cs=ledgerTotals('customer'),el=document.querySelector('.tot.big span:last-child'),cash=el?Number(el.dataset.v):0;
 const by=m=>sl.filter(s=>(s.mode||'cash')===m).reduce((a,s)=>a+s.total,0);
 shareModal('Day summary','Day summary - '+(S.settings.shop||'My shop')+' - '+dd+'\nBills: '+t.n+'\nSales: '+R(t.rev)+' (Cash '+R(by('cash'))+', UPI '+R(by('upi'))+', Credit '+R(by('credit'))+')\nProfit: '+P(t.profit)+'\nExpenses: '+R(ex)+'\nCash in drawer should be: '+R(cash)+'\nCustomers owe: '+R(cs.tot)+' (overdue '+R(cs.over)+')','')}
function pinModal(){const m=document.createElement('div');m.className='modal';
 m.innerHTML='<div class="card" style="max-width:380px;width:100%"><h3>Change PIN</h3>'+(ui.role!=='cashier'?'<label>Change PIN for</label><select id="pt"><option value="me">My account (owner)</option><option value="cashier">Cashier account</option></select>':'')+'<div id="po"><label>Current PIN</label><input id="op" type="password" inputmode="numeric"></div><label>New PIN (at least 4 characters)</label><input id="np2" type="password" inputmode="numeric"><div class="row" style="margin-top:8px"><button class="btn" id="ok">Save</button><button class="btn alt" id="x">Cancel</button></div></div>';
 document.body.appendChild(m);$('#x').onclick=()=>m.remove();
 if($('#pt'))$('#pt').onchange=e=>{$('#po').style.display=e.target.value==='cashier'?'none':''};
 $('#ok').onclick=async()=>{try{await api('/api/change_pin',{old:$('#op').value,new:$('#np2').value,target:($('#pt')&&$('#pt').value==='cashier')?'cashier':'me'});m.remove();toast('PIN changed')}catch(e){toast(e.message==='403'?'Current PIN is wrong':'New PIN must be at least 4 characters')}}}

init();
