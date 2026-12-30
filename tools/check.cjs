const fs=require('node:fs');
const {firefox}=require(process.env.PW_PATH||'playwright');
const server=require('./serve.cjs')();
const log=(...s)=>fs.appendFileSync((process.argv[2]||'test')+'.log',s.join(' ')+'\n');
fs.writeFileSync((process.argv[2]||'test')+'.log','');
(async()=>{
 let b;
 try{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 b=await firefox.launch();
 const p=await b.newPage({hasTouch:process.argv[2]==='touch',viewport:{width:1280,height:720}});
 p.on('pageerror',e=>log('ERROR',e.stack));
 p.on('console',m=>{if(m.type()!=='debug')log(m.type(),m.text().slice(0,300))});
 p.on('response',r=>{if(r.status()>=400)log('HTTP',r.url())});
 if(process.argv[2]==='season'){
    // Legacy save in the isolated test context only.
    await p.addInitScript(()=>localStorage.setItem('coast.rush.1',JSON.stringify({
        coins:2800,paint:0,tuning:[1,0,0],track:0,unlocked:7,podiums:7,wins:4
    })));
 }
 await p.goto('http://127.0.0.1:'+server.address().port);
 const wait=n=>p.waitForTimeout(n);
 const shot=async name=>{await p.screenshot({path:name+'.png',timeout:9000});log('shot',name)};
 await p.waitForSelector('#CoastHUD',{timeout:45000}); await wait(1200);if(!['touch','season'].includes(process.argv[2]))await shot('main');
  if(process.argv[2]==='touch'){
    await p.setViewportSize({width:412,height:851});await wait(750);await shot('portrait');
    await p.keyboard.press('g');await wait(450);await p.keyboard.press('ArrowRight');
    await wait(500);await shot('locked');await p.keyboard.press('Escape');await wait(450);
    await p.setViewportSize({width:844,height:390});await wait(800);
    await p.touchscreen.tap(130,282);await wait(1000);await shot('touch');
    await p.mouse.move(803,280);await p.mouse.down();await wait(5300);await shot('mobile-race');
    await p.mouse.move(775,356);await wait(760);await shot('mobile-boost');
    await p.mouse.up();
 }else if(process.argv[2]==='season'){
    await p.mouse.click(262,440);await wait(400);await shot('routes');
    await p.keyboard.press('Escape');await wait(150);
    await p.keyboard.press('g');await wait(950);await shot('garage');
    const drag=async dx=>{
        await p.mouse.move(903,386);await p.mouse.down();
        await p.mouse.move(903+dx,386,{steps:7});await p.mouse.up();await wait(320);
    };
    await drag(-190);await shot('nose');await drag(190);
    for(const car of ['manta','torque','prism']){
        await p.keyboard.press('ArrowRight');await wait(650);await shot(car);
        if(car==='manta'){await drag(-168);await shot('roadster');await drag(168)}
    }
    await p.mouse.click(439,337);await wait(500);
    const save=await p.evaluate(()=>JSON.parse(localStorage.getItem('coast.rush.1')));
    if(save.coins!==2690||save.garage[3].tuning[0]!==1||save.garage[0].tuning[0]!==1)throw Error('Profile error '+JSON.stringify(save));
    await p.keyboard.press('Escape');await wait(400);
    await p.mouse.click(258,439);await wait(250);await p.mouse.click(464,434);await wait(1300);
    await shot('port');await p.keyboard.down('KeyW');await wait(7800);await shot('tunnel');await p.keyboard.up('KeyW');
 }else if(process.argv[2]==='finish'){
    await p.keyboard.down('KeyW');await wait(1900);await shot('grid');
    await wait(3400);await p.keyboard.down('Space');await wait(940);await shot('boost');
    await p.keyboard.up('Space');await wait(1350);await shot('race');
    await p.keyboard.down('KeyS');await wait(350);await shot('braking');await p.keyboard.up('KeyS');
    await p.waitForFunction(()=>JSON.parse(localStorage.getItem('coast.rush.1')||'{}').unlocked>=1,null,{timeout:120000,polling:1500});
    await p.keyboard.up('KeyW');await wait(600);await shot('finish');
    log('finish',await p.evaluate(()=>localStorage.getItem('coast.rush.1')));
    await p.keyboard.press('g');await wait(900);
    await p.mouse.click(430,337);await wait(500);await shot('upgraded');
    log('upgraded',await p.evaluate(()=>localStorage.getItem('coast.rush.1')));
    await p.keyboard.press('Escape');await p.keyboard.press('ArrowRight');await wait(1400);await shot('sunset');
    await p.keyboard.press('Enter');await wait(3700);await shot('second');
 }else if(process.argv[2]){
    await p.keyboard.press('Enter');await wait(1300);await shot('grid');
    await p.keyboard.down('ArrowUp');await wait(5200);await shot('race');
    await p.keyboard.down('Space');await wait(1300);await shot('boost');
    await p.keyboard.up('Space');await p.keyboard.press('Escape');await wait(500);await shot('pause');
        await p.keyboard.up('ArrowUp');
    await p.mouse.click(636,478);await wait(450);
    await p.keyboard.press('g');await wait(650);await shot('garage');
    await p.mouse.click(206,265);await wait(900);log('save',await p.evaluate(()=>localStorage.getItem('coast.rush.1')));
    await p.keyboard.press('Escape');await wait(450);
    await p.setViewportSize({width:845,height:390});await wait(700);await shot('wide');
    await p.setViewportSize({width:412,height:851});await wait(700);await shot('portrait');
 }
 }catch(e){log('ERROR',e.stack)}finally{if(b)await b.close();server.close();log('END')}
})();
