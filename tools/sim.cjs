const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require(process.env.TS_PATH||'typescript');
const out=ts.transpileModule(fs.readFileSync('assets/Race.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}});
const lib={exports:{}};
vm.runInNewContext(out.outputText,lib);
const r=new lib.exports.Race();
for(const track of [0,1,2]){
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
    while(test.tuning[i]<4)assert.ok(test.upgrade(i));
    const balance=test.coins;assert.ok(!test.upgrade(i));assert.equal(test.coins,balance);
}
console.log('Controls, impact and upgrade limits OK');
