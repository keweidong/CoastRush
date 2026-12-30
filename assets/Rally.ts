import { _decorator, Component, Camera, Color, Node, view, ResolutionPolicy } from 'cc';
import { Race } from './Race';
import { Coast } from './Coast';
import { Hud } from './Hud';

@_decorator.ccclass('Rally')
export class Rally extends Component {
    private race=new Race();
    private world:Coast;
    private hud:Hud;
    start(){
        view.setDesignResolutionSize(1280,720,ResolutionPolicy.FIXED_HEIGHT);
        const n=new Node('Chase camera');this.node.addChild(n);
        const cam=n.addComponent(Camera);
        cam.near=.09;cam.far=700;cam.clearColor=new Color(108,203,240,255);
        const rebuild=()=>{
            this.race.reset();
            this.world?.dispose();
            this.world=new Coast(this.node,this.race,cam);
        };
        this.hud=new Hud(this.race,rebuild);
        rebuild();this.hud.draw(0);
    }
    update(dt:number){
        if(!this.world)return;
        dt=Math.min(dt,.1);
        const r=this.race,h=this.hud,prev=r.phase,hit=r.hit,bonus=r.bonus;
        const controls=h.controls();r.update(dt,controls);
        if(prev!==r.phase&&r.phase==='finish'){h.save();h.motor.cue(230,1040,.5)}
        if(r.bonus>bonus)h.motor.cue(780,1620);
        if(r.hit>hit)h.motor.cue(104,26,.22);
        h.motor.drive(r.speed,r.phase==='go');
        this.world.draw(dt,h.preview,h.orbit);h.draw(dt,this.world,controls.brake);
    }
    onDestroy(){this.hud?.destroy();this.world?.dispose()}
}
