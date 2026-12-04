/* Educational sensitivity models. No observed-data fitting or implied probabilities. */
(function(root){
 'use strict';
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const specs={
  p:{label:'Initially automatable research share',min:0,max:99,step:1,value:85,unit:'%'},
  speed:{label:'Speedup on automated tasks',min:1,max:40,step:1,value:20,unit:'×'},
  elasticity:{label:'Research-to-algorithm conversion elasticity',min:.1,max:1,step:.05,value:.85,unit:''},
  feedback:{label:'Automation feedback per progress-year',min:0,max:.8,step:.05,value:.3,unit:''},
  compute:{label:'Physical compute growth per year',min:1,max:5,step:.1,value:3,unit:'×'},
  cap:{label:'Maximum feasible annual progress rate',min:.5,max:10,step:.5,value:6,unit:'× baseline'},
  pacing:{label:'Progress withheld or delayed by pacing',min:0,max:80,step:5,value:10,unit:'%'},
  threshold:{label:'User-defined capability milestone',min:2,max:15,step:.5,value:6,unit:'progress-years'},
  lag:{label:'Lag from milestone to usable deployment',min:0,max:36,step:3,value:6,unit:'months'},
  demand:{label:'Growth in paid useful work per year',min:-20,max:100,step:5,value:65,unit:'%'},
  supply:{label:'Quality-adjusted infrastructure supply growth',min:0,max:100,step:5,value:35,unit:'%'},
  priceElasticity:{label:'Scarcity-price sensitivity',min:0,max:1.5,step:.1,value:.8,unit:''},
  labMargin:{label:'Lab cash margin before reinvestment',min:10,max:70,step:5,value:45,unit:'%'},
  erosion:{label:'Annual lab realized-price erosion',min:0,max:40,step:5,value:5,unit:'%'},
  reinvest:{label:'Reinvestment charge',min:0,max:40,step:5,value:15,unit:'% of base'},
  cliff:{label:'Last productive year before obsolescence',min:2,max:8,step:1,value:6,unit:'year'},
  discount:{label:'Enterprise discount rate',min:5,max:30,step:1,value:15,unit:'%'},
  debt:{label:'Opening net debt / entry enterprise value',min:0,max:70,step:5,value:20,unit:'%'},
  interest:{label:'Debt interest rate for coverage check',min:3,max:20,step:1,value:10,unit:'%'},
  dilution:{label:'Annual equity dilution haircut',min:0,max:10,step:1,value:3,unit:'%'},
  terminal:{label:'Terminal multiple of year-seven cash flow',min:0,max:20,step:1,value:8,unit:'×'},
  entryLab:{label:'Lab entry EV / current annual revenue',min:1,max:25,step:.5,value:10,unit:'×'},
  entryCompute:{label:'Compute entry EV / current annual revenue',min:.5,max:10,step:.5,value:3,unit:'×'},
  entryMemory:{label:'Memory entry EV / current annual revenue',min:.5,max:10,step:.5,value:2.5,unit:'×'}
 };
 const defaults=Object.fromEntries(Object.entries(specs).map(([k,v])=>[k,v.value]));
 function normalize(raw={}){
  const p={...defaults};
  for(const [k,s] of Object.entries(specs)){
   if(raw[k]!==undefined && typeof raw[k]==='number' && Number.isFinite(raw[k])) p[k]=clamp(raw[k],s.min,s.max);
  }
  p.cliff=Math.round(p.cliff);
  return p;
 }
 function rate(p,progress,feedback){
  const p0=p.p/100;
  const automated=.995-(.995-p0)*Math.exp(-feedback*progress);
  const speed=1/(1-automated+automated/p.speed);
  const algorithmRate=Math.pow(speed,p.elasticity);
  const gross=(Math.log(p.compute)+Math.log(3)*algorithmRate)/(2*Math.log(3));
  return {automated,speed,algorithmRate,rate:Math.min(p.cap,gross)*(1-p.pacing/100)};
 }
 function path(raw={},feedbackOverride){
  const p=normalize(raw),f=feedbackOverride===undefined?p.feedback:feedbackOverride;
  let progress=0,hit=null;
  const points=[{month:0,progress:0,...rate(p,0,f)}];
  for(let month=1;month<=72;month++){
   const prev=progress, r=rate(p,progress,f);
   progress+=r.rate/12;
   if(hit===null && progress>=p.threshold) hit=month-1+(p.threshold-prev)/(progress-prev);
   points.push({month,progress,...rate(p,progress,f)});
  }
  return {points,year2027:points[12].progress,techMonth:hit,deploymentMonth:hit===null?null:hit+p.lag,endRate:points[72].rate,parameters:p};
 }
 const types=[
  {id:'lab',name:'Frontier lab',entry:'entryLab',color:'#92baf1'},
  {id:'compute',name:'Existing compute fleet',entry:'entryCompute',color:'#83cfba'},
  {id:'memory',name:'Memory supplier',entry:'entryMemory',color:'#edc27c'}
 ];
 function investment(raw={}){
  const p=normalize(raw),gD=p.demand/100,gS=p.supply/100,r=p.discount/100;
  const result=types.map(type=>{
   const entryEV=100*p[type.entry], debt=entryEV*p.debt/100,paidEquity=entryEV-debt;
   let pv=0,cumulative=0,payback=null;
   const flows=[];
   for(let year=1;year<=7;year++){
    const D=(1+gD)**year, S=(1+gS)**year;
    const price=clamp((D/S)**p.priceElasticity,.2,4);
    const alive=year<=p.cliff;
    let revenue,fcf;
    if(type.id==='lab'){
     revenue=100*D*(1-p.erosion/100)**year;
     const margin=clamp(p.labMargin/100-p.reinvest/100-.06*(price-1),-.5,.8);
     fcf=revenue*margin;
    } else if(type.id==='compute'){
     revenue=100*price;
     fcf=revenue-35-p.reinvest;
    } else {
     const quantity=(1+.6*gS)**year;
     revenue=100*quantity*price**.65;
     fcf=revenue-65*quantity-p.reinvest*quantity;
    }
    if(!alive){revenue=0;fcf=0;}
    cumulative+=fcf;
    if(payback===null&&cumulative>=entryEV) payback=year;
    const coverage=debt>0?fcf/(debt*p.interest/100):null;
    flows.push({year,revenue,fcf,price,coverage,alive});
    pv+=fcf/(1+r)**year;
   }
   const terminal=p.cliff>=8?Math.max(0,flows[6].fcf)*p.terminal:0;
   const enterpriseValue=pv+terminal/(1+r)**7;
   const dilutionFactor=(1+p.dilution/100)**7;
   const equityValue=Math.max(0,enterpriseValue-debt)/dilutionFactor;
   const gap=equityValue/paidEquity-1;
   const operatingStress=flows.filter(x=>x.alive && (x.fcf<0 || (debt>0 && x.coverage<1)));
   const strandedDebt=debt>0 && p.cliff<=7;
   return {...type,entryEV,debt,paidEquity,enterpriseValue,equityValue,gap,payback,flows,terminal,
    stressYears:operatingStress.map(x=>x.year),strandedDebt,minCoverage:debt>0?Math.min(...flows.filter(x=>x.alive).map(x=>x.coverage)):null};
  });
  return {parameters:p,assets:result};
 }
 const presets={
  scarcity:{name:'Scarcity boom',description:'Fast research and paid demand; physical supply lags. Educational assumptions, not a reconstruction of SALP’s private forecast.',values:{...defaults}},
  assistance:{name:'Bottlenecked assistance',description:'AI remains useful, but judgment and integration constrain its impact. Paid demand grows at a moderate pace.',values:{...defaults,p:50,speed:5,elasticity:.4,feedback:.1,compute:2,cap:2,pacing:15,lag:18,demand:25,supply:30,cliff:8,terminal:6}},
  abundance:{name:'Abundance boom',description:'Fast AI and strong demand coexist with even faster quality-adjusted supply. Technical success does not preserve every scarcity rent.',values:{...defaults,p:90,speed:30,elasticity:.9,feedback:.4,compute:4,cap:8,pacing:0,lag:6,demand:65,supply:90,erosion:15,cliff:4}},
  policy:{name:'Delayed realization',description:'Research capability continues, but pacing and deployment delays weaken monetization while infrastructure supply still arrives.',values:{...defaults,p:80,speed:15,elasticity:.7,feedback:.2,compute:3,cap:4,pacing:50,lag:30,demand:10,supply:35,discount:22,debt:45,cliff:5}}
 };
 function quarter(month){
  if(month===null||!Number.isFinite(month)||month>72) return 'Beyond horizon';
  const rounded=Math.max(0,Math.round(month*1e8)/1e8),year=2027+Math.floor(rounded/12),q=1+Math.floor((rounded%12)/3);
  return `Q${q} ${year}`;
 }
 const api={specs,defaults,normalize,path,investment,presets,quarter,types};
 if(typeof module!=='undefined'&&module.exports) module.exports=api;
 if(root) root.LetterModels=api;
})(typeof window!=='undefined'?window:null);
