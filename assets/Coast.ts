import { Camera, Node, Vec3, Mesh, MeshRenderer } from 'cc';
import { Race } from './Race';
import { colors, fleet } from './Season';
import { Geo, Painter, P, mix, shade, sin, cos, pi } from './Geometry';
import { car, wheel, jets, pipeZ } from './Coachwork';
import { Effects } from './Effects';
const rad=180/pi;
const white=0xfff5dd,night=0x20253f,orange=0xff592a,gold=0xffcd37;

export class Coast {
    root=new Node('Coast');
    paint=new Painter();
    cars:Node[]=[];
    tyres:Node[][]=[];
    bodies=new Map<number,Mesh>();
    bodyKey=-1;
    drops:Node[]=[];
    tiles:Node[]=[];
    sky:Node;
    flame:Node;
    effects=new Effects();
    clock=0;
    private surge=0;
    constructor(parent:Node, public r:Race, public camera:Camera){
        parent.addChild(this.root);
        this.sky=this.paint.spawn(this.root,'Skyline',this.skyline());
        for(let i=-1;i<=Math.ceil((r.route.length+384)/96);i++){
            this.tiles.push(this.paint.spawn(this.root,'Coast '+i,this.road(i*96)));
        }
        const tireMesh=this.paint.bake(wheel()),shadow=new Geo();
        for(let i=0;i<36;i++){
            const corner=(a:number,r:number):P=>[Math.sign(cos(a))*Math.pow(Math.abs(cos(a)),.44)*1.34*r,.044,Math.sign(sin(a))*Math.pow(Math.abs(sin(a)),.44)*2.55*r];
            const a=i*pi/18,b=(i+1)*pi/18;
            shadow.tri([0,.044,0],corner(a,.89),corner(b,.89),0x10142a);
            shadow.quad(corner(a,.89),corner(b,.89),corner(b,1),corner(a,1),0x10142a,0x333855);
        }
        const under=this.paint.bake(shadow);
        this.cars=[colors[r.paint],0x2fc3ff,0xfb3566,0x7fe548,0x7848e7,0xffbb00].map((color,i)=>{
            const body=this.paint.spawn(this.root,'Driver '+i,car(color,i?i%fleet.length:r.model));
            this.paint.spawn(body,'Contact shadow',under);
            this.tyres.push([-1,1,-1,1].map((side,j)=>{
                const hub=this.paint.spawn(body,'Wheel '+j,tireMesh);
                hub.setPosition(side*(i%fleet.length===3?1.092:1.01),.394,j<2?-1.48:1.42);
                return hub;
            }));
            return body;
        });
        this.tyres[0].forEach((hub,j)=>hub.setPosition((j%2===0?-1:1)*(r.model===3?1.092:1.01),.394,j<2?-1.48:1.42));
        this.bodyKey=r.model*colors.length+r.paint;
        this.bodies.set(this.bodyKey,this.cars[0].getComponent(MeshRenderer)!.mesh!);
        this.flame=this.paint.spawn(this.cars[0],'Boost',jets());
        this.flame.setPosition(0,0,pipeZ);
        const cell=new Geo(),barrier=new Geo(),boost=new Geo();
        for(let i=0;i<8;i++){
            const a=i*pi/4,b=a+pi/4;
            const p=(t:number):P=>[cos(t)*.49,0,sin(t)*.49];
            cell.tri(p(a),p(b),[0,.65,0],i%2?0xf4fff5:0x48fff9);
            cell.tri(p(a),p(b),[0,-.65,0],i%2?0x01cad6:0x068fff);
        }
        for(const s of [-1,1])barrier.box(s*.79,.52,0,.18,1.02,.48,night);
        barrier.box(0,.73,0,2.25,.75,.32,orange);
        for(let i=0;i<4;i++){
            const x=i*.52-1.08;
            barrier.quad([x,.38,.168],[x+.25,.38,.168],[x+.56,1.09,.168],[x+.31,1.09,.168],white);
        }
        boost.box(0,.06,0,3.5,.08,5,0x017c92);
        for(const s of [-1,1])for(let i=-1;i<=1;i++)boost.quad([0,.107,i*1.45-.9],[1.55*s,.107,i*1.45],[1.55*s,.107,i*1.45+.77],[0,.107,i*1.45-.13],0x68ffdf);
        const slider=new Geo();
        slider.box(0,.64,0,2.38,1.22,.76,0x432556);
        slider.box(0,1.31,0,2.52,.16,.8,0xff4386);
        for(const side of [-1,1]){
            slider.box(side*1.15,.6,0,.17,1.28,.84,0xff5858);
            for(const y of [-1,1])slider.quad([side*.21,.64+y*.47,.4],[side*.6,.64+y*.47,.4],[side*1.02,.64,.4],[side*.66,.64,.4],0xffe139);
        }
        const shield=new Geo();
        for(const side of [-1,1]){
            shield.quad([0,-.86,0],[side*.64,-.23,0],[side*.7,.49,0],[0,.79,0],0x8d48ff,0xffcbff);
            shield.quad([0,-.56,.01],[side*.42,-.12,.01],[side*.46,.36,.01],[0,.55,.01],0x441eb9,0xb357fd);
        }
        shield.box(0,0,.05,.12,.55,.04,white);shield.box(0,0,.05,.52,.12,.04,white);
        const meshes={shield:this.paint.bake(shield),slider:this.paint.bake(slider),cell:this.paint.bake(cell),barrier:this.paint.bake(barrier),boost:this.paint.bake(boost)};
        this.drops=r.items.map(a=>this.paint.spawn(this.root,a.kind,meshes[a.kind]));
        this.draw(0);
    }
    dispose(){this.root.active=false;this.root.destroy();this.paint.clear()}
    private at(s:number,lane=0,h=0):P{
        const a=this.r.tangent(s);
        return [this.r.center(s)+lane*cos(a),this.r.hill(s)+h,-s+lane*sin(a)];
    }
    private skyline(){
        const g=new Geo(),{sky,haze,sea}=this.r.route;
        // A cylindrical horizon stays at optical infinity as the camera follows the road.
        for(let i=-16;i<16;i++){
            const a=i*pi/16,b=a+pi/16;
            const p=(t:number,y:number,r=485):P=>[r*sin(t),y,-r*cos(t)];
            g.quad(p(a,-36),p(b,-36),p(b,72),p(a,72),haze,mix(haze,sky,.71));
            g.quad(p(a,72),p(b,72),p(b,247),p(a,247),mix(haze,sky,.71),sky);
            g.quad(p(a,247),p(b,247),p(b,620),p(a,620),sky);
            g.quad(p(a,-600),p(b,-600),p(b,-36),p(a,-36),sea,mix(haze,sea,.4));
        }
        g.move(0,0,0,.26);
        g.disc(0,39,-399,39,0xffdf89,64);g.disc(0,39,-398,36,0xfff9c8,64);
        for(let i=-20;i<20;i++){
            g.move(0,0,0,i*.18);
            const h=8+26*(1+sin(i*1.37))*.5;
            g.tri([-67,-18,-312],[7,h,-314],[74,-18,-312],mix(sky,haze,.43));
            g.tri([7,h,-314],[37,-18,-309],[73,-18,-312],mix(sky,haze,.57));
            if(i%2){
                const y=65+55*(1+sin(i*881));
                for(let j=0;j<4;j++)g.box(-41+j*20,y+3*j,-365,68-j*9,3+j,3,mix(white,haze,.27));
            }
        }
        return g;
    }
    private palm(g:Geo,scale:number){
        const k=scale;
        for(let j=0;j<6;j++)g.box(.07*j*k,(j*.83+.3)*k,0,(.385-j*.013)*k,.91*k,(.414-j*.014)*k,j%2?0x9a5044:0xc5784c);
        for(let j=0;j<10;j++){
            const a=j*2.4,u=cos(a),v=sin(a),l=(j%2?2.8:2.3)*k;
            const p:P=[.38*k,5*k,0],tip:P=[.38*k+u*l,(j%2?4.34:5.6)*k,v*l];
            const m:P=[.38*k+u*l*.51,(j%2?5.52:6.05)*k,v*l*.51];
            for(const s of [-1,1]){
                const f:P=[m[0]+s*v*.61*k,m[1]-.37*k,m[2]-s*u*.61*k];
                const color=s>0?0x79da64:0x13987c;
                g.tri(p,m,f,color);g.tri(m,f,tip,shade(color,-.1));
            }
        }
    }
    private road(start:number){
        const r=this.r,g=new Geo();
        const strip=(s:number,t:number,l:number,u:number,y:number,h:number,c:number)=>{
            g.quad(this.at(s,l,y),this.at(s,u,h),this.at(t,u,h),this.at(t,l,y),c);
        };
        for(let i=0;i<32;i++){
            const s=start+i*3,t=s+3;
            strip(s,t,-8,8,0,0,i%2?0x404562:0x424764);
            for(const side of [-1,1]){
                strip(s,t,side*6.68,side*6.82,.018,.018,white);
                strip(s,t,side*6.94,side*7.8,.02,.02,i%2?white:orange);
                strip(s,t,side*7.8,side*7.8,-8,.52,0x253653);
                strip(s,t,side*7.74,side*7.98,.52,.52,i%4<2?0x7de1ec:0xb1f4fa);
                strip(s,t,side*7.765,side*7.765,.27,.45,i%4<2?0x169cba:0xf7fffe);
                if(i%3===0)strip(s,t,side*2.31,side*2.41,.015,.015,0xcbd3e3);
            }
        }
        const arch=r.route.arch;
        if(arch&&start>0&&start+96<r.route.length&&start/96%arch===1){
            const light=[0,0xffc162,0x49ffff,0xffb02e,0x39ecff,0x42ed97,0xff5777,0xb2ff44][r.track];
            for(let j=0;j<32;j++){
                const s=start+3*j;
                for(const side of [-1,1]){
                    if(r.track===4||r.track===7){
                        strip(s,s+3,7.94*side,7.94*side,.38,5,0x1d2344);
                        strip(s,s+3,7.94*side,5.8*side,5,7.2,0x2a365b);
                        strip(s,s+3,5.8*side,0,7.2,7.2,0x131b3b);
                        strip(s,s+3,7.89*side,7.89*side,.93,1.11,light);
                    }
                    if(j%4===0){
                        g.move(...this.at(s),-r.tangent(s));
                        g.box(side*7.65,3.49,0,.46,7.1,.48,night);
                        g.box(side*7.36,3.45,0,.15,6.9,.18,light);
                        g.box(side*3.85,6.95,0,7.92,.55,.67,night);
                        g.box(side*3.65,6.62,0,7.4,.14,.45,light);
                        g.move();
                    }
                }
            }
        }
        const water=r.route.sea;
        g.quad([-410,-6,-start],[410,-6,-start],[410,-6,-start-96],[-410,-6,-start-96],water);
        let seed=(start+3571)*193;
        const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
        for(let j=0;j<50;j++){
            const x=rand()*230-115,z=-start-rand()*96;
            g.quad([x,-5.96,z],[x+3,-5.96,z+.45],[x+12,-5.96,z],[x+5,-5.96,z-.6],mix(water,white,.34));
        }
        for(let j=0;j<8;j++){
            const s=start+j*12,side=j%2?-1:1;
            const [x,y,z]=this.at(s,side*(24+rand()*42));
            g.move(x,-6,z,rand()*pi);
            const l=5+rand()*10,h=5+rand()*9;
            for(let k=0;k<7;k++){
                const pt=(i:number,y:number,f:number):P=>[cos(i*pi*2/7)*l*f,y,sin(i*pi*2/7)*l*f];
                const base=mix(0x56567e,0xa97076,rand());
                g.quad(pt(k,0,1),pt(k+1,0,1),pt(k+1,h*.8,.6),pt(k,h*.8,.6),base,shade(base,.23));
                g.tri(pt(k,h*.8,.6),pt(k+1,h*.8,.6),[2,h,0],mix(0x147d74,0x9ddd62,rand()));
            }
            g.move(x,h*.85-6,z,rand()*pi);this.palm(g,.9+rand()*.7);
            const [u,v,w]=this.at(s,side*8.7);
            if(Math.abs(s)<10)continue;g.move(u,v,w,-r.tangent(s));
            if(j%4<2){
                g.box(0,-3.6,0,1.55,7.24,1.55,0x426481);
                if(r.track===4||r.track===7){
                    const height=6+rand()*19;
                    g.box(side*9,height/2-5,0,8,height,8,0x202b52);
                    for(let row=0;row<height-5;row+=1.7)
                        g.box(side*9,row,4.03,6.3,.33,.16,row%2<1?0x4bd6ee:0xff8e66);
                }else this.palm(g,.82+rand()*.48);
            }else{
                g.box(0,1.33,0,.12,3.9,.14,night);
                g.box(0,2.05,0,1.98,1.3,.17,0x1d304d);
                const sign=r.tangent(s+13)<r.tangent(s)?-1:1;
                for(const d of [-1,1])for(const f of [-1,1]){
                    const a=d*.44;
                    g.quad([a-.38*sign,2.05+f*.52,.1],[a+.05*sign,2.05+f*.52,.1],[a+.44*sign,2.05,.1],[a,2.05,.1],gold);
                }
            }
        }
        for(const s of [18,r.route.length]){
            if(s<start||s>=start+96)continue;
            g.move(...this.at(s),-r.tangent(s));
            for(let i=-10;i<10;i++)for(let j=0;j<2;j++){
                const c=(i+j)%2?night:white;
                g.box(i*.76+.38,.041,j*.76-4,.76,.032,.76,c);
                g.box(i*.76+.38,6.5+j*.76,-4,.76,.76,.46,c);
            }
            for(const side of [-1,1]){
                g.box(side*7.68,3.7,-4,.65,8.4,.87,orange);
                g.box(side*7.68,4.2,-4,.92,2,1.02,night);
                for(let j=0;j<3;j++)g.box(side*7.68,3.6+j*.58,-3.44,.5,.23,.16,gold);
            }
            g.box(0,7.8,-4,16,.18,.62,orange);
        }
        return g;
    }
    draw(dt:number,preview=this.r.model,angle:number|null=null){
        const r=this.r,home=r.phase==='home'||r.phase==='garage'||r.phase==='finish';
        if(r.phase!=='pause'){
            this.clock+=dt;
            this.surge+=((r.boosting?1:0)-this.surge)*(1-Math.exp(-dt*10));
        }
        const t=this.clock,shake=r.hit*.075*sin(t*110),s=r.s;
        this.tiles.forEach((n,i)=>n.active=(i-1)*96<s+384&&i*96>s-50);
        const model=r.phase==='garage'?preview:r.model;
        const color=r.garage[model].paint;
        const key=model*colors.length+color;
        if(key!==this.bodyKey){
            if(!this.bodies.has(key))this.bodies.set(key,this.paint.bake(car(colors[color],model)));
            this.cars[0].getComponent(MeshRenderer)!.mesh=this.bodies.get(key)!;
            this.tyres[0].forEach((hub,j)=>{
                hub.setPosition((j%2===0?-1:1)*(model===3?1.092:1.01),.394,j<2?-1.48:1.42);
            });
            this.bodyKey=key;
        }
        this.cars.forEach((n,i)=>{
            const d=i?r.rivals[i-1]:r;
            n.active=i===0||(!home&&d.s-s>-13&&d.s-s<238);
            if(!n.active)return;
            n.setPosition(...this.at(d.s,d.lane,.035));
            const roll=-(d.s/.39*rad)%360;
            this.tyres[i].forEach((hub,j)=>{
                const left=j%2===0;
                const steer=!i&&j<2&&!home?-r.lateral*1.5:0;
                hub.setRotationFromEuler(left?-roll:roll,steer+(left?180:0),0);
            });
            n.setRotationFromEuler(rad*r.slope(d.s),-rad*r.tangent(d.s)-(i?0:r.lateral*.86),i?0:-r.lateral*.23);
        });
        this.flame.active=r.boosting&&!home;
        this.flame.setScale(1,1,.94+.143*sin(51*t)+.083*cos(119*t));
        this.drops.forEach((n,i)=>{
            const a=r.items[i];n.active=!home&&!a.taken&&a.s-s<205&&a.s-s>-7;
            if(!n.active)return;
            const floating=a.kind==='cell'||a.kind==='shield';
            n.setPosition(...this.at(a.s,r.itemLane(a),floating?1.31+.24*sin(t*3+i):.03));
            n.setRotationFromEuler(rad*r.slope(a.s),a.kind==='cell'?t*84:-rad*r.tangent(a.s),0);
        });
        const cam=this.camera.node;
        const a=r.tangent(s),[x,y,z]=this.at(s,r.lane);
        if(home){
            const garage=r.phase==='garage';
            const orbit=garage ? (angle??(.702+.179*sin(t*.49))):.74+sin(t*.35)*.08;
            const ang=orbit-a;
            const width=typeof window!=='undefined'?window.innerWidth/window.innerHeight:1.78;
            const narrow=width<1.28;
            const dist=narrow?Math.max(9,7.85/width):garage?Math.max(8.4,14.35/width):Math.max(7.25,12.35/width);
            cam.setPosition(x+sin(ang)*dist,y+2.45,z+cos(ang)*dist);
            const offset=narrow?0:garage?2.22:1.83;
            const aimY=narrow?(garage||r.phase==='finish'?-.76:1.3):1.045;
            cam.lookAt(new Vec3(x-offset*cos(ang),y+aimY,z+offset*sin(ang)));
            this.camera.fov=41;
        }else{
            const aspect=window.innerWidth/window.innerHeight;const offset=7.36+r.speed*.009+Math.max(0,1-aspect)*3;
            cam.setPosition(x-sin(a)*offset+shake,y+3.32-r.slope(s)*offset,z+cos(a)*offset);
            const aim=this.at(s+12,r.lane*.82,-.69);
            cam.lookAt(new Vec3(...aim));this.camera.fov=53+Math.max(0,1-aspect)*38+r.speed*.065+this.surge*5;
        }
        this.sky.setPosition(cam.position.x,0,cam.position.z);
    }
}
