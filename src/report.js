(function(){
 'use strict';
 const M=window.LetterModels, data=JSON.parse(document.getElementById('report-data').textContent);
 const $=id=>document.getElementById(id);
 let state=M.normalize(), preset='scarcity';
 const signed=x=>`${x>=0?'+':''}${Math.round(x*100).toLocaleString('en-US')}%`;
 const num=x=>Number(x.toFixed(2)).toLocaleString('en-US');
 const controls=[...document.querySelectorAll('input[data-param]')];
 const rsiIds=['p','speed','elasticity','feedback','compute','cap','pacing','threshold','lag'];
 const investIds=Object.keys(M.specs).filter(k=>!rsiIds.includes(k));
 function outputValue(k,v){
  if(k==='cliff') return v>=8?'No cutoff':`Year ${v}`;
  return `${num(v)}${M.specs[k].unit==='%'?'%':M.specs[k].unit?' '+M.specs[k].unit:''}`;
 }
 function syncControls(){
  controls.forEach(el=>{el.value=state[el.dataset.param];const formatted=outputValue(el.dataset.param,state[el.dataset.param]);$(`out-${el.dataset.param}`).textContent=formatted;el.setAttribute('aria-valuetext',formatted);});
  document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===preset)));
  $('scenario-description').textContent=preset?M.presets[preset].description:'Custom assumptions. Research and investment parameters are independently editable; no empirical mapping is implied.';
 }
 function dimensions(svg,baseHeight){
  const w=svg.getBoundingClientRect().width<420?450:650;
  svg.setAttribute('viewBox',`0 0 ${w} ${baseHeight}`);
  return {w,h:baseHeight,left:52,right:20,top:22,bottom:44};
 }
 function scaleMax(value){if(value<=0)return 1;const pow=10**Math.floor(Math.log10(value));return Math.ceil(value/pow/2)*pow*2;}
 function rsiChart(result,reference){
  const svg=$('rsi-chart'),d=dimensions(svg,340),{w,h,left,right,top,bottom}=d;
  const ymax=scaleMax(Math.max(result.points[72].progress,reference.points[72].progress,6,state.threshold)*1.08);
  const X=m=>left+m/72*(w-left-right),Y=v=>h-bottom-v/ymax*(h-top-bottom);
  const line=pts=>pts.map((p,i)=>`${i?'L':'M'}${X(p.month).toFixed(2)},${Y(p.progress).toFixed(2)}`).join(' ');
  let html=`<title id="rsi-chart-title">Illustrative cumulative AI progress</title><desc id="rsi-chart-desc">Selected parameters produce ${result.year2027.toFixed(2)} historical progress-years during 2027. Capability milestone: ${M.quarter(result.techMonth)}. Deployment: ${M.quarter(result.deploymentMonth)}. No estimated probabilities.</desc>`;
  for(let i=0;i<=4;i++){const y=ymax*i/4;html+=`<line class="grid" x1="${left}" y1="${Y(y)}" x2="${w-right}" y2="${Y(y)}"/><text text-anchor="end" x="${left-10}" y="${Y(y)+4}">${num(y)}</text>`;}
  const step=w<600?24:12;
  for(let month=0;month<=72;month+=step)html+=`<text text-anchor="middle" x="${X(month)}" y="${h-18}">${2027+month/12}</text>`;
  html+=`<path class="baseline" d="${line([{month:0,progress:0},{month:72,progress:6}])}"/><path class="reference" d="${line(reference.points)}"/><path class="current" d="${line(result.points)}"/>`;
  html+=`<line x1="${left}" y1="${Y(state.threshold)}" x2="${w-right}" y2="${Y(state.threshold)}" stroke="#edc27c" stroke-width="1" stroke-dasharray="3 5"/><text x="${left+8}" y="${Math.max(top+11,Y(state.threshold)-8)}" style="fill:#edc27c">User milestone: ${num(state.threshold)}</text>`;
  if(result.techMonth!==null)html+=`<circle cx="${X(result.techMonth)}" cy="${Y(state.threshold)}" r="4" fill="#edc27c"/>`;
  svg.innerHTML=html;
 }
 function renderRSI(){
  const result=M.path(state),reference=M.path(state,0);
  $('rsi-progress').textContent=`${result.year2027.toFixed(2)}×`;
  $('rsi-tech').textContent=M.quarter(result.techMonth);
  $('rsi-deploy').textContent=M.quarter(result.deploymentMonth);
  $('rsi-caption').textContent=`By January 2033: ${result.points[72].progress.toFixed(1)} cumulative progress-years, versus ${reference.points[72].progress.toFixed(1)} with the same inputs and no automation feedback. Final pace: ${result.endRate.toFixed(2)}× baseline. A milestone or deployment past January 2033 is shown as “Beyond horizon”.`;
  rsiChart(result,reference);
 }
 function cashChart(result){
  const svg=$('cash-chart'),d=dimensions(svg,320),{w,h,left,right,top,bottom}=d;
  const vals=result.assets.flatMap(a=>a.flows.map(f=>f.fcf));
  const max=scaleMax(Math.max(100,...vals)*1.07),min=Math.min(0,...vals)*1.15,range=max-min;
  const X=t=>left+(t-1)/6*(w-left-right),Y=v=>h-bottom-(v-min)/range*(h-top-bottom);
  let html='<title id="cash-chart-title">Annual enterprise free cash flow</title><desc id="cash-chart-desc">Normalized annual cash flows for a frontier lab, an existing compute fleet and a memory supplier. The selected obsolescence cutoff ends cash flows. These are hypothetical businesses.</desc>';
  for(let i=0;i<=4;i++){const v=min+range*i/4;html+=`<line class="grid" x1="${left}" y1="${Y(v)}" x2="${w-right}" y2="${Y(v)}"/><text text-anchor="end" x="${left-8}" y="${Y(v)+4}">${Math.round(v).toLocaleString('en-US')}</text>`;}
  if(min<0)html+=`<line x1="${left}" x2="${w-right}" y1="${Y(0)}" y2="${Y(0)}" stroke="#eba0a6"/>`;
  result.assets.forEach((a,i)=>{
   html+=`<path d="${a.flows.map((f,j)=>`${j?'L':'M'}${X(f.year).toFixed(2)},${Y(f.fcf).toFixed(2)}`).join(' ')}" fill="none" stroke="${a.color}" stroke-width="${i===0?3:2.4}" ${i===1?'stroke-dasharray="7 5"':i===2?'stroke-dasharray="2 4"':''}/>`;
  });
  for(let t=1;t<=7;t++)if(w>=600||t%2===1)html+=`<text text-anchor="middle" x="${X(t)}" y="${h-18}">Y${t}</text>`;
  svg.innerHTML=html;
 }
 function financingText(a){
  const flags=[];
  if(a.stressYears.length)flags.push(`FCF shortfall: Y${a.stressYears.join(', Y')}`);
  else flags.push(a.debt===0?'No modeled debt':'Productive-year interest covered');
  if(a.strandedDebt)flags.push('Debt still outstanding at cutoff');
  return flags.map((x,i)=>`<span${i||a.stressYears.length?' class="coverage-flag"':''}>${x}</span>`).join('');
 }
 function renderInvestments(){
  const result=M.investment(state);
  $('investment-results').innerHTML=result.assets.map(a=>`<tr><th scope="row">${a.name}<span class="small" style="display:block">Entry EV ${num(a.entryEV)}; equity paid ${num(a.paidEquity)}</span></th><td><span class="large-number ${a.gap>=0?'gain':'loss'}">${signed(a.gap)}</span><span class="small" style="display:block">Equity PV ${num(a.equityValue)}</span></td><td>${a.payback===null?'Not within seven years':`Year ${a.payback}`}<span class="small" style="display:block">Undiscounted FCFF</span></td><td>${financingText(a)}</td></tr>`).join('');
  cashChart(result);
  $('investment-caption').textContent=`Last productive year: ${state.cliff>=8?'no cutoff in seven-year horizon':`year ${state.cliff}`}. Discount rate ${num(state.discount)}%; opening net debt ${num(state.debt)}% of entry EV. Terminal values ${result.assets.every(a=>a.terminal===0)?'are zero under this scenario':'use the selected year-seven cash-flow multiple'}. Funding gaps are flagged, not resolved by the model.`;
  renderSensitivity();
 }
 function renderSensitivity(){
  const asset=$('sensitivity-asset').value;
  const demands=[0,25,50,75,100],supplies=[10,25,50,75,100];
  $('sensitivity-body').innerHTML=supplies.map(s=>`<tr><th scope="row">${s}% supply</th>${demands.map(d=>{
   const a=M.investment({...state,demand:d,supply:s}).assets.find(x=>x.id===asset),cls=a.gap>.05?'pos':a.gap<-.05?'neg':'neutral';
   return `<td class="${cls}">${signed(a.gap)}</td>`;
  }).join('')}</tr>`).join('');
 }
 function renderAll(){syncControls();renderRSI();renderInvestments();}
 controls.forEach(el=>el.addEventListener('input',()=>{
  const k=el.dataset.param;state=M.normalize({...state,[k]:Number(el.value)});preset=null;syncControls();
  if(rsiIds.includes(k))renderRSI();else renderInvestments();
 }));
 document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>{preset=b.dataset.preset;state=M.normalize(M.presets[preset].values);renderAll();}));
 $('sensitivity-asset').addEventListener('change',renderSensitivity);
 let expandAll=false;
 function filterClaims(){
  const query=$('claim-search').value.trim().toLocaleLowerCase(),axis=$('claim-axis').value,status=$('claim-status').value;
  let n=0;
  document.querySelectorAll('.claim').forEach(el=>{
   const match=(!query||el.textContent.toLocaleLowerCase().includes(query))&&(axis==='all'||el.dataset.axis===axis)&&(status==='all'||el.dataset.status===status);
   el.hidden=!match;if(match)n++;
  });
  $('claim-count').textContent=`Showing ${n} of ${data.claims.length} claims`;
  $('claims-empty').hidden=n!==0;
 }
 $('claim-search').addEventListener('input',filterClaims);
 ['claim-axis','claim-status'].forEach(id=>$(id).addEventListener('change',filterClaims));
 $('reset-claims').addEventListener('click',()=>{$('claim-search').value='';$('claim-axis').value='all';$('claim-status').value='all';filterClaims();});
 $('expand-claims').addEventListener('click',()=>{
  expandAll=!expandAll;
  document.querySelectorAll('.claim:not([hidden])').forEach(el=>el.open=expandAll);
  $('expand-claims').textContent=expandAll?'Collapse visible claims':'Expand visible claims';
  $('expand-claims').setAttribute('aria-expanded',String(expandAll));
 });
 document.querySelectorAll('a[href^="#claim-"]').forEach(a=>a.addEventListener('click',()=>{
  $('claim-search').value='';$('claim-axis').value='all';$('claim-status').value='all';filterClaims();
  const target=document.querySelector(a.getAttribute('href'));if(target)target.open=true;
 }));
 let toastTimer;
 function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4500);}
 $('save-scenario').addEventListener('click',()=>{
  const report={schema:'letter5-educational-scenario-v1',evidenceAsOf:'2026-12-03',description:data.scenario_scope,parameters:state,research:M.path(state),investment:M.investment(state)};
  const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='letter5-scenario.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Scenario parameters and calculated outputs exported.');
 });
 $('share-scenario').addEventListener('click',()=>{
  const payload=encodeURIComponent(JSON.stringify({v:1,p:state}));history.replaceState(null,'',`#scenario=${payload}`);toast('Current assumptions saved in this page’s URL. Copy the URL to reuse the state with this report.');
 });
 function loadHash(){
  if(!location.hash.startsWith('#scenario='))return;
  try{const saved=JSON.parse(decodeURIComponent(location.hash.slice(10)));if(saved.v!==1||typeof saved.p!=='object'||!saved.p)throw Error('format');state=M.normalize(saved.p);preset=null;}
  catch{toast('Scenario URL could not be read. Default assumptions are shown.');}
 }
 let printDetails=[],printClaims=[];
 window.addEventListener('beforeprint',()=>{
  printDetails=[...document.querySelectorAll('details')].map(el=>[el,el.open]);
  printClaims=[...document.querySelectorAll('.claim')].map(el=>[el,el.hidden]);
  document.querySelectorAll('details').forEach(el=>el.open=true);
  document.querySelectorAll('.claim').forEach(el=>el.hidden=false);
 });
 window.addEventListener('afterprint',()=>{printDetails.forEach(([el,open])=>el.open=open);printClaims.forEach(([el,hidden])=>el.hidden=hidden);});
 $('print-report').addEventListener('click',()=>window.print());
 let ticking=false;
 function scrollState(){
  const max=document.documentElement.scrollHeight-innerHeight;
  $('read-progress').style.width=`${max>0?Math.min(100,scrollY/max*100):100}%`;
  const navs=[...document.querySelectorAll('.rail nav a')];let active=navs[0];
  navs.forEach(a=>{const target=document.querySelector(a.getAttribute('href'));if(target&&target.getBoundingClientRect().top<150)active=a;});
  navs.forEach(a=>{a.classList.toggle('active',a===active);if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});ticking=false;
 }
 window.addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(scrollState);ticking=true;}},{passive:true});
 let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{renderRSI();renderInvestments();},150);});
 loadHash();renderAll();scrollState();
 window.LetterReport={getState:()=>({...state}),setState:p=>{state=M.normalize(p);preset=null;renderAll();},getPreset:()=>preset,filterClaims};
})();
