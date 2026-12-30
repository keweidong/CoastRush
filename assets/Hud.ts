import { Race, Controls } from './Race';
import { colors, routes, fleet, prices } from './Season';
import type { Coast } from './Coast';
import { Motor } from './Motor';
const ice='#f6ffff',ink='#0b1831',lemon='#ffdf37',blue='#46ffe5',dim='#bbd3e5';
type Button={x:number;y:number;w:number;h:number;op:string};
const fmt=(t:number)=>Math.floor(t/60)+':'+('0'+Math.floor(t%60)).slice(-2)+'.'+('0'+Math.floor((t%1)*100)).slice(-2);
export class Hud {
    cv=document.createElement('canvas');g=this.cv.getContext('2d')!;
    w=1280;h=720;scale=1;
    buttons:Button[]=[];keys=new Set<string>();touches=new Map<number,string>();
    preview=0;routeMenu=false;
    orbit:number|null=null;
    private drag=-1; private pointerX=0;
    hover='';private usedTouch=false;
    get mobile(){return this.usedTouch||navigator.maxTouchPoints>0||window.matchMedia('(pointer:coarse)').matches||innerWidth<960}
    motor=new Motor();
    notice='';timer=0;stamp=0;
    constructor(public r:Race,private refresh:()=>void){
        const c=this.cv;
        c.id='CoastHUD';
        c.style.cssText='position:fixed;inset:0;width:100%;height:100%;touch-action:none;user-select:none;z-index:99';
        document.body.appendChild(c);
        document.title='Coast Rush · 海岸疾驰';
        c.addEventListener('pointerdown',this.down);
        c.addEventListener('pointermove',this.move);
        c.addEventListener('pointerup',this.up);
        c.addEventListener('pointercancel',this.up);
        c.oncontextmenu=e=>e.preventDefault();
        window.addEventListener('keydown',this.keydown);
        window.addEventListener('keyup',this.keyup);
        window.addEventListener('blur',this.blur);
        this.load();
    }
    destroy(){
        window.removeEventListener('keydown',this.keydown);window.removeEventListener('keyup',this.keyup);
        window.removeEventListener('blur',this.blur);this.cv.remove();this.motor.close();
    }
    private load(){
        try{
            const d=JSON.parse(localStorage.getItem('coast.rush.1')||'null');
            if(!d)return;
            this.r.load(d);this.preview=this.r.model;
            this.motor.muted=!!d.muted;
        }catch{}
    }
    save(){
        try{localStorage.setItem('coast.rush.1',JSON.stringify({...this.r.profile(),muted:this.motor.muted}))}catch{}
    }
    private blur=()=>{
        this.drag=-1;this.keys.clear();this.touches.clear();
        if(this.r.phase==='go'||this.r.phase==='grid'){this.r.phase='pause';this.motor.drive(0,false)}
    };
    private keydown=(e:KeyboardEvent)=>{
        if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space','Enter','KeyP','Escape','KeyR','KeyG','KeyM','ShiftLeft'].includes(e.code))return;
        e.preventDefault();if(e.repeat)return;
        this.motor.unlock();this.keys.add(e.code);
        const phase=this.r.phase;
        if(this.routeMenu){if(e.code==='Escape')this.routeMenu=false;return}
        if(e.code==='Escape'||e.code==='KeyP')this.act(phase==='pause'?'resume':phase==='garage'?'home':'pause');
        if(e.code==='KeyM')this.act('sound');
        if(e.code==='KeyR'&&phase!=='home'&&phase!=='garage')this.act('start');
        if(e.code==='KeyG'&&(phase==='home'||phase==='finish'))this.act('garage');
        if(phase==='garage'&&['ArrowLeft','ArrowRight'].includes(e.code))this.act(e.code==='ArrowLeft'?'priorCar':'nextCar');
        if(phase==='home'&&['ArrowLeft','ArrowRight'].includes(e.code))this.act(e.code==='ArrowLeft'?'prev':'next');
        if(e.code==='Enter'||(phase==='home'&&['KeyW','ArrowUp'].includes(e.code))){
            if(phase==='home')this.act('start');if(phase==='pause')this.act('resume');
            if(phase==='finish')this.act('advance');if(phase==='garage')this.act('home');
        }
    };
    private keyup=(e:KeyboardEvent)=>{this.keys.delete(e.code)};
    private find(e:PointerEvent){
        const x=e.clientX/this.scale,y=e.clientY/this.scale;
        return this.buttons.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)?.op||'';
    }
    private down=(e:PointerEvent)=>{
        if(e.button!==0)return;
        if(e.pointerType==='touch')this.usedTouch=true;
        e.preventDefault();this.motor.unlock();
        this.cv.setPointerCapture(e.pointerId);
        const op=this.find(e);
        if(!op&&this.r.phase==='garage'&&this.drag===-1){
            this.drag=e.pointerId;this.pointerX=e.clientX;
            this.orbit=this.orbit??(.702+.179*Math.sin(this.stamp*.49));
        }
        this.touches.set(e.pointerId,op);this.act(op);
    };
    private up=(e:PointerEvent)=>{if(this.drag===e.pointerId)this.drag=-1;this.touches.delete(e.pointerId)};
    private move=(e:PointerEvent)=>{
        const op=this.find(e);
        this.hover=e.pointerType==='mouse'?op:'';
        if(this.drag===e.pointerId&&this.orbit!==null){
            this.orbit-=(e.clientX-this.pointerX)*Math.PI*2/Math.min(innerWidth,innerHeight);
            this.pointerX=e.clientX;
        }
        this.cv.style.cursor=op?'pointer':this.r.phase==='garage'?(this.drag===-1?'grab':'grabbing'):'default';
        if(this.touches.has(e.pointerId)&&this.r.phase==='go'&&['left','right','gas','brake','boost'].includes(op))this.touches.set(e.pointerId,op);
    };
    controls():Controls{
        const held=(action:string,...keys:string[])=>keys.some(x=>this.keys.has(x))||Array.from(this.touches.values()).includes(action);
        return {gas:held('gas','KeyW','ArrowUp'),brake:held('brake','KeyS','ArrowDown'),turn:+held('right','KeyD','ArrowRight')-+held('left','KeyA','ArrowLeft'),nitro:held('boost','Space','ShiftLeft')};
    }
    act(op:string){
        if(!op||['gas','left','right','brake','boost'].includes(op))return;
        const r=this.r;this.timer=0;
        if(op==='map'){this.routeMenu=!this.routeMenu;return}
        if(op.startsWith('route:')){
            const i=Number(op.slice(6));
            if(i>r.unlocked){this.notice='先完成第 '+i+' 站';this.timer=1.4;return}
            this.routeMenu=false;
            if(r.track!==i){r.track=i;this.refresh();this.save()}
            return;
        }
        if(op==='pause'&&(r.phase==='go'||r.phase==='grid')){this.blur();return}
        if(op==='resume')r.phase=r.count>0?'grid':'go';
        if(op==='start'||op==='advance'){
            if(op==='advance'){r.track=(r.track+1)%routes.length;this.refresh()}
            r.start();
        }
        if(op==='sound')this.motor.muted=!this.motor.muted;
        if(op==='garage'||op==='home'){this.orbit=null;this.drag=-1;this.preview=r.model;r.reset();r.phase=op}
        if(op==='nextCar'||op==='priorCar'){
            this.preview=(this.preview+(op==='nextCar'?1:fleet.length-1))%fleet.length;
            r.select(this.preview);
        }
        if(op==='current')this.preview=r.model;
        if(op==='prev'||op==='next'){
            const next=(r.track+(op==='next'?1:routes.length-1))%routes.length;
            if(next<=r.unlocked){r.track=next;this.refresh()}
            else{this.notice='完成前一场比赛即可解锁';this.timer=1.6}
        }
        if(op.startsWith('color'))r.paint=+op.slice(5);
        if(op.startsWith('buy')&&!r.upgrade(+op.slice(3))){this.timer=1.3;this.notice=r.tuning[+op.slice(3)]===prices.length?'已升至满级':'金币不足，再跑一场吧'}
        this.motor.cue(420,760,.085);this.save();
    }
    private text(t:string,x:number,y:number,size:number,col=ice,align:CanvasTextAlign='left',bold=800,italic=false){
        const g=this.g;g.save();g.translate(x,y);
        if(italic)g.transform(1,0,-.16,1,0,0);
        g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;
        g.font=bold+' '+size+'px "Arial Black",Arial,"Microsoft YaHei",sans-serif';
        g.fillText(t,0,0);g.restore();
    }
    private poly(c:string,...p:number[]){
        const g=this.g;g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1]);
        for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill();
    }
    private bar(x:number,y:number,w:number,h:number,c:string,cut=9){
        this.poly(c,x+cut,y,x+w,y,x+w-cut,y+h,x,y+h);
    }
    private hit(op:string,x:number,y:number,w:number,h:number){this.buttons.push({op,x,y,w,h})}
    private button(op:string,label:string,x:number,y:number,w:number,h:number,primary=false,size=22){
        this.hit(op,x,y,w,h);
        const hover=this.hover===op||Array.from(this.touches.values()).includes(op);
        const c=primary?(hover?'#fff984':lemon):(hover?'#264968':'rgba(14,29,57,.94)');
        this.bar(x,y+5,w,h,primary?'#ec8615':'#070f23',h*.18);
        this.bar(x,y,w,h,c,h*.18);
        this.text(label,x+w*.5,y+h*.5+1,size,primary?ink:ice,'center',900,true);
    }
    private coin(x:number,y:number){
        const g=this.g;
        for(const [rad,c] of [[14,'#f39816'],[12,'#ffdf37'],[8,'#ffb916']] as const){
            g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fillStyle=c;g.fill();
        }
        this.text('C',x,y+1,15,'#fff7ae','center',900,true);
    }
    private title(x:number,y:number){
        const g=this.g;
        g.save();g.translate(x,y);g.rotate(-.067);g.transform(1,0,-.19,1,0,0);
        for(let j=0;j<3;j++){
            const col=[ice,lemon,'#ff573c'][j];
            this.poly(col,5+j*22,-9,20+j*22,-9,30+j*22,-29,15+j*22,-29);
        }
        this.text('海 岸 疾 驰',88,-17,19,ice,'left',900);
        for(const [label,dx,dy,c] of [['COAST',0,46,ice],['RUSH',33,132,lemon]] as const){
            g.font='1000 112px "Arial Black", Arial, sans-serif';g.textBaseline='middle';g.lineJoin='round';
            g.lineWidth=12;g.strokeStyle=ink;g.strokeText(label,dx,dy+6);g.fillStyle=ink;g.fillText(label,dx,dy+9);
            g.fillStyle=c;g.fillText(label,dx,dy);
        }
        for(let i=0;i<3;i++)this.bar(-28+i*9,102+i*19,59-i*6,10,i===0?ice:lemon,4);
        g.restore();
    }
    private shade(w:number){
        const grad=this.g.createLinearGradient(0,0,w,0);
        grad.addColorStop(0,'rgba(7,18,48,.91)');grad.addColorStop(.52,'rgba(9,27,56,.61)');grad.addColorStop(1,'rgba(7,23,47,0)');
        this.g.fillStyle=grad;this.g.fillRect(0,0,w,this.h);
    }
    draw(dt:number,world?:Coast,brake=false){
        const g=this.g,c=this.cv,r=this.r,W=innerWidth,H=innerHeight,ratio=Math.min(2,devicePixelRatio||1);
        if(c.width!==Math.round(W*ratio)||c.height!==Math.round(H*ratio)){c.width=Math.round(W*ratio);c.height=Math.round(H*ratio)}
        this.scale=Math.min(H/720,W/(W/H<.83?740:1010));
        const w=this.w=W/this.scale,h=this.h=H/this.scale;
        const small=w/h<1.28,mid=w/2;
        const u=this.scale*ratio;g.setTransform(u,0,0,u,0,0);g.clearRect(0,0,w,h);
        world?.effects.draw(g,w,h,world,brake,dt);
        this.buttons=[];this.timer-=dt;this.stamp+=dt;
        const x=small?mid-199:Math.max(55,w*.077),y=small?157:h*.246;
        const p=r.phase;
        if(p==='home'||p==='garage'||p==='finish'){
            if(!small)this.shade(w*.6);
            else{
                const fade=g.createLinearGradient(0,0,0,h);
                fade.addColorStop(0,'rgba(5,26,58,.63)');fade.addColorStop(.39,'rgba(5,26,58,0)');
                fade.addColorStop(.65,'rgba(5,26,58,0)');fade.addColorStop(1,'rgba(5,26,58,.81)');
                g.fillStyle=fade;g.fillRect(0,0,w,h);
            }
            this.bar(w-256,28,136,49,'rgba(7,24,48,.85)');this.coin(w-224,53);this.text(String(r.coins),w-200,54,21);
            this.button('sound',this.motor.muted?'静音':'音效',w-110,28,82,46,false,17);
        }
        if(p==='home'){
            this.title(x,y);
            const top=small?h-257:y+228;
            this.bar(x-6,top,394,62,'rgba(10,27,55,.91)');
            this.text('‹',x+23,top+28,44,ice,'center');
            this.text('›',x+355,top+28,44,ice,'center');
            this.hit('map',x,top-49,375,43);this.hit('map',x+57,top,265,62);this.hit('prev',x-6,top,63,62);this.hit('next',x+325,top,63,62);
            this.text('0'+(r.track+1),x+65,top+32,26,blue,'left',900,true);
            this.text(r.route.name,x+118,top+31,22);
            this.text((r.route.length/1000).toFixed(2)+' KM',x+308,top+33,16,dim,'right',800,true);
            for(let i=0;i<routes.length;i++)this.bar(x+5+i*48,top-10,42,5,i===r.track?lemon:i<=r.unlocked?blue:'#708296',2);
            this.bar(x-3,top-47,387,32,'rgba(7,22,44,.8)');
            this.text('选站  /  '+r.route.theme,x+6,top-32,17,blue);
            this.text(r.best[r.track]?'最佳  '+fmt(r.best[r.track]):'第 '+(r.track+1)+' / '+routes.length+' 站',x+370,top-32,17,ice,'right');
            this.button('start','开始比赛   »',x-11,top+82,265,73,true,30);
            this.button('garage','车库',x+258,top+82,123,73,false,23);
            if(!small)this.text(this.mobile?'横屏驾驶   /   双指控制方向和油门':'ENTER  发车      W A S D  驾驶      空格  氮气',x-4,top+207,16,ice);
        }
        if(p==='garage'){
            const a=small?mid-217:x,b=small?h-530:124;
            const m=this.preview,car=fleet[m],owned=r.available(m),record=r.garage[m];
            this.text('车库',a,small?116:68,43,ice,'left',900,true);
            this.text('领奖台  '+r.podiums+'    /    冠军  '+r.wins,a+127,small?119:70,18,lemon);
            this.bar(a-5,b,432,80,'rgba(7,22,44,.93)');
            this.button('priorCar','‹',a-6,b,66,76,false,41);
            this.button('nextCar','›',a+358,b,66,76,false,41);
            this.text(car.name,a+210,b+26,28,ice,'center',950,true);
            this.text('0'+(m+1)+' / 04    '+car.type,a+210,b+57,16,blue,'center');
            if(!small){
                this.bar(w*.69-112,h-78,224,39,'rgba(8,24,48,.72)');
                this.text('‹    拖动旋转车身    ›',w*.69,h-59,18,ice,'center');
            }
            const note=owned?'已拥有    ·    独立改装':('解锁条件   领奖台 '+r.podiums+'/'+car.need+' 次或通过第 '+car.need+' 站');
            this.bar(a-2,b+86,420,36,'rgba(7,22,44,.72)');
            this.text(note,a+207,b+104,17,owned?ice:lemon,'center');
            colors.forEach((color,i)=>{
                const l=a+i*86;
                if(owned)this.hit('color'+i,l,b+127,76,46);
                this.bar(l,b+127,76,42,record.paint===i?ice:ink);
                this.bar(l+5,b+131,66,34,'#'+color.toString(16).padStart(6,'0'),7);
            });
            const labels=['极速','加速','操控'];
            labels.forEach((t,i)=>{
                const top=b+188+75*i,level=record.tuning[i];
                const val=(next:boolean)=>{
                    const v=r.value(i,m,next);
                    return i===0?String(Math.round(v*3.6)):String(+v.toFixed(2));
                };
                this.bar(a-6,top,432,65,'rgba(8,24,48,.94)');
                this.text(t,a+13,top+25,19);
                const full=level===prices.length;
                this.text(val(false)+(full?'':'  ›  '+val(true)),a+81,top+25,21,blue,'left',900,true);
                this.text(['km/h','m/s²','m/s'][i],a+254,top+26,14,dim,'right');
                for(let j=0;j<prices.length;j++)this.bar(a+13+j*41,top+45,35,8,level>j?blue:'#415171',3);
                if(owned&&!full)this.button('buy'+i,'C  '+r.cost(i),a+276,top+4,138,51,r.coins>=r.cost(i),20);
                else this.text(owned?'MAX':'未解锁',a+343,top+33,19,dim,'center');
            });
            this.button('home','‹  返回',a-5,b+431,147,58);
            this.button(owned?'start':'current',owned?'驾驶此车  »':'回到已选车',a+157,b+431,259,58,true);
        }
        if(p==='finish'){
            const a=small?mid-208:x,b=small?h-500:136;
            this.text('FINISH',a,b,79,ice,'left',950,true);
            this.text('第 '+r.rank+' 名',a,b+89,56,lemon,'left',900,true);
            this.bar(a-8,b+150,413,81,'rgba(9,27,54,.88)');
            this.text(fmt(r.time),a+19,b+192,36,ice,'left',900,true);this.coin(a+282,b+192);
            this.text('+'+r.reward,a+308,b+192,26,lemon);
            this.text(r.newCar>=0?'解锁新车  '+fleet[r.newCar].name:r.personalBest?'个人最佳！':'最佳  '+fmt(r.best[r.track]),a+408,b+97,19,blue,'right');
            this.button('advance',r.track===routes.length-1?'重跑海湾  »':'下一站  »',a-9,b+256,413,73,true,28);
            this.button('garage','车库',a-9,b+351,127,56);this.button('start','重赛',a+131,b+351,126,56);
            this.button('home','主页',a+273,b+351,131,56);
        }
        if(p==='go'||p==='grid'||p==='pause'){
            if(r.hit>0){
                const vignette=g.createRadialGradient(mid,h/2,h*.37,mid,h/2,w*.59);
                vignette.addColorStop(0,'rgba(255,60,30,0)');vignette.addColorStop(1,'rgba(255,68,22,'+r.hit+')');
                g.fillStyle=vignette;g.fillRect(0,0,w,h);
            }
            this.bar(28,31,172,72,'rgba(7,22,44,.88)');
            this.text(String(r.rank),62,68,54,lemon,'left',900,true);
            this.text('/ 6',108,74,27,ice,'left',900,true);
            this.text('POS',115,49,13,blue,'left',800,true);
            g.save();if(w<850){g.translate(mid,0);g.scale(.64,1);g.translate(-mid,0)}this.bar(mid-196,32,392,46,'rgba(9,22,47,.9)');
            this.bar(mid-182,49,364,12,'#425679',3);
            this.bar(mid-182,49,Math.max(6,364*r.s/r.route.length),12,lemon,3);
            for(const a of r.rivals)this.bar(mid-182+Math.min(360,360*a.s/r.route.length),46,5,18,ice,2);
            this.bar(mid-184+360*r.s/r.route.length,42,10,26,blue,3);
            this.bar(mid-76,77,152,33,'rgba(12,22,46,.8)');this.text(fmt(r.time),mid,94,20,ice,'center',850,true);
            g.restore();this.button('pause','Ⅱ',w-99,30,69,56,false,25);
            this.bar(28,h-125,254,89,'rgba(7,22,44,.9)');
            this.text(String(Math.round(r.speed*3.6)),53,h-83,56,r.boosting?blue:ice,'left',900,true);
            this.text('KM/H',185,h-71,19,dim,'left',900,true);
            for(let j=0;j<15;j++)this.bar(23+j*16,h-34,14,7,r.speed>j*5.2?j>11?lemon:blue:'#445875',2);
            this.bar(w-305,h-106,276,75,'rgba(7,22,44,.93)');
            this.text('NITRO',w-276,h-81,22,blue,'left',900,true);
            this.text(this.mobile?'按住加速':'SPACE',w-59,h-80,15,ice,'right',900,true);
            this.bar(w-282,h-62,228,13,'#3d4964',4);
            if(r.energy>1)this.bar(w-282,h-62,2.28*r.energy,13,blue,4);
            if(r.shield){
                this.bar(32,115,151,38,'#693ace');this.text('护盾 ×1',106,135,19,ice,'center');
            }
            this.hit('boost',w-305,h-108,278,85);
            if(this.mobile||small){
                for(const [op,label,left] of [['left','‹',25],['right','›',164],['brake','刹车',w-289],['gas','油门',w-150]] as const)
                    this.button(op,label,left,h-257,128,102,op==='gas',label.length===1?64:30);
            }
            if(p==='grid'){
                this.text(String(Math.ceil(r.count)),mid+3,h*.37+6,116,ink,'center',900,true);
                this.text(String(Math.ceil(r.count)),mid,h*.37,116,lemon,'center',900,true);
            }
            if(p==='go'&&r.flashTime>0){
                this.bar(mid-170,138,340,46,'rgba(8,25,50,.86)');this.text(r.flash,mid,162,21,lemon,'center');
            }
            if(p==='go'&&r.s<1&&r.speed===0)this.text(this.mobile?'长按油门起步':'按住 W 或 ↑ 起步',mid,h*.36,34,lemon,'center');
            if(p==='pause'){
                g.fillStyle='rgba(3,14,38,.74)';g.fillRect(0,0,w,h);
                this.buttons=[];
                this.text('暂停',mid,h/2-136,54,ice,'center',900,true);
                this.button('resume','继续比赛',mid-165,h/2-65,330,64,true,25);
                this.button('start','重新开始',mid-165,h/2+20,330,59);
                this.button('home','返回主页',mid-165,h/2+98,330,59);
            }
        }
        if(p==='home'&&this.routeMenu){
            g.fillStyle='rgba(3,14,38,.89)';g.fillRect(0,0,w,h);this.buttons=[];
            const y=h/2-292;
            this.text('巡回赛',mid-311,y+18,38,ice,'left',900,true);
            this.text('赛道解锁  '+(1+r.unlocked)+' / '+routes.length,mid+305,y+18,19,blue,'right');
            routes.forEach((route,i)=>{
                const left=mid-314+(i%2)*320,top=y+67+Math.floor(i/2)*110;
                const selected=i===r.track,open=i<=r.unlocked;
                this.hit('route:'+i,left,top,305,94);
                this.bar(left,top,305,94,selected?lemon:open?'#264261':'#152742',14);
                this.bar(left+11,top+14,7,65,'#'+route.sky.toString(16).padStart(6,'0'),3);
                this.text('0'+(i+1)+'   '+route.name,left+33,top+28,23,selected?ink:open?ice:dim);
                this.text(route.theme,left+32,top+64,15,selected?ink:dim);
                this.text(!open?'未解锁':r.best[i]?fmt(r.best[i]):route.length+' m',left+273,top+64,18,selected?ink:open?blue:dim,'right');
            });
            this.button('map','返回',mid-101,y+529,202,51);
        }
        if(this.timer>0){this.bar(mid-212,h-72,424,50,ink);this.text(this.notice,mid,h-47,19,lemon,'center')}
    }
}
