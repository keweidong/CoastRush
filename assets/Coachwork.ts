import { Geo, P, shade, mix, sin, cos, pi } from './Geometry';

const black=0x080e20, carbon=0x171f35, edge=0x435775, metal=0x9db7d4, ice=0xe8fbff;
const red=0xff1747, aqua=0x49fafa;
export const pipeX=.765, pipeY=.327, pipeZ=2.48;
const polar=(r:number,a:number,z:number):P=>[r*cos(a),r*sin(a),z];

// Lathed metal trim and inset lenses. Positions are local to the hub or exhaust.
function ring(g:Geo,r:number,R:number,z:number,Z:number,c:number,C:number,n=20){
    for(let i=0;i<n;i++){
        const a=i*2*pi/n,b=(i+1)*2*pi/n;
        g.quad(polar(r,a,z),polar(r,b,z),polar(R,b,Z),polar(R,a,Z),c,C);
    }
}
export function wheel(){
    const g=new Geo();
    g.move(0,0,0,pi/2);
    const rubber=0x101423;
    g.disc(0,0,-.167,.355,black);
    ring(g,.355,.389,-.167,-.123,rubber,0x202437,32);
    ring(g,.389,.389,-.123,.118,rubber,0x1b2134,32);
    ring(g,.389,.372,.118,.157,0x252c3c,rubber,32);
    ring(g,.372,.313,.157,.175,rubber,black,32);
    ring(g,.313,.298,.175,.181,edge,ice,32);
    ring(g,.298,.286,.181,.151,metal,black,32);
    g.disc(0,0,.15,.291,black);
    ring(g,.13,.237,.152,.152,carbon,edge);
    ring(g,.225,.234,.153,.153,carbon,metal);
    for(let i=0;i<20;i++){
        const a=i*pi/10;
        g.disc(.2*cos(a),.2*sin(a),.154,.012,black,5);
        g.quad(polar(.325,a,.174),polar(.325,a+.07,.174),polar(.357,a+.105,.165),polar(.357,a+.053,.165),0x292d3e,rubber);
    }
    for(let i=0;i<5;i++){
        const a=i*.4*pi;
        for(const side of [-1,1]){
            const b=a+side*.265+.09;
            g.quad(polar(.064,a-.25,.189),polar(.064,a+.25,.189),polar(.29,b+.065,.178),polar(.29,b-.082,.178),edge,metal);
            g.quad(polar(.074,a,.192),polar(.074,a+.22,.192),polar(.29,b+.065,.181),polar(.29,b,.181),0xa4bed6,ice);
        }
        g.disc(.054*cos(a),.054*sin(a),.199,.01,ice,6);
    }
    ring(g,.035,.082,.205,.191,black,edge);
    g.disc(0,0,.206,.037,0xffb836,10);
    return g;
}

