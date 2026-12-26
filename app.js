const $=id=>document.getElementById(id),iso=d=>d.toISOString().slice(0,10),fmt=d=>d.split('-').reverse().join('.'),shift=(d,n)=>iso(new Date(+new Date(d)+86400000*n)),num=(n,p=2)=>n==null?'…':(n>=.5*10**-p?'+':'')+(Math.abs(n)<.5*10**-p?0:n).toFixed(p),pct=n=>num(n)+'%',rate=n=>n.toFixed(3),b=s=>'<bdi dir="ltr">'+s+'</bdi>',last=a=>a.at(-1)
const paths=['M20 10a8 8 0 1 0-2 8M20 4v6h-6','M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6','M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5','M4 5h8q4 0 4 4v6M4 5v15M9 10v10h7q4 0 4-4V5','M3 18l7-8 4 4 7-9m-6 0h6v6','M5 21V9l7-6 7 6v12H5m5 0v-7h4v7','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20']
const icon=i=>'<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>'
;['sync','upload','export'].forEach((id,i)=>$(id).insertAdjacentHTML('afterbegin',icon(i)))
$('raw').href='https://edge.boi.gov.il/FusionEdgeServer/sdmx/v2/data/dataflow/BOI.STATISTICS/EXR/1.0/RER_USD_ILS,RER_USD_ILS_LCLIMP,RER_USD_ILS_GLBLIMP?format=csv'
function setTheme(value,remember=false){
 document.documentElement.dataset.theme=value;
 for(let theme of ['light','dark'])$(theme).setAttribute('aria-pressed',String(theme===value));
 if(remember)try{localStorage.setItem('fx-theme',value)}catch{}
 if(typeof daily!=='undefined'&&daily.length){$('tip').hidden=true;draw()}
}
let data=[],mode=4,groups=[],daily=[],origin='',message='',custom=false
for(let theme of ['light','dark'])$(theme).onclick=()=>setTheme(theme,true)
setTheme(document.documentElement.dataset.theme||'light')
const modes=['יום','שבוע','חודש','3 חודשים','6 חודשים','שנה','הכול']
$('ranges').innerHTML=modes.map((s,i)=>'<button onclick="preset('+i+')">'+s+'</button>').join('')
function valid(a,r){return r[2]!=null&&r[3]!=null&&Math.abs(Math.log(r[1]/a[1])-r[2]-r[3])<=.0001000001}
function complete(){return data.findLast((r,i)=>i&&valid(data[i-1],r))||last(data)}
function preset(i){
 mode=i
 let end=complete()[0],d=new Date(end),day=d.getUTCDate()
 d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-([0,0,1,3,6,12,0][i]))
 d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()))
 $('to').value=end;$('from').value=[end,shift(end,-6),...Array(4).fill(shift(iso(d),1)),data[1][0]][i]
 if($('from').value<data[1][0])$('from').value=data[1][0]
 $('freq').value=['d','d','d','w','m','m','q'][i];render()
}
function agg(a){
 let s=a[0].base,e=last(a).s,ok=a.every(r=>r.ok),sum=k=>ok?a.reduce((v,r)=>v+r[k],0):null
 return {start:a[0].date,end:last(a).date,base:s,s,close:e,avg:a.reduce((v,r)=>v+r.s,0)/a.length,change:100*(e/s-1),log:100*Math.log(e/s),l:sum('l'),g:sum('g'),ok}
}
const months='ינו׳ פבר׳ מרץ אפר׳ מאי יוני יולי אוג׳ ספט׳ אוק׳ נוב׳ דצמ׳'.split(' ')
function key(d,f){return {d,w:shift(d,-new Date(d).getUTCDay()),m:d.slice(0,7),q:d.slice(0,4)+' Q'+Math.ceil(+d.slice(5,7)/3),y:d.slice(0,4)}[f]}
function label(g){let f=$('freq').value;return f==='m'?months[+g.start.slice(5,7)-1]+' '+g.start.slice(2,4):f==='d'||f==='w'?fmt(g.start).slice(0,5):key(g.start,f)}
function render(){
 $('tip').hidden=true
 let from=$('from').value,to=$('to').value,f=$('freq').value
 ;[...$('ranges').children].forEach((el,i)=>el.className=i===mode?'on':'')
 let newest=last(data),latestChange=pct((newest[1]/data.at(-2)[1]-1)*100)
 $('status').innerHTML='<div class="status-main"><span>שער יציג אחרון</span><strong dir="ltr">'+rate(newest[1])+'</strong><span dir="ltr">'+latestChange+'</span></div><div class="status-date"><span class="status-source">'+origin+'</span><span>שער '+b(fmt(newest[0]))+'</span><span>פירוק '+b(fmt(complete()[0]))+'</span></div>'
 daily=data.flatMap((r,i)=>i&&r[0]>=from&&r[0]<=to?[{date:r[0],base:data[i-1][1],prev:data[i-1][0],s:r[1],l:r[2]*100,g:r[3]*100,ok:valid(data[i-1],r)}]:[])
 let empty=!daily.length||!from||!to||from<data[1][0]||to>last(data)[0]
 document.querySelectorAll('.charts,.metrics,.table,.note').forEach(el=>el.style.display=empty?'none':'')
 if(empty){$('warn').textContent='בחרו טווח עם שער יציג בין '+fmt(data[1][0])+' לבין '+fmt(last(data)[0]);return}
 let a=agg(daily),missing=daily.filter(r=>!r.ok).length
 $('warn').textContent=[message,missing?'חסר פירוק תקין ב־'+missing+' ימי פרסום. השינוי בפועל כולל את כל הימים.':''].filter(Boolean).join(' · ')
 let buckets=new Map()
 daily.forEach(r=>{let k=key(r.date,f);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(r)})
 groups=[...buckets.values()].map(agg)
 let direction=a.change>0?'פיחות בשקל':a.change<0?'ייסוף בשקל':'ללא שינוי'
 $('metrics').innerHTML=[['שער בסוף התקופה',rate(a.close),'₪ לדולר · '+fmt(a.end),''],['שער ממוצע',rate(a.avg),'₪ לדולר · '+daily.length+' תצפיות',''],['שינוי בפועל',pct(a.change),direction,''],['תרומה מקומית',num(a.l),'נקודות אחוז','local'],['תרומה עולמית',num(a.g),'נקודות אחוז','global']].map(([title,v,desc,kind])=>'<article class="metric metric-'+kind+'"><div class="metric-label">'+(kind?'<i class="key '+kind+'"></i>':'')+title+'</div><strong>'+v+'</strong><small>'+desc+'</small></article>').join('')
 $('story').innerHTML=story(a,daily[0].prev)
 $('rows').innerHTML=groups.slice().reverse().map(g=>'<tr>'+[period(g),rate(g.base),rate(g.close),rate(g.avg),pct(g.change),num(g.l),num(g.g)].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')
 draw()
}
function story(a,baseDate){
 const dir=v=>v>0?'פיחות':v<0?'ייסוף':'ללא שינוי'
 let s='בין '+b(fmt(baseDate))+' ל־'+b(fmt(a.end))+' '+(a.change?'נרשם '+dir(a.change)+' בשקל של '+b(Math.abs(a.change).toFixed(2)+'%'):'השער נותר ללא שינוי')+'. '
 if(!a.ok)return s+'אין די נתונים לחישוב התרומות לכל התקופה.'
 const magnitude=v=>b(Math.abs(v).toFixed(2))+' נקודות אחוז'
 const share=(v,total)=>b((100*Math.abs(v)/total).toFixed(1)+'%')
 if(a.l*a.g<0){
  const local=Math.abs(a.l)>=Math.abs(a.g),major=local?'המקומיים':'העולמיים',minor=local?'העולמיים':'המקומיים',v=local?a.l:a.g,u=local?a.g:a.l
  return s+'לפי אומדני בנק ישראל, הגורמים '+major+' תרמו ל'+dir(v)+' כ־'+magnitude(v)+', והגורמים '+minor+' תרמו ל'+dir(u)+' כ־'+magnitude(u)+(Math.abs(v)===Math.abs(u)?' וקיזזו במלואה את ההשפעה.':' וקיזזו חלק מההשפעה.')
 }
 const total=Math.abs(a.l)+Math.abs(a.g)
 if(!total)return s+'לפי אומדני בנק ישראל, לא נרשמה תרומה מצטברת של הגורמים המקומיים או העולמיים לשינוי בשער.'
 const direction=dir(a.l||a.g)
 const clause=(v,full)=>v?'תרמו ל'+direction+' כ־'+magnitude(v)+' ('+share(v,total)+(full?' מסך התרומות':'')+')':'לא תרמו לשינוי בשער ('+share(v,total)+(full?' מסך התרומות':'')+')'
 return s+'לפי אומדני בנק ישראל, הגורמים המקומיים '+clause(a.l,true)+', והגורמים העולמיים '+clause(a.g,false)+'.'
}
function period(g){return (g.start===g.end?'':fmt(g.start)+' – ')+fmt(g.end)}
function axis(v,minimum,fallback){
 let lo=Math.min(...v),hi=Math.max(...v),span=hi-lo||fallback,unit=10**Math.floor(Math.log10(span/5))
 let tick=Math.max(minimum,[1,1.5,2,2.5,3,4,5,6,8,10].find(i=>i*unit>=span/5)*unit)
 if(lo===hi){hi+=tick;lo-=tick}
 return {tick,min:Math.floor(lo/tick),max:Math.ceil(hi/tick)}
}
function draw(){
 if(!$('bars').clientWidth||!daily.length)return
 const palette=getComputedStyle(document.documentElement),color=name=>palette.getPropertyValue('--'+name).trim()
 const combined=$('view').value==='combined'
 $('rate-key').hidden=!combined
 $('bar-foot').textContent=combined?'עמודות: תרומות לשינוי (נ״א, ציר שמאלי) · נקודה: שער יציג בסוף התקופה (₪, ציר ימני)':'תרומות לשינוי בשער לפי אומדני בנק ישראל (נ״א לוגריתמיות)'
 let points=[[daily[0].prev,daily[0].base],...daily.map(r=>[r.date,r.s])],values=points.map(p=>p[1])
 const selected=daily.map(r=>r.s),avg=selected.reduce((a,v)=>a+v,0)/selected.length
 $('extrema').innerHTML='<span>נמוך <b dir="ltr">'+rate(Math.min(...selected))+'</b></span><span>גבוה <b dir="ltr">'+rate(Math.max(...selected))+'</b></span><span>ממוצע <b dir="ltr">'+rate(avg)+'</b></span>'
 $('baseline').innerHTML='שער בסיס '+b(rate(values[0]))+' · '+b(fmt(points[0][0]))
 const tipRow=(name,value)=>'<div class="tip-row"><span>'+name+'</span><bdi dir="ltr">'+value+'</bdi></div>'
 for(let bar of [true,false]){
 let el=$(bar?'bars':'line'),W=el.clientWidth,H=el.clientHeight,L=44,R=W-(bar&&combined?48:16),T=34,B=H-32,items=bar?groups:points,N=items.length
 if(R<=L||!N)continue
 let step=(R-L)/(bar?N:Math.max(1,N-1)),x=i=>L+step*(i+(bar?.5:0)),v=bar?[0,...groups.flatMap(g=>g.ok?[g.l,g.g,g.l+g.g]:[])]:values
 let ax=axis(v,.001,bar?.1:.004)
 let scale=(a,n)=>B-(B-T)*(n/a.tick-a.min)/(a.max-a.min)
 let y=n=>scale(ax,n)
 let rx=bar&&combined?axis(groups.map(g=>g.close),.001,.015):null
 let yRate=n=>scale(rx,n)
 let out='',txt=(a,c,t,anchor='middle',fill=color('muted'),bold=400,halo=false)=>'<text x="'+a+'" y="'+c+'" text-anchor="'+anchor+'" font-size="11" fill="'+fill+'" '+(halo?'paint-order="stroke" stroke="'+color('paper')+'" stroke-width="3.2" stroke-linejoin="round"':'')+' font-weight="'+bold+'">'+t+'</text>'
 if(bar)out+=txt(L,14,'נ״א','start',color('muted'),600)
 for(let i=ax.min;i<=ax.max;i++){let h=y(i*ax.tick);out+='<path stroke="'+(i?color('grid'):color('zero'))+'" d="M'+L+' '+h+'H'+R+'"/>'+txt(L-8,h+4,bar?+((i*ax.tick).toFixed(4)):(i*ax.tick).toFixed(3),'end')}
 if(rx){
  out+=txt(R,14,'₪ לדולר','end',color('muted'),600)
  for(let i=rx.min;i<=rx.max;i++){let h=yRate(i*rx.tick);out+='<path stroke="'+color('zero')+'" d="M'+R+' '+h+'h4"/>'+txt(R+8,h+4,(i*rx.tick).toFixed(3),'start')}
 }
 if(!bar){
 let path=values.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join('')
 out+='<defs><linearGradient id="fill" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="'+color('line-series')+'" stop-opacity=".15"/><stop offset="1" stop-color="'+color('line-series')+'" stop-opacity=".015"/></linearGradient></defs><path fill="url(#fill)" d="'+path+' V'+B+' H'+L+'Z"/><path stroke="'+color('line-series')+'" stroke-width="2.4" stroke-linejoin="round" fill="none" d="'+path+'"/><circle cx="'+R+'" cy="'+y(last(values))+'" r="5" stroke="'+color('paper')+'" stroke-width="1.6" fill="'+color('line-series')+'"/>'
 }
 let labels=Math.max(2,Math.floor((R-L)/58)),indices=new Set(Array.from({length:labels},(_,i)=>Math.round((N-1)*i/(labels-1))))
 let marks=''
 items.forEach((g,i)=>{
 let a=x(i),w=Math.min(54,step*.60)
 if(bar&&g.ok){
 let base=g.l*g.g>0?g.l:0
 for(let [start,end,barColor] of [[0,g.l,color('local')],[base,base+g.g,color('global')]])out+='<rect x="'+(a-w/2)+'" width="'+w+'" y="'+Math.min(y(start),y(end))+'" height="'+Math.abs(y(start)-y(end))+'" fill="'+barColor+'"/>'
 }else if(bar&&step>15)out+=txt(a,y(0)-8,'…')
 if(bar&&combined){
 let h=yRate(g.close),r=Math.max(1,Math.min(4.5,step*.31))
 marks+='<circle cx="'+a+'" cy="'+h+'" r="'+r+'" fill="'+color('dot')+'" stroke="'+color('paper')+'" stroke-width="'+(step>10?1.3:.0)+'"/>'
 if(step>48)marks+=txt(a,h<T+12?h+16:h-10,rate(g.close),'middle',color('ink'),700,true)
 }
 if(indices.has(i))out+=txt(a,H-7,bar?label(g):fmt(g[0]).slice(0,5),a>W-25?'end':'middle')
 })
 el.innerHTML='<svg role="img" aria-label="'+(bar?combined?'תרומות לשינוי ושער יציג בסוף התקופה':'תרומות לשינוי בשער':'שער הדולר היציג')+'">'+out+marks+'<g class="cursor" visibility="hidden"><path d="M0 '+T+'V'+B+'" stroke="'+color('zero')+'" stroke-dasharray="3 3"/></g></svg>'
 const onMove=e=>{
 let i=Math.min(N-1,Math.max(0,Math.round((e.clientX-el.getBoundingClientRect().left-x(0))/step))),g=items[i],tip=$('tip'),c=el.querySelector('.cursor')
 c.setAttribute('visibility','visible');c.setAttribute('transform','translate('+x(i)+' 0)')
 tip.innerHTML='<div class="tip-title">'+b(bar?period(g):fmt(g[0]))+'</div>'+(bar?tipRow('שער סוף תקופה',rate(g.close))+tipRow('שער ממוצע',rate(g.avg))+tipRow('שינוי בפועל',pct(g.change))+'<div class="tip-divider"></div>'+(g.ok?tipRow('תרומה מקומית (נ״א)',num(g.l))+tipRow('תרומה עולמית (נ״א)',num(g.g)):'פירוק חסר') :tipRow('שער יציג',rate(g[1])))
 tip.hidden=false;tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,e.clientX+14))+'px';tip.style.top=Math.max(6,Math.min(innerHeight-tip.offsetHeight-8,e.clientY-60))+'px'
 }
 el.onpointermove=onMove;el.onpointerdown=onMove
 el.onpointerleave=()=>{$('tip').hidden=true;el.querySelector('.cursor').setAttribute('visibility','hidden')}
 }
}
function field(v){
 let s=String(v??'').trim().toUpperCase()
 if(/LCLIMP|השפעה מקומית|תרומה מקומית|^LOCAL$/.test(s))return 2
 if(/GLBLIMP|השפעה עולמית|תרומה עולמית|^GLOBAL$/.test(s))return 3
 if(/RER_USD_ILS$|שער יציג|שער חליפין יציג|^USD.ILS$|^RATE$/.test(s))return 1
 return 0
}
function day(v){
 if(typeof v==='number'&&v>40000&&v<80000)return shift('1899-12-30',v)
 let s=String(v??'').trim(),m=s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/)
 if(m)s=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')
 return /^20\d\d-\d\d-\d\d$/.test(s)&&isFinite(+new Date(s))&&iso(new Date(s))===s&&s>='2020-12-31'?s:null
}
function parse(matrix,map,sheet=''){
 let cols=[],dates=[],dateCol=0,code=-1,value=-1
 for(let row of matrix){
 let names=row.map(x=>String(x).trim().toUpperCase()),t=names.findIndex(x=>/^(TIME_PERIOD|DATE|תאריך|תקופה)$/.test(x)),k=names.indexOf('SERIES_CODE'),o=names.indexOf('OBS_VALUE')
 if(t>=0)dateCol=t
 if(k>=0&&o>=0){code=k;value=o;continue}
 let d=day(row[dateCol])
 function put(date,id,v){
 if(!date||!id||v==null||String(v).trim()==='')return
 let n=Number(String(v).trim().replace('%',''))/(String(v).includes('%')?100:1)
 if(!isFinite(n)||id===1&&(n<1||n>10)||id!==1&&Math.abs(n)>1)return
 if(!map.has(date))map.set(date,{})
 map.get(date)[id]=n
 }
 if(d){
 if(code>=0)put(d,field(row[code]),row[value])
 else if(cols.some(Boolean))cols.forEach((id,i)=>put(d,id,row[i]))
 else put(d,field(sheet.trim().replace(/\.[a-z]+$/i,'')),row[1])
 continue
 }
 let ids=row.map(field),ds=row.map(day)
 if(ds.some(Boolean)){dates=ds;continue}
 if(dates.length&&ids.some(Boolean)){dates.forEach((dt,i)=>put(dt,ids.find(Boolean),row[i]));continue}
 if(ids.some(Boolean))cols=ids
 }
}
function merge(base,map){
 let m=new Map(base.map(r=>[r[0],r.slice()]))
 for(let [d,v] of map)m.set(d,Object.assign(m.get(d)||[d,null,null,null],v))
 return [...m.values()].filter(r=>r[1]).sort((a,b)=>a[0].localeCompare(b[0]))
}
function show(reset=true){
 for(let id of ['from','to']){$(id).min=data[1][0];$(id).max=last(data)[0]}
 if(reset&&mode>=0)preset(mode);else render()
}
function save(){try{localStorage.fx26=JSON.stringify({data,custom})}catch{message='לא ניתן לשמור נתונים בדפדפן זה.'}}
async function upload(files){
 try{
 let map=new Map()
 for(let file of files){
 let bytes=await file.arrayBuffer()
 let wb=XLSX.read(/\.csv$/i.test(file.name)?new TextDecoder().decode(bytes):bytes,{type:/\.csv$/i.test(file.name)?'string':'array',raw:true})
 for(let name of wb.SheetNames)parse(XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:null}),map,name+' '+file.name)
 }
 let next=merge(data,map)
 if(!map.size||![...map.keys()].some(d=>next.some(r=>r[0]===d)))throw Error()
 let bad=next.filter((r,i)=>i&&r[2]!=null&&r[3]!=null&&!valid(next[i-1],r))
 if(bad.length)throw Error('בדקו את יחידות התרומות ואת רציפות השערים סביב '+fmt(bad[0][0])+'. הנתונים הקודמים נשמרו.')
 let freq=$('freq').value;data=next;custom=true;origin='ייבוא מקומי';message='נקלטו נתונים עבור '+map.size+' תאריכים. התאריך האחרון בקובץ הוא '+fmt([...map.keys()].sort().at(-1))+'.';save();show();$('freq').value=freq;render();$('modal').close()
 }catch(e){$('error').textContent=e.message.startsWith('בדקו')?e.message:'לא זוהו נתונים מתאימים. בדקו את התאריכים, הקודים והכותרות.'}
 $('files').value=''
}
async function sync(auto=false){
 if($('sync').disabled||auto&&custom)return
 $('sync').disabled=true
 try{
 let res=await fetch('base.json',{cache:'no-store',signal:AbortSignal.timeout(22000)})
 if(!res.ok)throw Error()
 let next=await res.json()
 if(!Array.isArray(next)||next.length<1400||!custom&&last(next)[0]<last(data)[0]||next.filter((r,i)=>i&&valid(next[i-1],r)).length<1400)throw Error()
 if(auto&&custom)return
 let follow=mode>=0&&$('to').value===complete()[0],freq=$('freq').value
 data=next;custom=false;origin='נתוני בנק ישראל (GitHub Pages)';message=auto?'':'נטענו הנתונים האחרונים שפורסמו לאתר.';save();show(follow);$('freq').value=freq;render()
 }catch{if(!custom){origin='עותק שמור של נתוני הבנק';message='טעינת הנתונים המעודכנים מהאתר לא הושלמה. אפשר לייבא קובץ מעודכן.'}else message='הרענון נכשל. נתוני הייבוא נשמרו.';render()}
 finally{$('sync').disabled=false}
}
$('sync').onclick=()=>sync()
$('upload').onclick=()=>{$('error').textContent='';$('modal').showModal()}
$('files').onchange=e=>upload(e.target.files)
$('drop').ondragover=e=>e.preventDefault()
$('drop').ondrop=e=>{e.preventDefault();upload(e.dataTransfer.files)}
$('freq').onchange=render
$('view').onchange=()=>{
 $('tip').hidden=true;draw();try{localStorage.setItem('fx-chart-view',$('view').value)}catch{}
}
try{let saved=localStorage.getItem('fx-chart-view');if(['bars','combined'].includes(saved))$('view').value=saved}catch{}
for(let id of ['from','to'])$(id).onchange=()=>{mode=-1;render()}
$('export').onclick=()=>{
 let wb=XLSX.utils.book_new()
 for(let [name,list] of [['סיכום',[agg(daily)]],['תקופות',groups],['יומי',daily.map(r=>agg([r]))]]){
 let sheet=XLSX.utils.aoa_to_sheet([['מתאריך','עד תאריך','שער בסיס','שער סיום','שער ממוצע','שינוי בפועל (%)','מקומי (נ״א)','עולמי (נ״א)','שינוי לוגריתמי (%)'],...list.map(g=>[g.start,g.end,g.base,g.close,g.avg,g.change,g.l,g.g,g.log])])
 sheet['!cols']=Array(9).fill({wch:21});XLSX.utils.book_append_sheet(wb,sheet,name)
 }
 XLSX.writeFile(wb,'USD_ILS_'+daily[0].date+'_'+last(daily).date+'.xlsx')
}
window.onresize=draw
async function init(){
 let base=await (await fetch('base.json')).json()
 data=base;origin='נתוני בנק ישראל'
 try{let cache=JSON.parse(localStorage.fx26);if(cache.custom||last(cache.data)[0]>=last(base)[0]){data=cache.data;custom=cache.custom;if(custom)origin='ייבוא מקומי'}}catch{}
 show();sync(true);setInterval(()=>sync(true),3600000)
}
init()

