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