// Width, belt height and crown of the body at each longitudinal station.
type Section=[number,number,number,number];
function profile(rows:Section[],z:number){
    const k=rows.findIndex(row=>row[0]>=z);
    if(k<=0)return k===0?rows[0]:rows[rows.length-1];
    const a=rows[k-1],b=rows[k],t=(z-a[0])/(b[0]-a[0]);
    return a.map((v,i)=>v+(b[i]-v)*t);
}
export function car(paint:number,model=0){
    const g=new Geo(),open=model===1,muscle=model===2,proto=model===3;
    const bright=shade(paint,.52),light=shade(paint,.22),dark=shade(paint,-.42),low=shade(paint,-.69);
    const trim=proto?aqua:muscle?carbon:paint===0xf5faff?0x224acb:ice;
    const wide=proto?.082:0, lift=muscle?.083:0;
    const stations:Section[]=[
        [-2.42,.94,.536,.626],[-2.19,1.104,.676,.732],[-1.91,1.162,.764,.783],
        [-1.48,1.17,.833,.826],[-1.12,1.143,.788,.862],[-.87,1.105,.756,.882],
        [-.28,1.075,.733,.9],[.28,1.078,.759,.905],[.92,1.146,.844,.93],
        [1.42,1.175,.889,.945],[1.96,1.146,.856,.931],[2.23,1.1,.822,.919],[2.38,1.003,.797,.904]
    ];
    for(const row of stations){
        row[1]+=wide;row[2]+=lift;row[3]+=lift;
        if(muscle&&row[0]<-1){row[2]+=.066;row[3]+=.066}
    }
    const arcs=[-1.48,1.42];
    const cuts=stations.map(row=>row[0]);
    for(const z of arcs)for(let i=-6;i<=6;i++)cuts.push(z+.428*sin(i*pi/12));
    const zs=Array.from(new Set(cuts)).sort((a,b)=>a-b);
    for(const s of [-1,1]){
        const pt=(x:number,y:number,z:number):P=>[s*x,y,z];
        const section=(z:number)=>{
            const [,w,b,h]=profile(stations,z);
            const d=Math.min(...arcs.map(a=>Math.abs(z-a)));
            const arch=d<=.42801?.397+Math.sqrt(Math.max(0,.428**2-d*d)):.167;
            const shoulder=Math.max(b,arch+.026);
            const rim=d<=.42801?w+.034:w-.043;
            return [pt(0,h,z),pt(.35,h-.007,z),pt(w*.62,h-.032,z),pt(w*.8,shoulder+.083,z),
                pt(w*.945,shoulder+.049,z),pt(w,shoulder,z),pt(rim,arch,z),pt(.76,arch,z)];
        };
        const palette=[[light,light],[light,paint],[paint,dark],[bright,light],[light,paint],[paint,low],[black,carbon]];
        for(let j=1;j<zs.length;j++){
            const l=zs[j-1],r=zs[j],a=section(l),b=section(r);
            for(let k=0;k<7;k++)g.quad(a[k],b[k],b[k+1],a[k+1],palette[k][0],palette[k][1]);
            const stripe=(x:number,z:number)=>pt(x,profile(stations,z)[3]-.02*x+.005,z);
            if(open&&l>-.89&&r<.89){
                g.quad(pt(0,.922,l),pt(.764,.922,l),pt(.764,.922,r),pt(0,.922,r),black);
            }
            if(!open){
                const x=proto?0:.064,y=proto?.084:muscle?.312:.224;
                g.quad(stripe(x,l),stripe(x,r),stripe(y,r),stripe(y,l),trim);
                g.quad(stripe(y+.026,l),stripe(y+.026,r),stripe(y+.048,r),stripe(y+.048,l),trim);
            }
        }
        for(const z of arcs){
            for(let j=0;j<16;j++){
                const arch=(i:number,r:number,offset=0):P=>{
                    const a=-.49+i*(pi+.98)/16,Z=z+r*cos(a);
                    return pt(profile(stations,Z)[1]+offset,.394+r*sin(a),Z);
                };
                g.quad(arch(j,.406,.049),arch(j+1,.406,.049),arch(j+1,.439,.055),arch(j,.439,.055),black,carbon);
                g.quad(arch(j,.439,.055),arch(j+1,.439,.055),arch(j+1,.474,.004),arch(j,.474,.004),proto?black:dark,proto?edge:light);
                g.quad(arch(j,.406,.049),arch(j+1,.406,.049),arch(j+1,.406,-.35),arch(j,.406,-.35),black);
            }
        }
        // Side sill, recessed duct and reverse-swept graphic.
        const flank=(y:number,z:number,dx=0)=>pt(profile(stations,z)[1]-.045+(.072*y)+dx,y,z);
        const panel=(points:number[][],c:number,C=c,dx=.012)=>{
            const [a,b,d,e]=points.map(([y,z])=>flank(y,z,dx));
            g.quad(a,b,d,e,c,C);
        };
        panel([[.22,.21],[.285,.848],[.72,.991],[.612,.583]],low,bright);
        panel([[.258,.296],[.3,.821],[.678,.935],[.58,.61]],carbon,black,.027);
        for(let i=0;i<3;i++){
            const y=.336+i*.079;
            panel([[y,.47+i*.048],[y,.804+i*.022],[y+.021,.814+i*.022],[y+.014,.47+i*.048]],edge,black,.041);
        }
        panel([[.228,-1.04],[.228,.183],[.318,.29],[.254,-1.04]],trim,trim,.023);
        if(proto){
            for(let i=0;i<3;i++){
                const z=-.94+.147*i;
                panel([[.359,z],[.411,z+.062],[.712,z+.146],[.704,z+.058]],black,edge,.026);
            }
        }
        for(let i=0;i<3;i++){
            const z=.064-i*.129;
            panel([[.344,z],[.344,z+.087],[.526-i*.043,z+.246-i*.03],[.526-i*.043,z+.16-i*.03]],trim,trim,.019);
        }
        panel([[.61,.254],[.61,.449],[.64,.463],[.64,.274]],black,edge,.029);
        g.box(s*(1.062+wide),.169,-.03,.167,.098,2.087,carbon);
        g.box(s*(1.144+wide),.174,-.03,.012,.023,2.093,proto?aqua:light);
        for(const [z,len] of [[-2.203,.526],[2.146,.536]]){
            g.box(s*(1.013+wide),.177,z,.236,.096,len,carbon);
        }
        // Door mirror on a tapered stalk.
        g.quad(pt(.94,.827+lift,-.797),pt(.978,.894+lift,-.66),pt(1.26,.989+lift,-.707),pt(1.205,.926+lift,-.81),carbon,edge);
        g.box(s*1.096,.921+lift,-.768,.258,.059,.074,carbon);
        g.box(s*1.215,.981+lift,-.768,.274,.106,.167,paint);
        g.box(s*1.222,.975+lift,-.677,.227,.073,.02,black);
        g.box(s*1.223,.98+lift,-.665,.189,.049,.008,metal);
    }
    g.box(0,.229,0,1.63,.239,4.608,black);
    // Faceted glass with bands of reflected sky and body-coloured window frames.
    const roof=muscle?1.514:proto?1.244:open?1.219:1.372;
    const front=muscle?-.399:proto?-.563:-.307, back=muscle?.708:proto?.27:.502;
    const narrow=proto?.578:muscle?.822:.738;
    const glass:Section[]=[
        [-1.2,.908,.79+lift,.863+lift],[front-.245,narrow+.075,roof-.188,roof-.125],
        [front,narrow,roof-.056,roof],[back,narrow-.023,roof-.066,roof-.012],
        [back+.304,narrow+.036,roof-.169,roof-.102],[1.535,.88,.865+lift,.948+lift]
    ];
    for(const s of [-1,1]){
        const p=(x:number,y:number,z:number):P=>[s*x,y,z];
        const canopy=(z:number,x:number,dy=0):P=>{
            const [,w,b,h]=profile(glass,z);
            return p(x*w,h+(b-h)*x+dy,z);
        };
        const pane=(a:number,b:number,c:number,C:number)=>{
            g.quad(canopy(a,0),canopy(a,1),canopy(b,1),canopy(b,0),c,C);
            g.quad(canopy(a,.93,.007),canopy(a,1.028,.003),canopy(b,1.028,.003),canopy(b,.93,.007),light,paint);
        };
        pane(-1.2,front-.245,black,0x24507c);
        pane(front-.245,front-.182,0x377ca5,0x59b4ce);
        pane(front-.182,front,0x337ca6,0x80d2e0);
        pane(front-.035,front+.022,light,paint);
        if(!open){
            pane(front+.022,back,bright,light);
            pane(back,back+.304,0x73bbd3,0x2e6794);
            pane(back+.304,1.535,0x235279,black);
            const x=proto?0:.064,y=proto?.084:muscle?.312:.224;
            g.quad(canopy(front+.022,x/narrow,.005),canopy(front+.022,y/narrow,.005),
                canopy(back,y/narrow,.005),canopy(back,x/narrow,.005),trim);
            const sides=[-1.2,front-.245,front,back-.15,back-.086,back,back+.304,1.535];
            const windowEdge=(z:number,t:number):P=>{
                const [,w,b]=profile(glass,z),base=.772+lift+(z+1.2)*.043;
                return p(1-t*(1-w),base+(b-base)*t,z);
            };
            for(let i=1;i<sides.length;i++){
                const a=sides[i-1],b=sides[i],pillar=i===4||i===7;
                const band=(v:number,V:number,c:number,C:number)=>
                    g.quad(windowEdge(a,v),windowEdge(b,v),windowEdge(b,V),windowEdge(a,V),c,C);
                band(0,.084,black,edge);
                band(.084,.828,pillar?dark:black,pillar?paint:0x1a416b);
                band(.828,.929,pillar?paint:0x30688d,pillar?light:0x5095b6);
                band(.929,1,paint,bright);
            }
            if(!proto)for(let i=0;i<5;i++){
                const z=back+.185+i*(1.45-back)/5;
                g.quad(canopy(z,0,.031),canopy(z,.93,.031),canopy(z+.089,.93,.039),canopy(z+.089,0,.039),edge,black);
                g.quad(canopy(z+.089,0,.039),canopy(z+.089,.93,.039),canopy(z+.089,.93),canopy(z+.089,0),carbon);
            }
        }else{
            // Shell seats with shoulder bolsters, harnesses and arched roll hoops.
            g.box(s*.411,.91,.059,.814,.038,1.34,black);
            g.box(s*.411,.962,.12,.458,.067,.511,carbon);
            g.quad(p(.166,.931,.312),p(.656,.931,.312),p(.587,1.275,.54),p(.235,1.275,.54),black,edge);
            for(const x of [.201,.621]){
                g.quad(p(x,.94,.082),p(x,.94,.492),p(x,1.227,.503),p(x,1.109,.194),carbon,edge);
            }
            for(const x of [.293,.478]){
                g.quad(p(x,.951,.311),p(x+.056,.951,.311),p(x+.056,1.242,.507),p(x,1.242,.507),dark,light);
            }
            g.box(s*.412,1.262,.532,.298,.163,.111,black);
            g.box(s*.412,1.267,.471,.246,.038,.019,trim);
            for(const x of [.177,.647])g.box(s*x,1.074,.669,.064,.304,.068,metal);
            for(let i=0;i<12;i++){
                const hoop=(k:number,r:number,z:number)=>p(.412+r*cos(k*pi/12),1.217+r*.736*sin(k*pi/12),z);
                g.quad(hoop(i,.268,.635),hoop(i+1,.268,.635),hoop(i+1,.204,.635),hoop(i,.204,.635),ice,metal);
                g.quad(hoop(i,.268,.703),hoop(i+1,.268,.703),hoop(i+1,.204,.703),hoop(i,.204,.703),ice,edge);
                g.quad(hoop(i,.268,.635),hoop(i+1,.268,.635),hoop(i+1,.268,.703),hoop(i,.268,.703),metal,ice);
            }
            if(s===1){
                g.move(.411,1.012,-.244);
                ring(g,.132,.16,0,.023,edge,black);
                g.disc(0,0,.029,.053,metal);
                g.move();
            }
            g.quad(p(.16,1.174,.76),p(.682,1.174,.76),p(.663,.931,1.85),p(.168,.931,1.85),bright,paint);
            for(const x of [.16,.682])g.tri(p(x,1.174,.76),p(x,.886,.76),p(x,.91,1.94),dark);
            g.box(s*.414,1.023,.77,.523,.303,.065,paint);
        }
        if(muscle){
            g.quad(p(0,1.033,-1.992),p(.398,1.033,-1.992),p(.453,.94,-1.052),p(0,.94,-1.052),edge,carbon);
            g.tri(p(.398,1.033,-1.992),p(.398,.85,-1.992),p(.453,.94,-1.052),black);
            g.box(s*.199,.947,-1.99,.398,.162,.046,black);
            g.box(s*.193,.975,-2.015,.36,.026,.013,edge);
        }else{
            for(let i=0;i<4;i++){
                const z=-1.784+i*.094,h=profile(stations,z)[3];
                g.quad(p(.427,h-.006,z),p(.649,h-.022,z),p(.669,h+.002,z+.056),p(.449,h+.016,z+.056),black,carbon);
            }
        }
        if(proto){
            g.tri(p(.029,1.428,1.616),p(.029,.941,1.827),p(.029,1.076,.41),dark);
            g.tri(p(.03,1.428,1.616),p(.03,1.343,1.613),p(.03,1.076,.41),aqua);
        }
    }
    // Nose and rear bumper close the longitudinal shell.
    for(const z of [-2.42,2.38]){
        const [,w,b,h]=profile(stations,z);
        for(const s of [-1,1]){
            const a:P=[0,h,z],d:P=[w*s,b,z],e:P=[.8*w*s,b+.083,z];
            g.quad([0,.18,z],[w*s,.18,z],d,a,low,paint);
            g.tri(a,d,e,paint);
            g.tri(d,e,[.945*w*s,b+.049,z],light);
        }
    }
    g.box(0,.153,-2.361,2.242+wide,.082,.313,carbon);
    g.box(0,.137,-2.524,2.185+wide,.023,.014,trim);
    g.box(0,.368,-2.425,1.844+wide,.3,.039,black);
    for(let j=-7;j<=7;j++)g.box(j*.119,.361,-2.449,.018,.236,.01,carbon);
    const tail=.697+lift;
    g.box(0,tail,2.39,2.01+wide,.297,.088,black);
    g.box(0,tail+.155,2.397,2.019+wide,.035,.103,light);
    g.box(0,.327,2.364,2.1+wide,.263,.115,carbon);
    g.box(0,.152,2.335,2.202+wide,.076,.287,black);
    g.box(0,.166,2.482,2.16+wide,.018,.012,proto?aqua:light);
    for(let j=-3;j<=3;j++){
        const x=j*.154;
        g.quad([x,.109,2.123],[x,.421,2.419],[x,.25,2.566],[x,.109,2.536],edge,black);
        g.box(x,.212,2.542,.025,.215,.034,carbon);
    }
    for(const s of [-1,1]){
        const p=(x:number,y:number,z:number):P=>[s*x,y,z];
        g.quad(p(.398,.212,-2.462),p(.548,.212,-2.462),p(.728,.52,-2.459),p(.644,.517,-2.459),dark,light);
        // Projector lamps sit proud of the bumper, clear of the hood in every variant.
        const lamp=(x:number,y:number,z=-2.46)=>p(x,y+(muscle?.119:0),z);
        g.quad(lamp(.494,.466),lamp(1.003,.404),lamp(.989,.588),lamp(.37,.626),black,edge);
        g.quad(lamp(.494,.466),lamp(1.003,.404),p(1.066,.435,-2.32),p(.498,.469,-2.397),dark);
        g.quad(lamp(1.003,.404),lamp(.989,.588),p(1.066,.639+lift,-2.32),p(1.066,.435,-2.32),carbon);
        g.quad(lamp(.37,.626),lamp(.989,.588),p(1.085,.718+lift,-2.223),p(.488,.724+lift,-2.223),light,paint);
        for(let i=0;i<3;i++){
            const x=.52+i*.133,Y=.494-i*.014;
            g.quad(lamp(x,Y,-2.468),lamp(x+.074,Y,-2.468),lamp(x+.128,Y+.068,-2.468),lamp(x+.043,Y+.073,-2.468),0x3793ff,ice);
        }
        g.quad(lamp(.47,.569,-2.474),lamp(.961,.522,-2.474),lamp(.961,.568,-2.474),lamp(.415,.604,-2.474),aqua,ice);
        g.tri(lamp(.91,.536,-2.475),lamp(.96,.432,-2.475),lamp(.965,.543,-2.475),ice);
        g.quad(lamp(.991,.522,-2.46),lamp(.989,.568,-2.46),p(1.069,.626+lift,-2.32),p(1.071,.593+lift,-2.32),aqua,ice);
        g.move(s*pipeX,pipeY,0);
        g.disc(0,0,2.445,.171,black);
        ring(g,.158,.13,2.449,pipeZ,edge,ice);
        ring(g,.13,.108,pipeZ,pipeZ+.001,metal,edge);
        ring(g,.108,.086,pipeZ+.001,2.45,carbon,black);
        g.move();
        const lens=(x:number,y:number,z=2.447):P=>p(x,y+tail,z);
        if(open){
            for(const x of [.56,.838]){
                g.move(s*x,tail,0);
                ring(g,.128,.068,2.439,2.449,0xc70a45,red);
                ring(g,.101,.082,2.45,2.451,0xff96ab,ice);
                g.disc(0,0,2.446,.045,0x9b1246);
                g.move();
            }
        }else if(muscle){
            for(const x of [.465,.64,.815]){
                g.quad(lens(x,-.119),lens(x+.117,-.119),lens(x+.157,.119),lens(x+.04,.119),0xc51039,red);
                g.quad(lens(x+.033,-.078,2.45),lens(x+.074,-.078,2.45),lens(x+.107,.089,2.45),lens(x+.065,.089,2.45),0xff6174,ice);
            }
        }else{
            const led=proto?aqua:red;
            g.quad(lens(.108,.006),lens(.89,-.013),lens(1.002,.11),lens(.212,.086),led,led);
            g.quad(lens(.256,.038,2.449),lens(.878,.027,2.449),lens(.936,.079,2.449),lens(.283,.064,2.449),0xffeaf2,ice);
            for(let j=0;j<6;j++){
                const x=.359+j*.088;
                g.quad(lens(x,-.084),lens(x+.051,-.084),lens(x+.102,-.026),lens(x+.052,-.026),proto?0x287cff:0xbc1241,led);
            }
        }
        g.tri(lens(0,-.073),lens(.111,.065),lens(.016,.023),trim);
        for(let j=0;j<3;j++)g.box(s*.21,tail-.099+j*.034,2.441,.192,.012,.012,edge);
        if(open||muscle){
            g.box(s*.497,.976+lift,2.276,.994,.066,.197,carbon);
            g.box(s*.497,1.011+lift,2.357,.994,.016,.073,trim);
        }else{
            const y=proto?1.469:1.293,w=proto?1.327:1.184;
            for(const x of [.632,.684])g.quad(p(x,.874,1.755),p(x,.875,1.973),p(x,y,2.221),p(x,y,2.083),black,edge);
            g.quad(p(.632,.875,1.973),p(.684,.875,1.973),p(.684,y,2.221),p(.632,y,2.221),black,edge);
            g.quad(p(.632,.874,1.755),p(.684,.874,1.755),p(.684,y,2.083),p(.632,y,2.083),black);
            g.box(s*.658,y-.059,2.109,.059,.087,.132,carbon);
            const foil=(x:number,t:number,h:number)=>p(x,y+h+.061*t,1.935+t*.34+x*.09);
            g.quad(foil(0,0,0),foil(w,0,0),foil(w,1,0),foil(0,1,0),edge,black);
            g.quad(foil(0,0,-.048),foil(w,0,-.048),foil(w,1,-.052),foil(0,1,-.052),black,carbon);
            g.quad(foil(0,0,0),foil(w,0,0),foil(w,0,-.048),foil(0,0,-.048),edge,carbon);
            g.quad(foil(0,1,0),foil(w,1,0),foil(w,1,-.052),foil(0,1,-.052),carbon,black);
            g.quad(foil(0,.91,.004),foil(w,.91,.004),foil(w,1,.004),foil(0,1,.004),proto?aqua:paint);
            for(const x of [w,w+.026]){
                g.quad(p(x,y-.146,2.09),p(x,y-.064,2.434),p(x,y+.163,2.454),p(x,y+.081,1.956),black,carbon);
                g.tri(p(x+.002,y-.033,2.154),p(x+.002,y+.11,2.428),p(x+.002,y-.022,2.42),proto?aqua:paint);
            }
        }
    }
    return g;
}

// Each nozzle has a white-hot throat and a crown of swept blue tongues.
export function jets(){
    const g=new Geo();
    for(const s of [-1,1]){
        g.move(s*pipeX,pipeY,0);
        ring(g,.089,.135,0,.225,0x009aff,0xbaffff,12);
        ring(g,.135,.089,.225,.617,ice,0x33caff,12);
        ring(g,.089,.074,.617,.712,0x56deff,ice,12);
        ring(g,.074,.054,.712,.96,0x89faff,0x29eeff,12);
        ring(g,.054,.002,.96,1.42,0x22dfff,0x246aff,12);
        for(let j=0;j<8;j++){
            const a=j*pi/4;
            g.tri(polar(.113,a,.014),polar(.142,a+.62,.194),polar(.164,a+.63,.58+.28*cos(j*5)),j%2?0x24beff:0x3086ff);
        }
    }
    return g;
}