// Chart appearance is local to this browser. Theme defaults remain dynamic.
function setupAppearance(){
 const root=document.documentElement, legend=$('rate-key').parentElement
 const keys=['local','global','dot'], names=['מקומי','עולמי','שער בסוף התקופה (ציר ימני)']
 const spans=[...legend.children], storageKey='fx-appearance-v1'
 const editor=document.createElement('dialog')
 editor.id='appearance'
 editor.setAttribute('aria-labelledby','style-title')
 editor.innerHTML=`<style>
 #appearance{width:430px;color:var(--ink);padding:22px;box-sizing:border-box;border-radius:14px}
 #appearance .appearance-row{display:grid;grid-template-columns:1fr 46px;gap:12px;margin-top:14px;align-items:end}
 #appearance label{font-size:13px;color:var(--muted);min-width:0}
 #appearance input{display:block;margin:4px 0 0;height:40px;width:100%;box-sizing:border-box}
 #appearance input[type=color]{padding:3px;cursor:pointer}
 #appearance .flex{margin-top:22px;gap:8px}
 #appearance button{font-size:13px}
 #appearance .save-style{background:var(--ink);color:var(--paper)}
 #appearance-open{margin-inline-start:auto;font-size:12px;padding:4px 10px;min-height:30px;height:auto}
 @media print{#appearance-open,#appearance{display:none}}
 </style>
 <h2 id="style-title">צבעים ומקרא</h2>
 ${['גורמים מקומיים','גורמים עולמיים','שער בסוף התקופה'].map((label,i)=>`<div class="appearance-row"><label>${label}<input maxlength="38" id="label-${i}" dir="auto" placeholder="${names[i]}"></label><input type="color" id="paint-${i}" aria-label="צבע עבור ${label}"></div>`).join('')}
 <div class="flex"><button id="reset-style">איפוס לברירת המחדל</button><div class="actions"><button id="cancel-style">ביטול</button><button class="save-style" id="save-style">שמירה</button></div></div>`
 document.body.append(editor)
 legend.insertAdjacentHTML('beforeend','<button id="appearance-open">צבעים ומקרא</button>')
 let prefs={}
 try{prefs=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
 function apply(){
  keys.forEach((key,i)=>{
   const entry=prefs[key]||{},prop='--'+key
   if(/^#[0-9a-f]{6}$/i.test(entry.paint))root.style.setProperty(prop,entry.paint)
   else root.style.removeProperty(prop)
   spans[i].lastChild.textContent=typeof entry.label==='string'&&entry.label.trim()?entry.label.slice(0,38):names[i]
  })
  $('tip').hidden=true
  if(daily.length)draw()
 }
 function fill(){
  keys.forEach((key,i)=>{
   $('label-'+i).value=spans[i].lastChild.textContent
   $('paint-'+i).value=getComputedStyle(root).getPropertyValue('--'+key).trim()
  })
 }
 apply()
 $('appearance-open').onclick=()=>{fill();editor.showModal()}
 $('cancel-style').onclick=()=>editor.close()
 function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(prefs))}catch{}
  apply();editor.close()
 }
 $('reset-style').onclick=()=>{prefs={};save()}
 $('save-style').onclick=()=>{
  keys.forEach((key,i)=>{
   const paint=$('paint-'+i).value, previous=getComputedStyle(root).getPropertyValue('--'+key).trim()
   prefs[key]={label:$('label-'+i).value.trim(),paint:paint===previous?prefs[key]?.paint:paint}
  })
  save()
 }
}
setupAppearance()
