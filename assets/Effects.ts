import { Vec3, Quat } from 'cc';
import type { Coast } from './Coast';
import { pipeX, pipeY, pipeZ } from './Coachwork';
import { sin, cos, pi } from './Geometry';
import { colors } from './Season';

type Point={x:number;y:number;scale:number};
type Particle={x:number;y:number;z:number;vx:number;vy:number;vz:number;life:number;age:number;color:string;smoke:boolean};
const cyan='32,214,255',ice='205,255,255',red='255,14,54',gold='255,169,31',violet='179,107,255';

// Project anchors in local car coordinates onto the transparent HUD before drawing controls.
export class Effects {
    private inv=new Quat();
    private tmp=new Vec3();
    private particles:Particle[]=[];
    private hit=0; private bonus=0; private shield=false; private smoke=0;
    draw(g:CanvasRenderingContext2D,w:number,h:number,world:Coast,brake:boolean,dt:number){
        const r=world.r,t=world.clock,cam=world.camera,body=world.cars[0];
        const race=r.phase==='go'||r.phase==='pause',model=Math.floor(world.bodyKey/colors.length);
        const focal=h*.5/Math.tan(cam.fov*pi/360);
        const v=this.tmp;
        Quat.invert(this.inv,cam.node.worldRotation);
        const project=(x:number,y:number,z:number):Point=>{
            v.set(x,y,z);Vec3.transformMat4(v,v,body.worldMatrix);
            Vec3.subtract(v,v,cam.node.worldPosition);Vec3.transformQuat(v,v,this.inv);
            const scale=focal/Math.max(.2,-v.z);
            return {x:w*.5+v.x*scale,y:h*.5-v.y*scale,scale};
        };
        const glow=(p:Point,rx:number,ry:number,c:string,alpha:number)=>{
            if(alpha<.01)return;
            g.save();g.translate(p.x,p.y);g.scale(rx*p.scale,ry*p.scale);
            const grad=g.createRadialGradient(0,0,0,0,0,1);
            grad.addColorStop(0,'rgba('+c+','+alpha+')');
            grad.addColorStop(.42,'rgba('+c+','+alpha*.42+')');
            grad.addColorStop(1,'rgba('+c+',0)');
            g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
        };
        const line=(p:Point,q:Point,thickness:number,c:string,a:number)=>{
            g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);
            g.strokeStyle='rgba('+c+','+a+')';g.lineWidth=thickness;g.stroke();
        };
        Vec3.subtract(v,cam.node.worldPosition,body.worldPosition);
        const forward=-Vec3.dot(body.forward,v),side=Vec3.dot(body.right,v);
        const y=model===2?.78:.697,led=model===3?cyan:red;
        const boost=world.flame.active;
        g.save();g.globalCompositeOperation='lighter';
        for(const s of [-1,1]){
            const visibility=Math.min(1,Math.max(0,(Math.abs(forward)-2.28)*.42));
            if(forward>0){
                const stop=race&&brake;
                const lamp=project(s*.719,y+.034,2.454);
                const intensity=visibility*(stop?.96:.55);
                glow(lamp,.47,.235,stop?red:led,intensity);
                glow(lamp,.53,.048,ice,intensity*.69);
                if(stop)glow(project(s*.74,.025,2.64),.62,.12,red,.51);
            }else{
                const lamp=project(s*.763,model===2?.655:.536,-2.472);
                glow(lamp,.397,.275,cyan,visibility*.49);
                glow(lamp,.578,.046,ice,visibility*.75);
            }
            if(s*side>2.45){
                for(let j=-2;j<=2;j++)glow(project(s*(model===3?1.249:1.158),.102,j*.401),.355,.108,model===3?cyan:ice,.13);
            }
            if(boost){
                const length=world.flame.scale.z;
                glow(project(s*pipeX,.079,2.94),.556,.217,cyan,.52);
                glow(project(s*pipeX,pipeY,pipeZ+.36*length),.351,.454,cyan,.72);
                glow(project(s*pipeX,pipeY,pipeZ+.22*length),.138,.277,ice,.93);
                glow(project(s*pipeX,pipeY,pipeZ+.836*length),.157,.216,cyan,.55);
                for(let j=0;j<17;j++){
                    const f=(t*(1.82+.73*sin(j))+j*.618)%1;
                    const z=pipeZ+.19+f*1.79,angle=j*2.401+s;
                    const x=s*pipeX+(.075+.245*f)*cos(angle),Y=pipeY+(.11+.146*f)*sin(angle);
                    const p=project(x,Y,z);
                    line(p,project(x+.016*cos(angle),Y+.018*sin(angle),z+.046+.19*f),p.scale*.014,j%3?ice:cyan,.97-f*.946);
                }
            }
        }
        if(boost){
            for(let j=0;j<40;j++){
                const a=j*2.399,b=(t*(1.42+.32*sin(j))+.618*j)%1;
                const x=cos(a)*w*.78,y=sin(a)*h*.89,d=.407+.52*b;
                const mid=w*.5,cy=h*.42;
                g.beginPath();g.moveTo(mid+x*d,cy+y*d);g.lineTo(mid+x*(d-.093),cy+y*(d-.093));
                g.lineWidth=1+(j%5)*.64;g.strokeStyle='rgba(151,246,255,'+(.64*sin(pi*b))+')';g.stroke();
            }
        }
        if(!race){this.particles.length=0;this.hit=this.bonus=this.smoke=0;this.shield=false}
        if(race&&r.shield){
            for(let j=0;j<64;j++){
                const a=j*pi/64,b=(j+1)*pi/64;
                const shell=(v:number)=>project(1.49*cos(v),.29+.071*cos(4*v+t*4),2.829*sin(v));
                const p=shell(a);
                line(p,shell(b),p.scale*.022,violet,.63+.3*cos(6*a+t*4));
                if(j%4===0)glow(p,.156,.296,violet,.39);
            }
        }
        if(r.phase==='go'){
            const impact=r.hit>this.hit,shield=r.shield!==this.shield;
            if(impact||shield||r.bonus>this.bonus){
                for(let j=0;j<34;j++){
                    const a=j*2.4,s=j%2?1:-1;
                    this.particles.push({x:s*(.8+.298*cos(a)),y:.34,z:2.23,vx:s*(1.4+cos(a)*2.2),
                        vy:(impact?2.95:4.8)+sin(a)*2.7,vz:2+1.99*sin(8*a),life:.32+.19*(1+cos(a)),age:0,
                        color:shield?violet:impact?(j%3?gold:'255,86,25'):j%3?cyan:ice,smoke:false});
                }
            }
            this.hit=r.hit;this.bonus=r.bonus;this.shield=r.shield;
            if(r.speed>13&&(brake||Math.abs(r.lateral)>8.4)){
                this.smoke+=dt;
                while(this.smoke>.044){
                    this.smoke-=.044;
                    for(const s of [-1,1])this.particles.push({x:s*1.09,y:.129,z:1.72,vx:s*.68-r.lateral*.185,
                        vy:.49+.223*cos(54*t+s),vz:5,life:.423,age:0,color:'205,219,239',smoke:true});
                }
            }
            if(this.particles.length>104)this.particles.splice(0,this.particles.length-104);
        }
        const step=r.phase==='go'?dt:0;
        for(let i=this.particles.length-1;i>=0;i--){
            const f=this.particles[i];
            f.age+=step;
            if(f.age>=f.life){this.particles.splice(i,1);continue}
            f.x+=f.vx*step;f.y+=f.vy*step;f.z+=f.vz*step;
            const a=f.age/f.life,p=project(f.x,f.y,f.z);
            if(f.smoke)glow(p,.17+.46*a,.12+.334*a,f.color,.245*(1-a));
            else{
                f.vy-=step*10;
                if(f.y<.05){f.y=.05;f.vy=Math.abs(f.vy)*.49}
                line(p,project(f.x-f.vx*.042,f.y-f.vy*.042,f.z-.122),.019*p.scale,f.color,1-a);
                glow(p,.076,.076,f.color,.75*(1-a));
            }
        }
        g.restore();
    }
}
