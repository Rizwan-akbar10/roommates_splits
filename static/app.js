// SplitMate — Full React Frontend
// Connects to Flask API running on same origin
const {useState,useEffect,useCallback,useRef}=React;
const h=React.createElement;

// ─── API helpers ─────────────────────────────────────────────────────────────
const api={
  async req(method,path,body){
    const opts={method,headers:{'Content-Type':'application/json'},credentials:'include'};
    if(body)opts.body=JSON.stringify(body);
    const r=await fetch('/api'+path,opts);
    const data=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(data.error||'Request failed');
    return data;
  },
  get:  (p)=>api.req('GET',p),
  post: (p,b)=>api.req('POST',p,b),
  del:  (p)=>api.req('DELETE',p),
};

// ─── Avatar ──────────────────────────────────────────────────────────────────
const COLORS=['#1D9E75','#378ADD','#D85A30','#D4537E','#7F77DD','#BA7517','#639922','#E24B4A'];
const BKGS  =['#E1F5EE','#E6F1FB','#FAECE7','#FBEAF0','#EEEDFE','#FAEEDA','#EAF3DE','#FCEBEB'];
const TXTS  =['#0F6E56','#185FA5','#993C1D','#993556','#3C3489','#854F0B','#3B6D11','#A32D2D'];

function getColor(id,arr){return arr[(id-1)%arr.length]}
function initials(name){return name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2)}

