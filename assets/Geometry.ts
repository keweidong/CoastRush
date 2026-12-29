import { Material, MeshRenderer, Node, utils, gfx, Mesh } from 'cc';
export type P=[number,number,number];
export const sin=Math.sin,cos=Math.cos,pi=Math.PI;
export function mix(a:number,b:number,t:number){
    let v=0;
    for(const s of [0,8,16])v|=Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t)<<s;
    return v;
}
export const shade=(c:number,t:number)=>mix(c,t>0?0xffffff:0x0c1233,Math.abs(t));
export class Geo {
    v:number[]=[];i:number[]=[];c:number[]=[];
    origin:P=[0,0,0];yaw=0;
    move(x=0,y=0,z=0,yaw=0){this.origin=[x,y,z];this.yaw=yaw}
    vertex([x,y,z]:P,c:number){
        const a=this.yaw;
        this.v.push(this.origin[0]+x*cos(a)+z*sin(a),this.origin[1]+y,this.origin[2]+z*cos(a)-x*sin(a));
        this.c.push((c>>16)/255,((c>>8)&255)/255,(c&255)/255,1);
    }
    tri(a:P,b:P,c:P,col:number){
        const n=this.v.length/3;
        this.vertex(a,col);this.vertex(b,col);this.vertex(c,col);this.i.push(n,n+1,n+2);
    }
    quad(a:P,b:P,c:P,d:P,col:number,top=col){
        const n=this.v.length/3;
        this.vertex(a,col);this.vertex(b,col);this.vertex(c,top);this.vertex(d,top);
        this.i.push(n,n+1,n+2,n,n+2,n+3);
    }
    box(x:number,y:number,z:number,w:number,h:number,l:number,color:number){
        const a=x-w/2,b=x+w/2,u=y-h/2,v=y+h/2,p=z-l/2,q=z+l/2;
        this.quad([a,u,q],[b,u,q],[b,v,q],[a,v,q],shade(color,-.17));
        this.quad([a,u,p],[b,u,p],[b,v,p],[a,v,p],color);
        this.quad([a,u,p],[a,u,q],[a,v,q],[a,v,p],shade(color,-.32));
        this.quad([b,u,p],[b,u,q],[b,v,q],[b,v,p],color);
        this.quad([a,v,p],[b,v,p],[b,v,q],[a,v,q],shade(color,.19));
        this.quad([a,u,p],[b,u,p],[b,u,q],[a,u,q],shade(color,-.4));
    }
    disc(x:number,y:number,z:number,r:number,color:number,n=32){
        for(let j=0;j<n;j++){
            const a=j*pi*2/n,b=(j+1)*pi*2/n;
            this.tri([x,y,z],[x+r*cos(a),y+r*sin(a),z],[x+r*cos(b),y+r*sin(b),z],color);
        }
    }
    mesh(){
        return utils.createMesh({positions:this.v,indices:this.i,colors:this.c},undefined,{calculateBounds:true});
    }
}
export class Painter {
    mat=new Material();
    meshes:Mesh[]=[];
    constructor(){
        this.mat.initialize({effectName:'builtin-unlit',defines:{USE_VERTEX_COLOR:true},states:{rasterizerState:{cullMode:gfx.CullMode.NONE}}});
    }
    bake(g:Geo){const mesh=g.mesh();this.meshes.push(mesh);return mesh}
    spawn(parent:Node,name:string,g:Geo|Mesh){
        const n=new Node(name);parent.addChild(n);
        const r=n.addComponent(MeshRenderer);
        r.mesh=g instanceof Geo?this.bake(g):g;r.setSharedMaterial(this.mat,0);return n;
    }
    clear(){for(const m of this.meshes)m.destroy();this.meshes=[];this.mat.destroy()}
}

