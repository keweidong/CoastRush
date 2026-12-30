// Each route has its own road profile, obstacle rhythm and colour palette.
export const routes = [
    {name:'珊瑚海湾', length:1450, phase:0, turns:1, sky:0x258ee8, haze:0xffe3a2, sea:0x0abbca, theme:'热身赛', period:85, rise:2.6, arch:0, swing:0, rivals:46},
    {name:'落日群岛', length:1840, phase:2.2, turns:1.23, sky:0x7651c9, haze:0xff996c, sea:0x236fb1, theme:'拱桥冲刺', period:87, rise:2.9, arch:5, swing:0, rivals:48},
    {name:'极光海峡', length:2160, phase:4.1, turns:1.5, sky:0x112564, haze:0x52efce, sea:0x193f76, theme:'移动路障', period:95, rise:2.4, arch:0, swing:7, rivals:49},
    {name:'琥珀峡谷', length:1960, phase:1.6, turns:1.05, sky:0x0689b9, haze:0xffda90, sea:0x207e86, theme:'连续急弯', period:54, rise:3.2, arch:4, swing:8, rivals:50},
    {name:'月光港口', length:2240, phase:3.3, turns:1.26, sky:0x162259, haze:0x807acd, sea:0x202c59, theme:'霓虹隧道', period:70, rise:2, arch:3, swing:6, rivals:51},
    {name:'翡翠山脊', length:2380, phase:5.6, turns:1.12, sky:0x20aea9, haze:0xffefbc, sea:0x118594, theme:'起伏山路', period:67, rise:3.65, arch:0, swing:5, rivals:52},
    {name:'赤霞长堤', length:2570, phase:2.9, turns:1.55, sky:0xaa386b, haze:0xffbb76, sea:0x782f68, theme:'极速穿梭', period:112, rise:2.1, arch:5, swing:4, rivals:54},
    {name:'天际环湾', length:2860, phase:4.9, turns:1.34, sky:0x3157db, haze:0xffbce7, sea:0x1860a5, theme:'决胜巡回', period:66, rise:3.4, arch:4, swing:5, rivals:55}
];
export const colors = [0xff4928,0x16edc4,0xffbe16,0xb07aff,0xf5faff];
// Base units: forward speed (m/s), acceleration (m/s²) and lane-change speed (m/s).
export const fleet = [
    {name:'COMET', type:'均衡跑车', base:[58,18,11], need:0,paint:0},
    {name:'MANTA', type:'轻量敞篷', base:[56,21,13], need:1,paint:1},
    {name:'TORQUE', type:'肌肉轿跑', base:[62,20,10], need:3,paint:2},
    {name:'PRISM', type:'原型赛车', base:[64,21,12], need:6,paint:3}
];
export const prices=[110,195,280,365,480,620];
export const gains=[2.5,2.4,.75];
export const clamp=(x:number,l:number,h:number)=>Math.max(l,Math.min(h,x));
export class Season {
    track=0;unlocked=0;coins=0;wins=0;podiums=0;model=0;
    best=routes.map(()=>0);
    garage=fleet.map(v=>({paint:v.paint,tuning:[0,0,0]}));
    get route(){return routes[this.track]}
    get tuning(){return this.garage[this.model].tuning}
    get paint(){return this.garage[this.model].paint}
    set paint(i:number){this.garage[this.model].paint=i}
    available(i:number){return this.podiums>=fleet[i].need||this.unlocked>=fleet[i].need}
    select(i:number){if(!fleet[i]||!this.available(i))return false;this.model=i;return true}
    value(i:number,m=this.model,next=false){
        return fleet[m].base[i]+Math.min(prices.length,this.garage[m].tuning[i]+Number(next))*gains[i];
    }
    get top(){return this.value(0)}
    cost(i:number){return prices[this.tuning[i]]}
    upgrade(i:number){
        if(this.cost(i)===undefined||this.coins<this.cost(i))return false;
        this.coins-=this.cost(i);this.tuning[i]++;return true;
    }
    load(d:any){
        if(!d)return;
        this.coins=clamp(d.coins|0,0,1e8);
        this.unlocked=clamp(d.unlocked|0,0,routes.length-1);
        this.track=clamp(d.track|0,0,this.unlocked);
        this.podiums=clamp(d.podiums|0,0,1e7);
        this.wins=clamp(d.wins|0,0,this.podiums);
        this.best=this.best.map((_,i)=>Number.isFinite(d.best?.[i])?clamp(d.best[i],0,36000):0);
        this.garage.forEach((car,i)=>{
            const old=d.garage?.[i]??(i===0?d:null);
            if(!old)return;
            car.paint=clamp(old.paint|0,0,colors.length-1);
            car.tuning=car.tuning.map((_,j)=>clamp(old.tuning?.[j]|0,0,prices.length));
        });
        this.select(d.model|0);
    }
    profile(){
        const {coins,unlocked,track,model,garage,podiums,wins,best,paint,tuning}=this;
        return {coins,unlocked,track,model,garage,podiums,wins,best,paint,tuning};
    }
}
