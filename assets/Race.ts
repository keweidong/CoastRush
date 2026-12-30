import { Season, clamp, fleet, routes } from './Season';
export type Phase='home'|'grid'|'go'|'pause'|'finish'|'garage';
export interface Driver {s:number; lane:number; speed:number; seed:number; time:number}
export interface Item {s:number; lane:number; kind:'shield'|'cell'|'barrier'|'boost'|'slider'; taken:boolean}
export interface Controls {gas:boolean; brake:boolean; turn:number; nitro:boolean}
export class Race extends Season {
    phase:Phase='home';
    shield=false;
    personalBest=false;newCar=-1;firstClear=false;
    rivals:Driver[]=[]; items:Item[]=[];
    s=0; lane=0; speed=0; lateral=0; energy=65; boosting=false; turbo=0;
    time=0; count=0; hit=0; bonus=0; reward=0; rank=6; flash=''; flashTime=0;
    center(s:number){
        const {phase:p,turns:k}=this.route;
        return k*(31*Math.sin(s/this.route.period+p)+11*Math.sin(s/44-p)+4*Math.cos(s/31+p));
    }
    tangent(s:number){return Math.atan((this.center(s+1)-this.center(s-1))*.5)}
    hill(s:number){return this.route.rise*Math.sin(s/(this.track===5?32:55)+this.route.phase)+1.5*Math.cos(s/35)}
    slope(s:number){return Math.atan((this.hill(s+1)-this.hill(s-1))*.5*Math.cos(this.tangent(s)))}
    reset(){
        this.s=this.lane=this.speed=this.lateral=this.turbo=this.hit=this.time=this.bonus=this.reward=this.flashTime=0;
        this.shield=false;this.personalBest=this.firstClear=false;this.newCar=-1;
        this.rank=6; this.energy=65; this.boosting=false;
        this.rivals=Array.from({length:5},(_,i)=>({s:9+i*7,lane:[-3.7,2,5.2,-.8,-5.5][i],speed:0,seed:i,time:0}));
        this.items=[];
        for(let i=0,s=76;s<this.route.length-35;i++,s+=42+(i*7%25)){
            const lane=[0,4,-4,0,-4,4,0,4,-4][(i+this.track*2)%9];
            const {swing}=this.route;
            const kind=this.track>=3&&i%11===0?'shield':swing&&i%swing===2?'slider':i%5===3?'boost':i%3===1?'barrier':'cell';
            this.items.push({s,lane,kind,taken:false});
            if(i%4===2&&kind!=='slider')this.items.push({s,lane:lane===0?4:0,kind:'barrier',taken:false});
        }
    }
    start(){this.reset();this.phase='grid';this.count=2.75}
    // Keep moving obstacle collision and rendering on the same clock.
    itemLane(a:Item){
        return a.kind==='slider'?4.7*Math.sin(this.time*(1.25+this.track*.12)+a.s):a.lane;
    }
    notify(t:string){this.flash=t;this.flashTime=1.05}
    update(dt:number,c:Controls){
        if(this.phase==='grid'){
            this.count-=dt;
            if(this.count<=0){this.phase='go';this.notify('GO!')}
            return;
        }
        if(this.phase!=='go')return;
        const step=dt/Math.max(1,Math.ceil(dt*100));
        for(let t=0;t<dt-1e-7&&this.phase==='go';t+=step)this.tick(step,c);
    }
    private tick(dt:number,c:Controls){
        this.time+=dt; this.hit=Math.max(0,this.hit-dt);this.flashTime-=dt;this.turbo-=dt;
        this.boosting=(c.nitro&&this.energy>0&&this.speed>3)||this.turbo>0;
        if(this.boosting&&this.turbo<=0)this.energy=Math.max(0,this.energy-28*dt);
        const cap=this.top+(this.boosting?24:0);
        const accel=this.value(1);
        this.speed=clamp(this.speed+dt*(c.brake?-40:this.boosting?38:c.gas?accel:-10),0,Math.max(cap,this.speed-21*dt));
        const curve=(this.tangent(this.s+3)-this.tangent(this.s-3))/6;
        const drift=curve*this.speed*this.speed*.128/(1+this.tuning[2]*.16);
        this.lateral+=(c.turn*this.value(2)*Math.min(1,this.speed/8)-drift-this.lateral)*Math.min(1,dt*7);
        this.lane+=this.lateral*dt;
        if(Math.abs(this.lane)>6.7){
            this.lane=Math.sign(this.lane)*6.7;this.lateral*=-.4;
            if(!this.hit&&this.speed>16){this.hit=.52;this.speed*=.77;this.notify('擦碰护栏')}
        }
        this.s+=this.speed*dt*Math.cos(this.tangent(this.s));
        for(const d of this.rivals){
            if(d.time){d.s+=d.speed*dt;continue;}
            const targetSpeed=this.route.rivals+d.seed*1.9+Math.sin(this.time*.72+d.seed*3)*3.5;
            d.speed=Math.min(targetSpeed,d.speed+dt*(12+d.seed));
            d.s+=dt*d.speed*Math.cos(this.tangent(d.s));
            let lane=[-4,1.6,4.6,-1.6,-5.2][d.seed]+Math.sin(d.s*.024+d.seed)*1.3;
            // Look ahead and steer around the nearest hazard. A missed dodge slows the rival once.
            for(const item of this.items){
                const gap=item.s-d.s;
                if(gap>33)break;
                if(item.taken||gap < -1 ||(item.kind!=='barrier'&&item.kind!=='slider'))continue;
                const x=this.itemLane(item);
                if(gap<=0&&gap+d.speed*dt*Math.cos(this.tangent(d.s))>0&&Math.abs(d.lane-x)<1.95)d.speed*=.7;
                if(Math.abs(lane-x)<2.25)lane=clamp(x+(lane<x?-3:3),-6,6);
            }
            d.lane+=(lane-d.lane)*dt*2;
            if(d.s>=this.route.length)d.time=this.time;
            if(!this.hit&&Math.abs(d.s-this.s)<4.1&&Math.abs(d.lane-this.lane)<2.12){
                const side=this.lane>=d.lane?1:-1;
                this.hit=.5;this.lateral=side*8;d.lane=clamp(d.lane-side*1.2,-6.4,6.4);
                if(d.s>this.s&&!this.boosting)this.speed*=.8;
                if(this.boosting)d.speed*=.55;
            }
        }
        for(const a of this.items){
            if(a.taken||Math.abs(a.s-this.s)>2.1||Math.abs(this.lane-this.itemLane(a))>(a.kind==='cell'?1.5:2.05))continue;
            a.taken=true;
            if(a.kind==='shield'){this.shield=true;this.notify('护盾就绪  /  抵消一次路障')}
            if(a.kind==='cell'){this.energy=Math.min(100,this.energy+24);this.bonus+=10;this.notify('能量 +24   /   金币 +10')}
            if(a.kind==='boost'){this.turbo=1.4; this.notify('极速带！')}
            if(a.kind==='barrier'||a.kind==='slider'){
                if(this.boosting){this.bonus+=15;this.notify('冲破路障  +15')}
                else if(this.shield){this.shield=false;this.notify('护盾抵挡')}
                else{this.speed*=.52;this.hit=.65;this.notify('撞上路障')}
            }
        }
        this.rank=1+this.rivals.filter(d=>!!d.time||d.s>this.s).length;
        if(this.s>=this.route.length){
            const before=fleet.map((_,i)=>this.available(i));
            this.s=this.route.length;this.phase='finish';this.boosting=false;
            this.firstClear=!this.best[this.track];
            this.personalBest=this.firstClear||this.time<this.best[this.track];
            if(this.personalBest)this.best[this.track]=this.time;
            if(this.rank<=3)this.podiums++;
            if(this.rank===1)this.wins++;
            this.reward=65+(6-this.rank)*32+this.bonus+this.track*12+(this.firstClear?80:0);
            this.coins+=this.reward;
            this.unlocked=Math.max(this.unlocked,Math.min(routes.length-1,this.track+1));
            this.newCar=fleet.findIndex((_,i)=>!before[i]&&this.available(i));
        }
    }
}
