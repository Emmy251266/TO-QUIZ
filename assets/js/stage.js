/* Lobby stage. The drawing, music and start timing are copied from the approved preview. */
window.TOQUIZ_STAGE = function (lobby) {
const $=id=>document.getElementById(id), g=$('stage-canvas').getContext('2d');
let W=1180,H=600;
const fit=()=>{const k=Math.min(innerWidth/1180,innerHeight/600)||1;W=innerWidth/k;H=innerHeight/k;
 for(const e of [$('s'),$('f')])if(e)Object.assign(e.style,{left:0,top:0,margin:0,width:W+'px',height:H+'px',transformOrigin:'0 0',transform:'scale('+k+')'});
 const c=$('stage-canvas');c.width=Math.ceil(W);c.height=Math.ceil(H)};addEventListener('resize',fit);fit();
const C=['#f2c12e','#f2c12e','#f2c12e','#ffe08a','#b8860b','#fff8e7','#e53935','#1e88e5','#16a34a'];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mk=r=>({a:Math.random()*6.283,r:r??Math.random()*40+10,z:.4+Math.random(),c:C[Math.random()*C.length|0],s:Math.random()*6});
const P=Array.from({length:260},()=>mk(Math.random()*850+10));
let last=0;
function draw(t){requestAnimationFrame(draw);if(lobby.hidden)return;const dt=Math.min(50,t-last)/16;last=t;const cx=W/2,cy=H*.46;
 const bg=g.createRadialGradient(cx,cy,20,cx,cy,760);
 bg.addColorStop(0,'#4a3708');bg.addColorStop(.45,'#17120a');bg.addColorStop(1,'#07070a');
 g.globalAlpha=1;g.fillStyle=bg;g.fillRect(0,0,W,H);
 g.save();g.translate(cx,cy);g.rotate(t/9000);g.fillStyle='#f2c12e';g.globalAlpha=.05;
 for(let i=0;i<14;i++){g.rotate(6.283/14);g.beginPath();g.moveTo(0,0);g.lineTo(900,-70);g.lineTo(900,70);g.fill()}g.restore();
 for(const p of P){if(!still){p.r+=(.5+p.r/170)*p.z*dt;p.s+=.02*dt}if(p.r>860)Object.assign(p,mk());
  const x=cx+Math.cos(p.a)*p.r,y=cy+Math.sin(p.a)*p.r*.75,w=2+p.r/48*p.z;
  g.save();g.translate(x,y);g.rotate(.785+Math.sin(p.s)*.5);g.globalAlpha=Math.min(.85,p.r/260);g.fillStyle=p.c;g.fillRect(-w,-w,w*2,w*2);g.restore()}
}
requestAnimationFrame(draw);

/* sound */
let ac=null, muted=false, horns=null, hornData=null;
const load=()=>fetch('assets/audio/start-fanfare.mp3').then(r=>r.arrayBuffer()).catch(()=>null);
hornData=load();
const OFF='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4z" fill="currentColor"/><path d="M22 9l-6 6M16 9l6 6"/></svg>', ON='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.500 8.500a5 5 0 010 7M19 5a10 10 0 010 14"/></svg>';
const snd=v=>{const b=$('lobby-sound-btn');b.innerHTML=v?ON:OFF;b.setAttribute('aria-label',v?'Turn sound off':'Turn sound on')};
function startMusic(){ac=new AudioContext();snd(true);
 let step=0,next=ac.currentTime+.05;const me=ac,bass=[110,110,131,98],mel=[440,523,659,523,587,659,784,659];
 const n=(f,t,l,ty,v)=>{const o=me.createOscillator(),a=me.createGain();o.type=ty;o.frequency.value=f;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(a).connect(me.destination);o.start(t);o.stop(t+l)};
 (function loop(){if(ac!==me)return;while(next<me.currentTime+.2){const b=bass[(step>>3)%4];
  if(step%2==0)n(b,next,.22,'triangle',.22);if(step%4==0)n(60,next,.12,'sine',.35);if(step%8!=7)n(mel[(step*3)%8]*(b/110),next,.12,'square',.035);
  step++;next+=.214}setTimeout(loop,60)})()}
$('lobby-sound-btn').onclick=()=>{if(ac){ac.close();ac=null;muted=true;snd(false);return}muted=false;startMusic()};
// call from the Start tap, so the browser allows the trumpets
function unlock(){if(muted)return;if(!horns){horns=new AudioContext()}horns.resume()}

/* intro: Loading PIN, then the card slides up, then the logo */
let pinValue='', waited=false, shownIntro=false, dots=0;
const loading=setInterval(()=>{if(!shownIntro)$('pin-text').textContent='Loading PIN'+'.'.repeat(++dots%4)},300);
$('pin-text').style.fontSize='34px';
function reveal(){if(shownIntro||!waited||!pinValue)return;shownIntro=true;clearInterval(loading);
 $('pin-text').style.fontSize='';$('pin-text').textContent=pinValue;
 setTimeout(()=>{$('ready').style.display='none';$('join').style.top='70px';$('qr-container').classList.add('ready')},1000);
 setTimeout(()=>{$('logo').style.transform='scale(1)';$('waitw').style.opacity=1;$('start-game-btn').style.opacity=1},1500)}
setTimeout(()=>{waited=true;reveal()},3000);
function pin(v){pinValue=v;if(shownIntro)$('pin-text').textContent=v;else reveal()}

/* Start: stop the music, trumpets, logo fades in and out */
function battle(){
 if(ac){ac.close();ac=null}
 if(!muted&&horns){snd(true);hornData.then(d=>d&&horns.decodeAudioData(d.slice(0),buf=>{const s=horns.createBufferSource();s.buffer=buf;s.connect(horns.destination);s.onended=()=>snd(false);s.start()}))}
 const f=document.createElement('div');f.id='f';
 f.innerHTML='<div class="a go" id="battle" style="position:absolute"><img alt="TO-Quiz" src="assets/logos/to-badge-gold.png"><span>Let the battle begin!</span></div>';
 $('fx').replaceChildren(f);fit();setTimeout(()=>f.remove(),3500)}

/* full screen */
function fullscreen(){if(!document.fullscreenElement){const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();if(p)p.catch(()=>{})}}
$('full-btn').onclick=()=>{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();if(p)p.catch(()=>{})};
document.addEventListener('fullscreenchange',()=>{const t=document.fullscreenElement?'Exit full screen':'Full screen';$('full-btn').title=t;$('full-btn').setAttribute('aria-label',t);fit()});

/* a reaction floats up the screen */
const FACES=['👏','❤️','😂','😮','🔥'];
function float(emoji){const box=$('s');if(lobby.hidden||box.querySelectorAll('.float').length>30)return;
 const e=document.createElement('i');e.className='float';e.textContent=FACES.includes(emoji)?emoji:FACES[0];e.style.left=(40+Math.random()*(W-100))+'px';e.onanimationend=()=>e.remove();box.append(e);setTimeout(()=>e.remove(),3000)}

return {pin,unlock,battle,float,fullscreen};
};