// Polygon cross sections along the longitudinal axis. The tail faces +Z.
export function car(paint:number){
    const g=new Geo(),ink=0x101429,carbon=0x232947,glass=0x14294c;
    const hull=[
        [-2.38,.84,.36,.53],[-2.03,1.05,.42,.68],[-1.45,1.13,.47,.8],
        [-.8,1.07,.46,.79],[.48,1.07,.49,.85],[1.32,1.17,.49,.93],[2.08,1.11,.43,.86],[2.22,.96,.41,.78]];
    function section(i:number,f:number,h:number,sign:number):P{
        const [z,w]=hull[i];return [w*sign*f,h,z];
    }
    for(let i=1;i<hull.length;i++){
        const a=i-1,low=hull[a][2],high=hull[a][3],l=hull[i][2],h=hull[i][3];
        for(const s of [-1,1]){
            const pt=(k:number,f:number,y:number)=>section(k,f,y,s);
            g.quad(pt(a,.91,.18),pt(i,.91,.18),pt(i,1,l),pt(a,1,low),shade(paint,-.56),shade(paint,-.22));
            g.quad(pt(a,1,low),pt(i,1,l),pt(i,.97,h-.09),pt(a,.97,high-.09),shade(paint,s<0?-.09:-.25));
            g.quad(pt(a,.97,high-.09),pt(i,.97,h-.09),pt(i,.82,h),pt(a,.82,high),shade(paint,.28));
            g.quad(pt(a,.82,high),pt(i,.82,h),pt(i,0,h+.035),pt(a,0,high+.035),paint);
            if(i<4||i>5)g.quad(pt(a,.22,high+.04),pt(i,.22,h+.04),pt(i,.08,h+.05),pt(a,.08,high+.05),0xfff3d8);
        }
    }
    g.box(0,.46,2.13,1.91,.62,.18,paint);
    g.box(0,.37,-2.32,1.72,.34,.14,paint);
    g.box(0,.317,-2.402,.81,.166,.035,ink);
    g.box(0,.198,-2.379,1.81,.071,.14,carbon);
    for(const side of [-1,1]){
        g.box(side*.663,.324,-2.402,.316,.106,.04,carbon);
        g.box(side*.657,.329,-2.429,.17,.028,.035,0xc5f2ff);
        g.box(side*.644,.553,-2.391,.48,.088,.042,ink);
    }
    g.box(0,.185,0,2.08,.15,4.48,ink);
    const shell=[[-1.17,.88,.78],[-.34,.71,1.29],[.43,.72,1.33],[1.38,.92,.92]];
    for(let i=1;i<shell.length;i++){
        const [z,x,y]=shell[i-1],[Z,X,Y]=shell[i];
        const roof=i===2;
        g.quad([-x,y,z],[x,y,z],[X,Y,Z],[-X,Y,Z],roof?paint:0x41839d,roof?shade(paint,.22):glass);
        for(const s of [-1,1]){
            g.quad([s*.94,.76,z],[s*.96,.81,Z],[s*X,Y,Z],[s*x,y,z],ink,0x285578);
            g.quad([s*x,y+.012,z],[s*X,Y+.012,Z],[s*(X+.047),Y-.033,Z],[s*(x+.047),y-.033,z],paint);
            if(roof)g.quad([s*.09,y+.01,z],[s*.09,Y+.01,Z],[s*.23,Y+.01,Z],[s*.23,y+.01,z],0xfff3d8);
        }
    }
    for(let k=0;k<4;k++){
        const t=.18+k*.19;
        g.box(0,1.35-.41*t,.43+.95*t,1.38+.23*t,.028,.053,0x263853);
    }
    g.box(0,.615,2.231,1.93,.26,.06,ink);
    g.box(0,.32,2.24,2.02,.18,.15,carbon);
    g.box(0,.565,2.273,.49,.155,.035,0xffecc6);
    g.box(0,.59,2.299,.29,.055,.02,ink);
    for(const s of [-1,1]){
        g.box(s*.64,.642,2.269,.644,.092,.035,0xff154a);
        for(let i=0;i<3;i++)g.box(s*(.45+i*.19),.649,2.29,.15,.045,.02,0xffcc95);
        g.box(s*.77,.25,2.345,.3,.142,.12,0x94bac6);
        g.box(s*.77,.25,2.415,.22,.088,.035,ink);
        g.box(s*.68,1.018,1.84,.07,.34,.13,carbon);
        g.box(s*1.14,1.185,1.88,.06,.19,.43,paint);
        g.box(s*1.1,.84,-.58,.33,.105,.19,paint);
        g.box(s*1.032,.26,0,.15,.15,2.15,ink);
        g.box(s*.62,.494,-2.397,.39,.086,.044,0xfffada);
        for(const z of [-1.48,1.42]){
            const wheel=(a:number,r:number,w:number):P=>[s*w,.395+r*cos(a),z+r*sin(a)];
            for(let j=0;j<16;j++){
                const a=j*pi/8,b=a+pi/8;
                g.quad(wheel(a,.39,.82),wheel(b,.39,.82),wheel(b,.39,1.16),wheel(a,.39,1.16),j%2?ink:0x161932);
                for(const [r,R,w,c] of [[.276,.39,1.16,ink],[.23,.276,1.165,0xbdc6dc],[.061,.23,1.17,j%2?carbon:0x70849a],[0,.062,1.18,0xffb531]]){
                    g.quad(wheel(a,r,w),wheel(b,r,w),wheel(b,R,w),wheel(a,R,w),c);
                }
            }
        }
    }
    g.box(0,1.165,1.89,2.29,.085,.34,ink);
    g.box(0,1.2,2.052,2.22,.028,.046,paint);
    for(let i=-2;i<=2;i++)g.box(i*.175,.205,2.31,.05,.17,.2,ink);
    g.quad([-1.22,.058,-2.35],[1.21,.058,-2.35],[1.32,.058,2.36],[-1.17,.058,2.36],0x21223a);
    return g;
}
