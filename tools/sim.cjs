const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require(process.env.TS_PATH||'typescript');
function load(name,deps={}){
    const input=fs.readFileSync('assets/'+name+'.ts','utf8');
    const out=ts.transpileModule(input,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}});
    const lib={exports:{},require:id=>deps[id]};
    vm.runInNewContext(out.outputText,lib);
    return lib;
}
const season=load('Season').exports;
const lib=load('Race',{'./Season':season});
const r=new lib.exports.Race();
for(const track of season.routes.keys()){
 r.track=track;r.start();
 const ctrl={gas:true,brake:false,turn:0,nitro:false};
 for(let i=0;i<5400&&r.phase!=='finish';i++){
    const a=r.items.find(x=>!x.taken&&x.s>r.s&&x.s-r.s<32);
    const target=a?(a.kind==='barrier'?(a.lane===0?-3:0):a.lane):0;
    ctrl.turn=Math.min(1,Math.max(-1,(target-r.lane)*.62-r.lateral*.06));
    ctrl.nitro=r.speed>48&&r.energy>0;
    r.update(1/60,ctrl);
    assert.ok(Math.abs(r.lane)<=6.7&&r.speed>=0&&r.energy>=0&&r.energy<=100);
 }
 console.log(r.route.name,r.phase,r.time.toFixed(2),r.rank,r.reward);
 assert.equal(r.phase,'finish');assert.ok(r.coins>=r.reward);
}
assert.ok(r.upgrade(0));assert.equal(r.top,60.5);
r.start();r.phase='pause';r.update(.1,{gas:true});assert.equal(r.s,0);
console.log('OK');

const test=new lib.exports.Race();
test.start();
const input={gas:true,turn:0,nitro:false,brake:false};
test.update(2.8,input);
test.update(.5,input);
assert.ok(test.speed>0);
const startSpeed=test.speed;
test.update(.1,{...input,brake:true});
assert.ok(test.speed<startSpeed);
test.speed=50;test.energy=70;
test.update(.1,{...input,nitro:true});
assert.ok(test.energy<70&&test.speed>50);
test.items=[{s:test.s,lane:test.lane,kind:'barrier',taken:false}];
test.update(.01,input);
assert.ok(test.speed<35&&test.hit>0);
test.coins=9999;
for(let i=0;i<3;i++){
    while(test.tuning[i]<season.prices.length)assert.ok(test.upgrade(i));
    const balance=test.coins;assert.ok(!test.upgrade(i));assert.equal(test.coins,balance);
}
console.log('Controls, impact and upgrade limits OK');
const profile=new season.Season();
profile.load({track:2,unlocked:2,coins:1234,paint:3,tuning:[2,1,4]});
assert.equal(profile.track,2);assert.equal(profile.paint,3);assert.equal(profile.top,63);
assert.equal(profile.select(2),false);assert.ok(profile.select(1));
assert.equal(profile.tuning[0],0);profile.upgrade(1);profile.paint=2;
const saved=new season.Season();saved.load(JSON.parse(JSON.stringify(profile.profile())));
assert.equal(saved.model,1);assert.equal(saved.paint,2);assert.equal(saved.coins,1124);
saved.select(0);assert.equal(saved.paint,3);assert.equal(saved.tuning[2],4);
assert.ok(r.best.every(t=>t>0)&&r.available(3));
console.log('Migration, unlocks, per-car paint, PB and upgrades OK');
const shieldRun=new lib.exports.Race();
shieldRun.start();shieldRun.update(3,input);shieldRun.speed=47;
for(const kind of ['shield','barrier','barrier']){
    shieldRun.items=[{kind,s:shieldRun.s,lane:shieldRun.lane,taken:false}];
    shieldRun.update(.01,input);
    assert.equal(shieldRun.shield,kind==='shield');
    if(kind==='shield')assert.ok(shieldRun.speed>46);
    if(kind==='barrier'&&!shieldRun.hit)assert.ok(shieldRun.speed>46);
}
assert.ok(shieldRun.hit>0&&shieldRun.speed<30);
const slider={s:50,lane:0,kind:'slider',taken:false};
const x0=shieldRun.itemLane(slider);
shieldRun.phase='pause';shieldRun.update(1,input);
assert.equal(x0,shieldRun.itemLane(slider));
shieldRun.phase='go';shieldRun.update(.2,input);assert.notEqual(x0,shieldRun.itemLane(slider));
console.log('Shield and paused slider checks OK');
const coach=load('Coachwork',{'./Geometry':load('Geometry').exports}).exports;
function inspectMesh(mesh){
 const count=mesh.v.length/3;
 assert(count>0&&count<65536&&mesh.c.length===count*4);
 assert(mesh.v.every(Number.isFinite)&&mesh.c.every(c=>c>=0&&c<=1));
 assert(mesh.i.length%3===0&&mesh.i.every(i=>Number.isInteger(i)&&i>=0&&i<count));
 return mesh.i.length/3;
}
const wheel=inspectMesh(coach.wheel()),flames=inspectMesh(coach.jets());
for(const [i,model] of season.fleet.entries()){
 const meshes=season.colors.map(c=>inspectMesh(coach.car(c,i)));
 assert(meshes.every(n=>n===meshes[0]));
 console.log(model.name,'triangles with wheels and boost',meshes[0]+4*wheel+flames);
}
