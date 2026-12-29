// No music or samples. The audio graph is only started from a user gesture.
export class Motor {
    ctx:AudioContext;
    gain:GainNode;
    voice:OscillatorNode;
    muted=false;
    unlock(){
        try {
            if(!this.ctx){
                const c=this.ctx=new AudioContext();
                this.gain=c.createGain();this.gain.gain.value=0;
                const filter=c.createBiquadFilter();filter.frequency.value=430;
                this.voice=c.createOscillator();this.voice.type='sawtooth';
                this.voice.connect(filter);filter.connect(this.gain);this.gain.connect(c.destination);this.voice.start();
            }
            if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
        }catch{}
    }
    cue(freq:number,end:number,duration=.12){
        if(!this.ctx||this.muted)return;
        const c=this.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain();
        o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+duration);
        g.gain.value=.12;g.gain.exponentialRampToValueAtTime(.0001,t+duration);
        o.connect(g);g.connect(c.destination);o.start();o.stop(t+duration);
    }
    drive(speed:number,active:boolean){
        if(!this.gain)return;
        const t=this.ctx.currentTime;
        this.gain.gain.setTargetAtTime(active&&!this.muted?.024:0,t,.05);
        this.voice.frequency.setTargetAtTime(41+speed*1.7+speed%18*2,t,.04);
    }
    close(){this.ctx?.close()}
}