function Avatar({user,size=38}){
  const bg=getColor(user.id,BKGS);
  const color=getColor(user.id,TXTS);
  return h('div',{style:{
    width:size,height:size,borderRadius:'50%',
    background:bg,color,fontSize:size<32?10:13,fontWeight:500,
    display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0
  }},initials(user.name));
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const css={
  screen:{flex:1,overflowY:'auto',paddingBottom:80},
  header:{background:'var(--bg-primary)',borderBottom:'0.5px solid var(--border-light)',padding:'16px 20px 12px',position:'sticky',top:0,zIndex:10},
  headerTitle:{fontSize:18,fontWeight:500,color:'var(--text-primary)'},
  headerSub:{fontSize:12,color:'var(--text-secondary)',marginTop:2},
  card:{background:'var(--bg-primary)',border:'0.5px solid var(--border-light)',borderRadius:12,padding:16},
  tealBtn:{background:'#0F6E56',color:'#fff',border:'none',borderRadius:10,padding:'12px 20px',fontSize:14,fontWeight:500,cursor:'pointer',width:'100%'},
  input:{width:'100%',background:'var(--bg-secondary)',border:'0.5px solid var(--border-light)',borderRadius:8,padding:'10px 12px',fontSize:14,color:'var(--text-primary)',fontFamily:'inherit',outline:'none'},
  label:{fontSize:12,color:'var(--text-secondary)',marginBottom:5,display:'block'},
  row:{display:'flex',alignItems:'center',gap:12,padding:'14px 0',borderBottom:'0.5px solid var(--border-light)'},
  balRow:{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 0',borderBottom:'0.5px solid var(--border-light)'},
};

// ─── Toast ───────────────────────────────────────────────────────────────────
function Toast({msg}){
  if(!msg)return null;
  return h('div',{style:{position:'fixed',top:16,left:'50%',transform:'translateX(-50%)',
    background:'#0F6E56',color:'#fff',padding:'10px 20px',borderRadius:24,
    fontSize:13,fontWeight:500,zIndex:100,whiteSpace:'nowrap'}},msg);
}

// ─── Nav Icons ───────────────────────────────────────────────────────────────
function Icon({name,active}){
  const stroke=active?'#0F6E56':'var(--text-secondary)';
  const paths={
    home:h('g',null,h('rect',{x:3,y:11,width:18,height:10,rx:2}),h('path',{d:'M3 11l9-8 9 8'})),
    plus:h('g',null,h('circle',{cx:12,cy:12,r:9}),h('line',{x1:12,y1:8,x2:12,y2:16}),h('line',{x1:8,y1:12,x2:16,y2:12})),
    list:h('g',null,h('line',{x1:4,y1:6,x2:20,y2:6}),h('line',{x1:4,y1:12,x2:20,y2:12}),h('line',{x1:4,y1:18,x2:14,y2:18})),
    settle:h('g',null,h('path',{d:'M16 3l4 4-4 4'}),h('path',{d:'M20 7H10a4 4 0 0 0-4 4v1'}),h('path',{d:'M8 21l-4-4 4-4'}),h('path',{d:'M4 17h10a4 4 0 0 0 4-4v-1'})),
    user:h('g',null,h('circle',{cx:12,cy:8,r:4}),h('path',{d:'M4 20c0-4 3.6-7 8-7s8 3 8 7'})),
  };
  return h('svg',{viewBox:'0 0 24 24',width:22,height:22,stroke,fill:'none',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round'},paths[name]);
}

// ─── Auth Screen ─────────────────────────────────────────────────────────────
function AuthScreen({onLogin}){
  const [mode,setMode]=useState('login');
  const [form,setForm]=useState({name:'',email:'',password:''});
  const [err,setErr]=useState('');
  const [loading,setLoading]=useState(false);

  async function submit(){
    setErr('');setLoading(true);
    try{
      const endpoint=mode==='login'?'/auth/login':'/auth/signup';
      const user=await api.post(endpoint,form);
      onLogin(user);
    }catch(e){setErr(e.message);}
    setLoading(false);
  }

  function quickLogin(email){
    setForm(f=>({...f,email,password:'pass123'}));
  }

  return h('div',{style:{display:'flex',flexDirection:'column',minHeight:'100vh',padding:'40px 24px'}},
    h('div',{style:{marginBottom:40,textAlign:'center'}},
      h('div',{style:{fontSize:40,marginBottom:12}},'🏠'),
      h('div',{style:{fontSize:26,fontWeight:600,color:'var(--text-primary)'}},'SplitMate'),
      h('div',{style:{color:'var(--text-secondary)',marginTop:6,fontSize:14}},'Split expenses with your roommates')
    ),
    h('div',{style:{display:'flex',background:'var(--bg-secondary)',borderRadius:10,padding:3,marginBottom:24}},
      ['login','signup'].map(m=>h('button',{key:m,onClick:()=>{setMode(m);setErr('')},
        style:{flex:1,padding:'9px',border:'none',borderRadius:8,fontSize:14,cursor:'pointer',
          background:mode===m?'var(--bg-primary)':'transparent',
          color:mode===m?'var(--text-primary)':'var(--text-secondary)',fontWeight:mode===m?500:400}},
        m==='login'?'Log in':'Sign up'
      ))
    ),
    err&&h('div',{style:{background:'var(--red-light)',color:'var(--red)',padding:'10px 14px',borderRadius:8,marginBottom:12,fontSize:13}},err),
    mode==='signup'&&h('div',{style:{marginBottom:12}},
      h('label',{style:css.label},'Your name'),
      h('input',{style:css.input,value:form.name,onChange:ev=>setForm(f=>({...f,name:ev.target.value})),placeholder:'Alex Johnson'})
    ),
    h('div',{style:{marginBottom:12}},
      h('label',{style:css.label},'Email'),
      h('input',{style:css.input,type:'email',value:form.email,onChange:ev=>setForm(f=>({...f,email:ev.target.value})),placeholder:'you@example.com'})
    ),
    h('div',{style:{marginBottom:20}},
      h('label',{style:css.label},'Password'),
      h('input',{style:css.input,type:'password',value:form.password,onChange:ev=>setForm(f=>({...f,password:ev.target.value})),placeholder:'••••••••',
        onKeyDown:ev=>ev.key==='Enter'&&submit()})
    ),
    h('button',{style:{...css.tealBtn,opacity:loading?.7:1},onClick:submit,disabled:loading},
      loading?'Loading...':(mode==='login'?'Log in':'Create account')
    ),
    h('div',{style:{marginTop:28,padding:'16px',background:'var(--bg-secondary)',borderRadius:10}},
      h('div',{style:{fontSize:12,color:'var(--text-secondary)',marginBottom:10,fontWeight:500}},'Demo accounts (password: pass123)'),
      ['alex@demo.com','sam@demo.com','jordan@demo.com','riley@demo.com'].map(email=>
        h('button',{key:email,onClick:()=>quickLogin(email),
          style:{display:'block',width:'100%',textAlign:'left',padding:'6px 0',background:'none',border:'none',
            color:'#0F6E56',fontSize:13,cursor:'pointer'}},
          email
        )
      )
    )
  );
}

// ─── Dashboard ───────────────────────────────────────────────────────────────
function Dashboard({groupId,currentUser,toast}){
  const [data,setData]=useState(null);

  async function load(){
    try{
      const [balances,settlements,stats,group]=await Promise.all([
        api.get(`/groups/${groupId}/balances`),
        api.get(`/groups/${groupId}/settlements`),
        api.get(`/groups/${groupId}/stats`),
        api.get(`/groups/${groupId}`),
      ]);
      setData({balances,settlements,stats,group});
    }catch(e){console.error(e)}
  }

  useEffect(()=>{load()},[groupId]);

  async function settle(txn){
    try{
      await api.post(`/groups/${groupId}/settle`,{from_user:txn.from.id,to_user:txn.to.id,amount:txn.amount});
      toast('Payment settled!');load();
    }catch(e){alert(e.message)}
  }

  if(!data)return h('div',{style:{padding:40,textAlign:'center',color:'var(--text-secondary)'}},'Loading...');
  const {balances,settlements,stats,group}=data;
  const myNet=balances[String(currentUser.id)]||0;
  const myTxns=settlements.filter(t=>t.from.id===currentUser.id||t.to.id===currentUser.id);

  return h('div',null,
    h('div',{style:css.header},
      h('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between'}},
        h('div',null,
          h('div',{style:css.headerTitle},'Good morning, '+currentUser.name+' 👋'),
          h('div',{style:css.headerSub},group.name+' · '+group.members.length+' roommates')
        ),
        h(Avatar,{user:currentUser,size:36})
      )
    ),
    h('div',{style:{padding:'16px 16px 0'}},
      h('div',{style:{background:myNet>=0?'#0F6E56':'#A32D2D',borderRadius:14,padding:'20px',marginBottom:14}},
        h('div',{style:{color:'rgba(255,255,255,.7)',fontSize:12,marginBottom:6}},'Your balance'),
        h('div',{style:{color:'#fff',fontSize:32,fontWeight:500}},(myNet>=0?'+':'-')+'$'+Math.abs(myNet).toFixed(2)),
        h('div',{style:{color:'rgba(255,255,255,.7)',fontSize:12,marginTop:4}},myNet>=0?'Others owe you':'You owe this amount')
      ),
      h('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:14}},
        h('div',{style:{...css.card,padding:14}},
          h('div',{style:{fontSize:11,color:'var(--text-secondary)',marginBottom:4}},'Group spend'),
          h('div',{style:{fontSize:20,fontWeight:500,color:'var(--text-primary)'}},'$'+stats.total_spend.toFixed(2)),
          h('div',{style:{fontSize:11,color:'var(--text-secondary)',marginTop:2}},'all time')
        ),
        h('div',{style:{...css.card,padding:14}},
          h('div',{style:{fontSize:11,color:'var(--text-secondary)',marginBottom:4}},'Unsettled'),
          h('div',{style:{fontSize:20,fontWeight:500,color:stats.unsettled>0?'#A32D2D':'#0F6E56'}},'$'+stats.unsettled.toFixed(2)),
          h('div',{style:{fontSize:11,color:'var(--text-secondary)',marginTop:2}},'pending')
        )
      ),
      myTxns.length>0&&h('div',{style:{...css.card,marginBottom:14}},
        h('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}},
          h('div',{style:{fontSize:14,fontWeight:500,color:'var(--text-primary)'}},'Settle up'),
          h('span',{style:{background:'var(--amber-light)',color:'var(--amber)',padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:500}},myTxns.length+' pending')
        ),
        myTxns.map((t,i)=>h('div',{key:i,style:{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px',background:'var(--bg-secondary)',borderRadius:10,marginBottom:6}},
          h('div',{style:{display:'flex',alignItems:'center',gap:8}},
            h(Avatar,{user:t.from,size:28}),
            h('span',{style:{fontSize:13,color:'var(--text-primary)'}},
              h('b',{style:{color:getColor(t.from.id,COLORS)}},t.from.name),' owes ',
              h('b',{style:{color:getColor(t.to.id,COLORS)}},t.to.name)
            )
          ),
          h('div',{style:{display:'flex',alignItems:'center',gap:8}},
            h('span',{style:{fontWeight:500,fontSize:14,color:'var(--text-primary)'}},'$'+t.amount.toFixed(2)),
            h('button',{style:{...css.tealBtn,width:'auto',padding:'6px 12px',fontSize:12},onClick:()=>settle(t)},'Pay')
          )
        ))
      ),
      h('div',{style:css.card},
        h('div',{style:{fontSize:14,fontWeight:500,marginBottom:12,color:'var(--text-primary)'}},'Roommate balances'),
        group.members.map((u,i)=>h('div',{key:u.id,style:{...css.balRow,borderBottom:i<group.members.length-1?'0.5px solid var(--border-light)':'none'}},
          h('div',{style:{display:'flex',alignItems:'center',gap:10}},
            h(Avatar,{user:u,size:32}),
            h('span',{style:{fontSize:13,color:'var(--text-primary)'}},u.name)
          ),
          h('div',{style:{textAlign:'right'}},
            h('div',{style:{fontSize:14,fontWeight:500,color:(balances[String(u.id)]||0)>=0?'#0F6E56':'#A32D2D'}},
              ((balances[String(u.id)]||0)>=0?'+':'-')+'$'+Math.abs(balances[String(u.id)]||0).toFixed(2)
            ),
            h('div',{style:{fontSize:11,color:'var(--text-secondary)'}},(balances[String(u.id)]||0)>=0?'gets back':'owes')
          )
        ))
      )
    )
  );
}

// ─── Add Expense ─────────────────────────────────────────────────────────────
const CATS=['Rent','Groceries','Utilities','Internet','Entertainment','Transport','Dining','Other'];

function AddExpense({groupId,currentUser,members,onDone,toast}){
  const [form,setForm]=useState({
    title:'',amount:'',paid_by:currentUser.id,split_type:'equal',
    category:'Groceries',date:new Date().toISOString().split('T')[0]
  });
  const [participants,setParticipants]=useState(()=>{const s={};members.forEach(u=>{s[u.id]=true});return s});
  const [customSplits,setCustomSplits]=useState(()=>{const s={};members.forEach(u=>{s[u.id]=''});return s});
  const [err,setErr]=useState('');
  const [loading,setLoading]=useState(false);

  const activeUsers=members.filter(u=>participants[u.id]);
  const equalAmt=activeUsers.length>0?parseFloat(form.amount||0)/activeUsers.length:0;
  const customTotal=Object.values(customSplits).reduce((s,v)=>s+(parseFloat(v)||0),0);

  async function submit(){
    setErr('');
    if(!form.title.trim()||!form.amount||parseFloat(form.amount)<=0){setErr('Title and amount required');return}
    let splits={};
    if(form.split_type==='equal'){
      activeUsers.forEach(u=>{splits[u.id]=parseFloat(equalAmt.toFixed(2))});
    } else {
      if(Math.abs(customTotal-parseFloat(form.amount))>0.05){setErr('Custom splits must equal total');return}
      members.forEach(u=>{splits[u.id]=parseFloat(customSplits[u.id])||0});
    }
    setLoading(true);
    try{
      await api.post(`/groups/${groupId}/expenses`,{...form,splits});
      toast('Expense added!');
      onDone();
    }catch(e){setErr(e.message);}
    setLoading(false);
  }

  function set(k,v){setForm(f=>({...f,[k]:v}))}

  return h('div',null,
    h('div',{style:css.header},
      h('div',{style:css.headerTitle},'Add expense'),
      h('div',{style:css.headerSub},'Split with your roommates')
    ),
    h('div',{style:{padding:16}},
      err&&h('div',{style:{background:'var(--red-light)',color:'var(--red)',padding:'10px 14px',borderRadius:8,marginBottom:12,fontSize:13}},err),
      h('div',{style:{...css.card,marginBottom:12}},
        h('div',{style:{marginBottom:14}},
          h('label',{style:css.label},'Title'),
          h('input',{style:css.input,value:form.title,onChange:ev=>set('title',ev.target.value),placeholder:'e.g. Groceries, Electricity...'})
        ),
        h('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}},
          h('div',null,
            h('label',{style:css.label},'Amount ($)'),
            h('input',{style:css.input,type:'number',value:form.amount,onChange:ev=>set('amount',ev.target.value),placeholder:'0.00',min:0})
          ),
          h('div',null,
            h('label',{style:css.label},'Category'),
            h('select',{style:css.input,value:form.category,onChange:ev=>set('category',ev.target.value)},
              CATS.map(c=>h('option',{key:c,value:c},c))
            )
          )
        )
      ),
      h('div',{style:{...css.card,marginBottom:12}},
        h('div',{style:{marginBottom:14}},
          h('label',{style:css.label},'Paid by'),
          h('div',{style:{display:'flex',gap:8,flexWrap:'wrap'}},
            members.map(u=>h('button',{key:u.id,onClick:()=>set('paid_by',u.id),style:{
              display:'flex',alignItems:'center',gap:6,padding:'6px 12px',borderRadius:20,cursor:'pointer',
              border:'0.5px solid '+(form.paid_by===u.id?getColor(u.id,COLORS):'var(--border-light)'),
              background:form.paid_by===u.id?getColor(u.id,BKGS):'var(--bg-primary)',
              color:form.paid_by===u.id?getColor(u.id,TXTS):'var(--text-primary)',fontSize:13}},
              h('div',{style:{width:14,height:14,borderRadius:'50%',background:getColor(u.id,COLORS),flexShrink:0}}),
              u.name
            ))
          )
        ),
        h('div',null,
          h('label',{style:css.label},'Date'),
          h('input',{style:css.input,type:'date',value:form.date,onChange:ev=>set('date',ev.target.value)})
        )
      ),
      h('div',{style:{...css.card,marginBottom:14}},
        h('div',{style:{marginBottom:14}},
          h('label',{style:css.label},'Split type'),
          h('div',{style:{display:'flex',background:'var(--bg-secondary)',borderRadius:8,padding:3,gap:3}},
            ['equal','custom'].map(t=>h('button',{key:t,onClick:()=>set('split_type',t),style:{
              flex:1,padding:'7px',border:form.split_type===t?'0.5px solid var(--border-light)':'none',
              borderRadius:6,fontSize:13,cursor:'pointer',
              background:form.split_type===t?'var(--bg-primary)':'transparent',
              color:form.split_type===t?'#0F6E56':'var(--text-secondary)',fontWeight:form.split_type===t?500:400}},
              t.charAt(0).toUpperCase()+t.slice(1)
            ))
          )
        ),
        h('div',{style:{marginBottom:10}},
          h('label',{style:css.label},'Participants'),
          h('div',{style:{display:'flex',gap:8,flexWrap:'wrap'}},
            members.map(u=>h('button',{key:u.id,onClick:()=>setParticipants(p=>({...p,[u.id]:!p[u.id]})),style:{
              display:'inline-flex',alignItems:'center',padding:'4px 10px',borderRadius:20,fontSize:11,cursor:'pointer',
              border:'0.5px solid '+(participants[u.id]?'#5DCAA5':'var(--border-light)'),
              background:participants[u.id]?'var(--teal-light)':'var(--bg-primary)',
              color:participants[u.id]?'#0F6E56':'var(--text-secondary)'}},
              u.name
            ))
          )
        ),
        form.split_type==='equal'&&form.amount&&
          h('div',{style:{background:'var(--bg-secondary)',borderRadius:8,padding:'10px 12px'}},
            activeUsers.map(u=>h('div',{key:u.id,style:{display:'flex',justifyContent:'space-between',padding:'3px 0',fontSize:13}},
              h('span',{style:{color:'var(--text-secondary)'}},u.name),
              h('span',{style:{color:'var(--text-primary)',fontWeight:500}},'$'+equalAmt.toFixed(2))
            ))
          ),
        form.split_type==='custom'&&h('div',null,
          members.map(u=>h('div',{key:u.id,style:{display:'flex',alignItems:'center',gap:10,marginBottom:8}},
            h(Avatar,{user:u,size:28}),
            h('span',{style:{fontSize:13,flex:1,color:'var(--text-primary)'}},u.name),
            h('input',{style:{...css.input,width:90},type:'number',value:customSplits[u.id],
              onChange:ev=>setCustomSplits(s=>({...s,[u.id]:ev.target.value})),placeholder:'0.00',min:0})
          )),
          h('div',{style:{display:'flex',justifyContent:'space-between',fontSize:12,marginTop:4,
            color:Math.abs(customTotal-(parseFloat(form.amount)||0))<0.05?'#0F6E56':'#A32D2D'}},
            h('span',null,'Allocated'),
            h('span',null,'$'+customTotal.toFixed(2)+' / $'+(parseFloat(form.amount)||0).toFixed(2))
          )
        )
      ),
      h('button',{style:{...css.tealBtn,opacity:loading?.7:1},onClick:submit,disabled:loading},loading?'Adding...':'Add Expense')
    )
  );
}

// ─── History ─────────────────────────────────────────────────────────────────
function History({groupId,members,toast}){
  const [expenses,setExpenses]=useState([]);
  const [search,setSearch]=useState('');
  const [filterUser,setFilterUser]=useState('');
  const [filterCat,setFilterCat]=useState('');
  const [loading,setLoading]=useState(true);

  async function load(){
    setLoading(true);
    try{
      const params=new URLSearchParams();
      if(search)params.set('search',search);
      if(filterUser)params.set('paid_by',filterUser);
      if(filterCat)params.set('category',filterCat);
      const data=await api.get(`/groups/${groupId}/expenses?${params}`);
      setExpenses(data);
    }catch(e){console.error(e);}
    setLoading(false);
  }

  useEffect(()=>{load()},[groupId,search,filterUser,filterCat]);

  async function remove(id){
    if(!confirm('Delete this expense?'))return;
    await api.del(`/expenses/${id}`);
    toast('Expense removed');load();
  }

  const total=expenses.reduce((s,e)=>s+e.amount,0);

  return h('div',null,
    h('div',{style:css.header},
      h('div',{style:css.headerTitle},'History'),
      h('div',{style:css.headerSub},expenses.length+' expenses · $'+total.toFixed(2)+' total')
    ),
    h('div',{style:{padding:'12px 16px 0'}},
      h('input',{style:{...css.input,marginBottom:10},value:search,onChange:ev=>setSearch(ev.target.value),placeholder:'Search expenses...'}),
      h('div',{style:{display:'flex',gap:8,overflowX:'auto',paddingBottom:8}},
        h('button',{onClick:()=>setFilterUser(''),style:chip(!filterUser)},'All people'),
        members.map(u=>h('button',{key:u.id,onClick:()=>setFilterUser(u.id===parseInt(filterUser)?'':u.id),style:chip(parseInt(filterUser)===u.id)},u.name))
      ),
      h('div',{style:{display:'flex',gap:8,overflowX:'auto',paddingBottom:8,marginBottom:4}},
        h('button',{onClick:()=>setFilterCat(''),style:chip(!filterCat)},'All categories'),
        CATS.map(c=>h('button',{key:c,onClick:()=>setFilterCat(filterCat===c?'':c),style:chip(filterCat===c)},c))
      )
    ),
    loading?h('div',{style:{textAlign:'center',padding:40,color:'var(--text-secondary)'}},'Loading...'):
    expenses.length===0?h('div',{style:{textAlign:'center',padding:40,color:'var(--text-secondary)',fontSize:14}},'No expenses found'):
    h('div',{style:{padding:'0 16px'}},
      expenses.map((exp,i)=>{
        const payer=members.find(u=>u.id===exp.paid_by)||{id:exp.paid_by,name:exp.payer_name||'?'};
        const color=getColor(payer.id,COLORS);
        const bg=getColor(payer.id,BKGS);
        const txt=getColor(payer.id,TXTS);
        return h('div',{key:exp.id,style:{...css.row,borderBottom:i<expenses.length-1?'0.5px solid var(--border-light)':'none'}},
          h('div',{style:{width:40,height:40,borderRadius:10,background:bg,display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:500,color:txt,flexShrink:0}},
            initials(payer.name)
          ),
          h('div',{style:{flex:1,minWidth:0}},
            h('div',{style:{display:'flex',alignItems:'center',gap:6,marginBottom:2}},
              h('span',{style:{fontSize:14,fontWeight:500,color:'var(--text-primary)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}},exp.title),
              exp.settled&&h('span',{style:{background:'var(--teal-light)',color:'#0F6E56',padding:'2px 8px',borderRadius:20,fontSize:10,fontWeight:500}},'Settled')
            ),
            h('div',{style:{fontSize:12,color:'var(--text-secondary)'}},
              payer.name+' · '+exp.date+' · '+exp.category
            )
          ),
          h('div',{style:{textAlign:'right',flexShrink:0}},
            h('div',{style:{fontSize:15,fontWeight:500,color:'var(--text-primary)'}},'$'+exp.amount.toFixed(2)),
            h('button',{onClick:()=>remove(exp.id),style:{background:'none',border:'none',fontSize:11,color:'var(--text-secondary)',cursor:'pointer'}},'Remove')
          )
        );
      })
    )
  );
}

function chip(active){
  return {display:'inline-flex',alignItems:'center',padding:'4px 10px',borderRadius:20,fontSize:11,
    border:'0.5px solid '+(active?'#5DCAA5':'var(--border-light)'),cursor:'pointer',whiteSpace:'nowrap',
    background:active?'var(--teal-light)':'var(--bg-primary)',color:active?'#0F6E56':'var(--text-secondary)'};
}

// ─── Settle Screen ───────────────────────────────────────────────────────────
function SettleScreen({groupId,currentUser,toast}){
  const [data,setData]=useState(null);

  async function load(){
    try{
      const [settlements,balances,group]=await Promise.all([
        api.get(`/groups/${groupId}/settlements`),
        api.get(`/groups/${groupId}/balances`),
        api.get(`/groups/${groupId}`),
      ]);
      setData({settlements,balances,group});
    }catch(e){console.error(e)}
  }

  useEffect(()=>{load()},[groupId]);

  async function settle(txn){
    try{
      await api.post(`/groups/${groupId}/settle`,{from_user:txn.from.id,to_user:txn.to.id,amount:txn.amount});
      toast('Payment settled!');load();
    }catch(e){alert(e.message)}
  }

  if(!data)return h('div',{style:{padding:40,textAlign:'center',color:'var(--text-secondary)'}},'Loading...');
  const {settlements,balances,group}=data;

  return h('div',null,
    h('div',{style:css.header},
      h('div',{style:css.headerTitle},'Settle up'),
      h('div',{style:css.headerSub},'Simplify debts between roommates')
    ),
    h('div',{style:{padding:16}},
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat('+group.members.length+',1fr)',gap:4,marginBottom:14}},
        group.members.map(u=>h('div',{key:u.id,style:{textAlign:'center',padding:'12px 4px',background:'var(--bg-primary)',border:'0.5px solid var(--border-light)',borderRadius:10}},
          h(Avatar,{user:u,size:28}),
          h('div',{style:{fontSize:11,fontWeight:500,color:'var(--text-primary)',marginTop:6}},u.name.split(' ')[0]),
          h('div',{style:{fontSize:11,fontWeight:500,marginTop:2,color:(balances[String(u.id)]||0)>=0?'#0F6E56':'#A32D2D'}},
            ((balances[String(u.id)]||0)>=0?'+':'-')+'$'+Math.abs(balances[String(u.id)]||0).toFixed(2)
          )
        ))
      ),
      settlements.length===0?h('div',{style:{textAlign:'center',padding:'40px 20px'}},
        h('div',{style:{fontSize:40,marginBottom:12}},'🎉'),
        h('div',{style:{fontSize:16,fontWeight:500,color:'var(--text-primary)',marginBottom:4}},'All settled up!'),
        h('div',{style:{fontSize:13,color:'var(--text-secondary)'}},'No pending payments.')
      ):
      h('div',{style:css.card},
        h('div',{style:{fontSize:14,fontWeight:500,marginBottom:10,color:'var(--text-primary)'}},'Suggested payments'),
        settlements.map((t,i)=>h('div',{key:i,style:{
          display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 0',
          borderBottom:i<settlements.length-1?'0.5px solid var(--border-light)':'none'}},
          h('div',{style:{display:'flex',alignItems:'center',gap:8}},
            h(Avatar,{user:t.from,size:32}),
            h('div',null,
              h('div',{style:{fontSize:13,color:'var(--text-primary)'}},
                h('b',{style:{color:getColor(t.from.id,COLORS)}},t.from.name),
                ' → ',
                h('b',{style:{color:getColor(t.to.id,COLORS)}},t.to.name)
              ),
              h('div',{style:{fontSize:11,color:'var(--text-secondary)'}},'Pending settlement')
            )
          ),
          h('div',{style:{display:'flex',flexDirection:'column',alignItems:'flex-end',gap:4}},
            h('div',{style:{fontSize:15,fontWeight:500,color:'var(--text-primary)'}},'$'+t.amount.toFixed(2)),
            (t.from.id===currentUser.id||t.to.id===currentUser.id)&&
              h('button',{style:{...css.tealBtn,width:'auto',padding:'5px 12px',fontSize:12},onClick:()=>settle(t)},'Mark paid')
          )
        ))
      )
    )
  );
}

// ─── Profile Screen ───────────────────────────────────────────────────────────
function ProfileScreen({groupId,currentUser,members,onLogout,toast}){
  const [stats,setStats]=useState(null);
  const [showInvite,setShowInvite]=useState(false);

  useEffect(()=>{
    api.get(`/groups/${groupId}/stats`).then(setStats).catch(console.error);
  },[groupId]);

  async function logout(){
    await api.post('/auth/logout');
    onLogout();
  }

  return h('div',null,
    h('div',{style:css.header},
      h('div',{style:css.headerTitle},'Profile'),
      h('div',{style:css.headerSub},'Account & group settings')
    ),
    h('div',{style:{padding:16}},
      h('div',{style:{...css.card,marginBottom:12,display:'flex',alignItems:'center',gap:14}},
        h(Avatar,{user:currentUser,size:52}),
        h('div',null,
          h('div',{style:{fontSize:16,fontWeight:500,color:'var(--text-primary)'}},(currentUser.name)),
          h('div',{style:{fontSize:13,color:'var(--text-secondary)',marginTop:2}},(currentUser.email))
        )
      ),
      stats&&h('div',{style:{...css.card,marginBottom:12}},
        h('div',{style:{fontSize:12,color:'var(--text-secondary)',marginBottom:10,letterSpacing:'0.05em'}},'GROUP STATS'),
        h('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}},
          [
            ['Total spent','$'+stats.total_spend.toFixed(2)],
            ['Transactions',stats.transaction_count],
            ['Roommates',members.length],
            ['Per person','$'+(stats.total_spend/members.length).toFixed(2)],
          ].map(([label,val])=>h('div',{key:label,style:{background:'var(--bg-secondary)',borderRadius:8,padding:'12px'}},
            h('div',{style:{fontSize:11,color:'var(--text-secondary)'}},(label)),
            h('div',{style:{fontSize:20,fontWeight:500,color:'var(--text-primary)',marginTop:4}},(val))
          ))
        )
      ),
      h('div',{style:{...css.card,marginBottom:12}},
        h('div',{style:{fontSize:12,color:'var(--text-secondary)',marginBottom:10,letterSpacing:'0.05em'}},'ROOMMATES'),
        members.map((u,i)=>h('div',{key:u.id,style:{display:'flex',alignItems:'center',gap:10,padding:'10px 0',borderBottom:i<members.length-1?'0.5px solid var(--border-light)':'none'}},
          h(Avatar,{user:u,size:34}),
          h('div',{style:{flex:1}},
            h('div',{style:{fontSize:14,fontWeight:500,color:'var(--text-primary)'}},(u.name)),
            h('div',{style:{fontSize:12,color:'var(--text-secondary)'}},(u.email))
          ),
          u.id===currentUser.id&&h('span',{style:{background:'var(--teal-light)',color:'#0F6E56',padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:500}},'You')
        ))
      ),
      h('button',{style:{...css.tealBtn,background:'var(--red-light)',color:'var(--red)',border:'none'},onClick:logout},'Log out')
    )
  );
}

// ─── Group Setup ─────────────────────────────────────────────────────────────
function GroupSetup({currentUser,onGroupReady}){
  const [mode,setMode]=useState(null);
  const [name,setName]=useState('');
  const [loading,setLoading]=useState(false);
  const [err,setErr]=useState('');

  async function createGroup(){
    if(!name.trim()){setErr('Enter a group name');return}
    setLoading(true);
    try{
      const g=await api.post('/groups',{name});
      onGroupReady(g.id);
    }catch(e){setErr(e.message);}
    setLoading(false);
  }

  if(!mode)return h('div',{style:{padding:'60px 24px',textAlign:'center'}},
    h('div',{style:{fontSize:36,marginBottom:16}},'🏠'),
    h('div',{style:{fontSize:20,fontWeight:500,color:'var(--text-primary)',marginBottom:8}},'Welcome, '+currentUser.name+'!'),
    h('div',{style:{fontSize:14,color:'var(--text-secondary)',marginBottom:32}},'Create a group to start splitting expenses'),
    h('button',{style:{...css.tealBtn,marginBottom:12},onClick:()=>setMode('create')},'Create a new group'),
  );

  return h('div',{style:{padding:'60px 24px'}},
    h('div',{style:{fontSize:20,fontWeight:500,color:'var(--text-primary)',marginBottom:24}},'Name your group'),
    err&&h('div',{style:{background:'var(--red-light)',color:'var(--red)',padding:'10px 14px',borderRadius:8,marginBottom:12,fontSize:13}},err),
    h('input',{style:{...css.input,marginBottom:12},value:name,onChange:ev=>setName(ev.target.value),placeholder:'The Apartment, House 42, etc.'}),
    h('button',{style:{...css.tealBtn,opacity:loading?.7:1},onClick:createGroup,disabled:loading},loading?'Creating...':'Create group')
  );
}

// ─── App Shell ───────────────────────────────────────────────────────────────
function App(){
  const [user,setUser]=useState(null);
  const [groupId,setGroupId]=useState(null);
  const [members,setMembers]=useState([]);
  const [tab,setTab]=useState('home');
  const [toast,setToast]=useState('');
  const [loading,setLoading]=useState(true);

  function showToast(msg){setToast(msg);setTimeout(()=>setToast(''),2500)}

  async function loadGroup(gid){
    try{
      const m=await api.get(`/groups/${gid}/members`);
      setMembers(m);
      setGroupId(gid);
    }catch(e){console.error(e)}
  }

  useEffect(()=>{
    api.get('/auth/me').then(u=>{
      setUser(u);
      if(u.groups&&u.groups.length>0){
        loadGroup(u.groups[0].id);
      }
    }).catch(()=>{}).finally(()=>setLoading(false));
  },[]);

  // Also fetch user's groups after login
  async function afterLogin(u){
    setUser(u);
    try{
      const full=await api.get('/auth/me');
      if(full.groups&&full.groups.length>0){
        loadGroup(full.groups[0].id);
      }
    }catch(e){}
  }

  if(loading)return h('div',{style:{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh',color:'var(--text-secondary)'}},'Loading...');
  if(!user)return h(AuthScreen,{onLogin:afterLogin});
  if(!groupId)return h(GroupSetup,{currentUser:user,onGroupReady:gid=>loadGroup(gid)});

  const pendingCount=0; // could compute from settlements

  const navTabs=[
    {id:'home',label:'Home',icon:'home'},
    {id:'add',label:'Add',icon:'plus'},
    {id:'history',label:'History',icon:'list'},
    {id:'settle',label:'Settle',icon:'settle'},
    {id:'profile',label:'Profile',icon:'user'},
  ];

  return h('div',{style:{display:'flex',flexDirection:'column',minHeight:'100vh'}},
    h(Toast,{msg:toast}),
    h('div',{style:css.screen},
      tab==='home'    &&h(Dashboard,   {groupId,currentUser:user,toast:showToast}),
      tab==='add'     &&h(AddExpense,  {groupId,currentUser:user,members,toast:showToast,onDone:()=>setTab('home')}),
      tab==='history' &&h(History,     {groupId,members,toast:showToast}),
      tab==='settle'  &&h(SettleScreen,{groupId,currentUser:user,toast:showToast}),
      tab==='profile' &&h(ProfileScreen,{groupId,currentUser:user,members,toast:showToast,onLogout:()=>{setUser(null);setGroupId(null);}})
    ),
    h('nav',{style:{position:'fixed',bottom:0,left:'50%',transform:'translateX(-50%)',width:'100%',maxWidth:430,
      background:'var(--bg-primary)',borderTop:'0.5px solid var(--border-light)',
      display:'flex',zIndex:20,padding:'8px 0 12px'}},
      navTabs.map(n=>h('button',{key:n.id,onClick:()=>setTab(n.id),
        style:{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:4,background:'none',border:'none',cursor:'pointer',padding:'4px 0'}},
        h('div',{style:{position:'relative'}},h(Icon,{name:n.icon,active:tab===n.id})),
        h('span',{style:{fontSize:10,color:tab===n.id?'#0F6E56':'var(--text-secondary)',fontWeight:tab===n.id?500:400}},n.label)
      ))
    )
  );
}

ReactDOM.render(h(App),document.getElementById('root'));
