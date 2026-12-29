import { Race, colors, routes, clamp, Controls } from './Race';
import { Motor } from './Motor';
const ice='#f6ffff',ink='#0b1831',lemon='#ffdf37',blue='#46ffe5',dim='#bbd3e5';
type Button={x:number;y:number;w:number;h:number;op:string};
const fmt=(t:number)=>Math.floor(t/60)+':'+('0'+Math.floor(t%60)).slice(-2)+'.'+('0'+Math.floor((t%1)*100)).slice(-2);
export class Hud {
    cv=document.createElement('canvas');g=this.cv.getContext('2d')!;
    w=1280;h=720;scale=1;
    buttons:Button[]=[];keys=new Set<string>();touches=new Map<number,string>();
    hover='';private usedTouch=false;
    get mobile(){return this.usedTouch||navigator.maxTouchPoints>0||window.matchMedia('(pointer:coarse)').matches||innerWidth<960}motor=new Motor();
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
            const r=this.r;
            r.coins=clamp(d.coins|0,0,1e8);r.unlocked=clamp(d.unlocked|0,0,2);r.track=clamp(d.track|0,0,r.unlocked);
            r.paint=clamp(d.paint|0,0,4);r.tuning=r.tuning.map((_,i)=>clamp(d.tuning?.[i]|0,0,4));
            this.motor.muted=!!d.muted;
        }catch{}
    }
    save(){
        const {coins,unlocked,track,paint,tuning}=this.r;
        try{localStorage.setItem('coast.rush.1',JSON.stringify({coins,unlocked,track,paint,tuning,muted:this.motor.muted}))}catch{}
    }
    private blur=()=>{
        this.keys.clear();this.touches.clear();
        if(this.r.phase==='go'||this.r.phase==='grid'){this.r.phase='pause';this.motor.drive(0,false)}
    };
    private keydown=(e:KeyboardEvent)=>{
        if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','Space','Enter','KeyP','Escape','KeyR','KeyG','KeyM','ShiftLeft'].includes(e.code))return;
        e.preventDefault();if(e.repeat)return;
        this.motor.unlock();this.keys.add(e.code);
        const phase=this.r.phase;
        if(e.code==='Escape'||e.code==='KeyP')this.act(phase==='pause'?'resume':phase==='garage'?'home':'pause');
        if(e.code==='KeyM')this.act('sound');
        if(e.code==='KeyR'&&phase!=='home'&&phase!=='garage')this.act('start');
        if(e.code==='KeyG'&&(phase==='home'||phase==='finish'))this.act('garage');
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
        const op=this.find(e);this.touches.set(e.pointerId,op);this.act(op);
    };
    private up=(e:PointerEvent)=>{this.touches.delete(e.pointerId)};
    private move=(e:PointerEvent)=>{
        const op=this.find(e);
        this.hover=e.pointerType==='mouse'?op:'';
        this.cv.style.cursor=op?'pointer':'default';
        if(this.touches.has(e.pointerId)&&this.r.phase==='go'&&['left','right','gas','brake','boost'].includes(op))this.touches.set(e.pointerId,op);
    };
    controls():Controls{
        const held=(action:string,...keys:string[])=>keys.some(x=>this.keys.has(x))||Array.from(this.touches.values()).includes(action);
        return {gas:held('gas','KeyW','ArrowUp'),brake:held('brake','KeyS','ArrowDown'),turn:+held('right','KeyD','ArrowRight')-+held('left','KeyA','ArrowLeft'),nitro:held('boost','Space','ShiftLeft')};
    }
    act(op:string){
        if(!op||['gas','left','right','brake','boost'].includes(op))return;
        const r=this.r;this.timer=0;
        if(op==='pause'&&(r.phase==='go'||r.phase==='grid')){this.blur();return}
        if(op==='resume')r.phase=r.count>0?'grid':'go';
        if(op==='start'||op==='advance'){
            if(op==='advance'){r.track=(r.track+1)%routes.length;this.refresh()}
            r.start();
        }
        if(op==='sound')this.motor.muted=!this.motor.muted;
        if(op==='garage'||op==='home'){r.reset();r.phase=op}
        if(op==='prev'||op==='next'){
            const next=(r.track+(op==='next'?1:routes.length-1))%routes.length;
            if(next<=r.unlocked){r.track=next;this.refresh()}
            else{this.notice='完成前一场比赛即可解锁';this.timer=1.6}
        }
        if(op.startsWith('color')){r.paint=+op.slice(5);this.refresh()}
        if(op.startsWith('buy')&&!r.upgrade(+op.slice(3))){this.timer=1.3;this.notice=r.tuning[+op.slice(3)]===4?'已升至满级':'金币不足，再跑一场吧'}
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
    draw(dt:number){
        const g=this.g,c=this.cv,r=this.r,W=innerWidth,H=innerHeight,ratio=Math.min(2,devicePixelRatio||1);
        if(c.width!==Math.round(W*ratio)||c.height!==Math.round(H*ratio)){c.width=Math.round(W*ratio);c.height=Math.round(H*ratio)}
        this.scale=Math.min(H/720,W/(W/H<.83?740:1010));
        const w=this.w=W/this.scale,h=this.h=H/this.scale;
        const small=w/h<1.28,mid=w/2;
        const u=this.scale*ratio;g.setTransform(u,0,0,u,0,0);g.clearRect(0,0,w,h);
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
            this.hit('prev',x-6,top,63,62);this.hit('next',x+325,top,63,62);
            this.text('0'+(r.track+1),x+65,top+32,26,blue,'left',900,true);
            this.text(r.route.name,x+118,top+31,22);
            this.text((r.route.length/1000).toFixed(2)+' KM',x+308,top+33,16,dim,'right',800,true);
            for(let i=0;i<3;i++)this.bar(x+13+i*25,top-10,19,4,i===r.track?lemon:dim,1);
            this.button('start','开始比赛   »',x-11,top+82,265,73,true,30);
            this.button('garage','车库',x+258,top+82,123,73,false,23);
            if(!small)this.text(this.mobile?'横屏驾驶   /   双指控制方向和油门':'ENTER  发车      W A S D  驾驶      空格  氮气',x-4,top+207,16,ice);
        }
        if(p==='garage'){
            const a=small?mid-215:x,b=small?h-466:174;
            this.text('车库',a,small?145:102,52,ice,'left',900,true);
            this.text('COMET  /  01',a+141,small?151:109,23,lemon,'left',900,true);
            colors.forEach((color,i)=>{
                const l=a+i*82;
                this.hit('color'+i,l,b,71,55);this.bar(l,b,71,46,r.paint===i?ice:ink);
                this.bar(l+5,b+4,61,38,'#'+color.toString(16).padStart(6,'0'),7);
            });
            ['极速','加速','操控'].forEach((t,i)=>{
                const top=b+77+79*i;
                this.bar(a-6,top,416,62,'rgba(8,24,48,.89)');
                this.text(t,a+16,top+32,21);
                for(let j=0;j<4;j++)this.bar(a+86+j*39,top+23,32,16,r.tuning[i]>j?blue:'#42536c',4);
                const full=r.tuning[i]>=4;
                this.button('buy'+i,full?'已满级':'C  '+r.cost(i),a+261,top+3,145,51,!full,20);
            });
            this.button('home','‹  返回',a-5,b+335,147,58);this.button('start','发车  »',a+157,b+335,244,58,true);
        }
        if(p==='finish'){
            const a=small?mid-208:x,b=small?h-500:136;
            this.text('FINISH',a,b,79,ice,'left',950,true);
            this.text('第 '+r.rank+' 名',a,b+89,56,lemon,'left',900,true);
            this.bar(a-8,b+150,413,81,'rgba(9,27,54,.88)');
            this.text(fmt(r.time),a+19,b+192,36,ice,'left',900,true);this.coin(a+282,b+192);
            this.text('+'+r.reward,a+308,b+192,26,lemon);
            this.button('advance',r.track===2?'重跑海湾  »':'下一站  »',a-9,b+256,413,73,true,28);
            this.button('garage','车库',a-9,b+351,127,56);this.button('start','重赛',a+131,b+351,126,56);
            this.button('home','主页',a+273,b+351,131,56);
        }
        if(p==='go'||p==='grid'||p==='pause'){
            if(r.hit>0){
                const vignette=g.createRadialGradient(mid,h/2,h*.37,mid,h/2,w*.59);
                vignette.addColorStop(0,'rgba(255,60,30,0)');vignette.addColorStop(1,'rgba(255,68,22,'+r.hit+')');
                g.fillStyle=vignette;g.fillRect(0,0,w,h);
            }
            if(r.boosting){
                for(let i=0;i<26;i++){
                    const a=i*2.4,b=.6+(.5+.5*Math.sin(this.stamp*17+i*7))*.3,x=Math.cos(a)*w*.75,y=Math.sin(a)*h*.73;
                    this.poly('rgba(169,252,255,.61)',mid+x,h/2+y,mid+x*b,h/2+y*b,mid+x+5,h/2+y+5);
                }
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
        if(this.timer>0){this.bar(mid-212,35,424,50,ink);this.text(this.notice,mid,61,19,lemon,'center')}
    }
}
