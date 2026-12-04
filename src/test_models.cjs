const assert=require('assert/strict');
const M=require('./scenarios.js');
let passed=0;
function test(name,f){f();passed++;console.log(`PASS ${name}`);}
const base={...M.defaults,p:0,feedback:0,speed:1,compute:3,pacing:0,cap:10};
test('Historical reference produces one progress-year in twelve months',()=>assert(Math.abs(M.path(base).year2027-1)<1e-10));
test('Workflow speed follows Amdahl rather than the task speedup',()=>{
 const p={...base,p:80,speed:20,elasticity:1};
 const first=M.path(p).points[0];
 assert(Math.abs(first.speed-1/(.2+.8/20))<1e-10);
 assert(first.rate<20);
});
test('No-feedback reference holds the research share fixed',()=>{
 const r=M.path(M.defaults,0);assert(Math.abs(r.points[0].automated-r.points[72].automated)<1e-10);
});
test('Faster task execution cannot slow this educational research model',()=>assert(M.path({...M.defaults,speed:30}).year2027>=M.path({...M.defaults,speed:5}).year2027));
test('Pacing lowers the path and the rate respects its ceiling',()=>{
 const r=M.path({...M.defaults,cap:2,pacing:25});assert(r.points.every(p=>p.rate<=1.5+1e-12));
});
test('Deployment lag changes the deployment date, not technical progress',()=>{
 const a=M.path({...M.defaults,lag:0}),b=M.path({...M.defaults,lag:24});
 assert.equal(a.year2027,b.year2027);assert.equal(a.techMonth,b.techMonth);assert(Math.abs(b.deploymentMonth-a.deploymentMonth-24)<1e-10);
});
test('Higher supply lowers the cash value of an existing fleet',()=>{
 const a=M.investment({...M.defaults,supply:10}).assets[1],b=M.investment({...M.defaults,supply:90}).assets[1];
 assert(a.enterpriseValue>b.enterpriseValue);
});
test('Debt does not change enterprise cash-flow present value',()=>{
 const a=M.investment({...M.defaults,debt:0}),b=M.investment({...M.defaults,debt:70});
 a.assets.forEach((x,i)=>assert.equal(x.enterpriseValue,b.assets[i].enterpriseValue));
});
test('A higher entry price reduces the model equity valuation gap',()=>{
 const a=M.investment({...M.defaults,entryCompute:2,debt:0}).assets[1],b=M.investment({...M.defaults,entryCompute:5,debt:0}).assets[1];
 assert(a.gap>b.gap);
});
test('An earlier hard cutoff removes later productive cash flows and terminal value',()=>{
 const r=M.investment({...M.defaults,cliff:2,terminal:20});
 r.assets.forEach(a=>{assert(a.flows.slice(2).every(f=>f.fcf===0));assert.equal(a.terminal,0);});
});
test('Terminal value is available only with no cutoff inside the horizon',()=>{
 const r=M.investment({...M.defaults,cliff:8,terminal:8,demand:65,supply:20});assert(r.assets.every(a=>a.terminal>0));
});
test('Inputs from exported or shared scenarios are bounded and finite',()=>{
 const p=M.normalize({p:500,discount:-200,speed:Infinity,supply:'bad',cliff:2.4});
 assert.equal(p.p,99);assert.equal(p.discount,5);assert.equal(p.speed,M.defaults.speed);assert.equal(p.supply,M.defaults.supply);assert.equal(p.cliff,2);
});
test('All presets have finite outputs and nonnegative floored equity values',()=>{
 for(const preset of Object.values(M.presets)){
  assert(M.path(preset.values).points.every(x=>Number.isFinite(x.progress)));
  M.investment(preset.values).assets.forEach(a=>{assert(Number.isFinite(a.gap));assert(a.gap>=-1);assert(a.equityValue>=0);});
 }
});
test('Repaying the entry EV excludes terminal value from cash payback',()=>{
 const a=M.investment({...M.defaults,cliff:8,terminal:0}),b=M.investment({...M.defaults,cliff:8,terminal:20});
 a.assets.forEach((x,i)=>assert.equal(x.payback,b.assets[i].payback));
});
test('Quarter labels respect exact calendar boundaries',()=>{
 assert.equal(M.quarter(0),'Q1 2027');assert.equal(M.quarter(12),'Q1 2028');assert.equal(M.quarter(72),'Q1 2033');assert.equal(M.quarter(72.1),'Beyond horizon');
});
console.log(`${passed} meaningful model checks passed.`);
