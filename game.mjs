import{W,H,MAPS,fresh,shape,check,place,tick,soak}from './engine.mjs';
const $=id=>document.getElementById(id),board=$('board'),cells=[];
let s=fresh(),type='timber',rot=false,selected=null,attempt=false,last=0,seen='',playMusic=true;
const sound=document.createElement('audio');sound.hidden=true;document.body.append(sound);sound.loop=true;sound.preload='none';sound.volume=.47;
const audioSource=document.querySelector('meta[name="theme-audio"]')?.content;
if(audioSource)sound.src=audioSource;
function audio(){if(!audioSource){$('music').textContent='Music unavailable';$('music').disabled=true;return}if(playMusic&&attempt&&s.status==='play'&&!document.hidden){sound.play().catch(()=>{$('music').textContent='Tap for music'})}else sound.pause()}
$('music').onclick=()=>{if(sound.paused&&attempt&&playMusic){audio();return}playMusic=!playMusic;syncMusic();audio()};
function syncMusic(){$('music').setAttribute('aria-pressed',String(playMusic));$('music').textContent=playMusic?'Music on':'Music off';if(!audioSource){$('music').textContent='Music unavailable';$('music').disabled=true}}
sound.addEventListener('playing',syncMusic);
document.addEventListener('visibilitychange',()=>{last=0;audio()});
for(let y=H-1;y>=0;y--)for(let x=0;x<W;x++){
 const b=document.createElement('button');b.type='button';b.addEventListener('click',()=>{if(!attempt||s.status!=='play')return;selected=[x,y];paint()});board.append(b);cells[y*W+x]=b;
}
function coord(x,y){return String.fromCharCode(65+x)+(y+1)}
function paint(){
 $('chapter').textContent='FOUNDRY '+(s.i+1)+' / '+MAPS.length;$('name').textContent=s.m.name;
 const p=selected?check(s,...selected,type,rot):null;
 const keys=new Set(p?.cells.map(([x,y])=>y*W+x).filter((_,i)=>p.cells[i][0]>=0&&p.cells[i][0]<W)??[]);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const k=y*W+x,b=cells[k],has=l=>l.some(([a,c])=>a===x&&c===y);
  const base=has(s.m.anchors)?(has(s.m.anchors.slice(0,s.unlocked+1))?'anchor':'ledge'):has(s.m.rocks)?'rock':s.board[k]??'';
  const goal=has([s.m.goal]);b.className=[base,goal?'goal':'',y<=s.heat?'burn':'',keys.has(k)?(p.why?'invalid':'valid'):''].filter(Boolean).join(' ');
  b.textContent=goal?'♜':base==='anchor'?'◆':base==='ledge'?'◇':'';
  b.setAttribute('aria-label',coord(x,y)+(goal?', bell':'')+(base?', '+base:'')+(y<=s.heat?', burned':''));
 }
 if(s.heat>=0)$('heat').style.height=Math.min(H,s.heat+1)*100/H+'%';else $('heat').removeAttribute('style');
 $('length').textContent=shape(s,'timber',rot).length===2?(rot?'2 tall':'2 wide'):'1 square';
 $('timber').setAttribute('aria-pressed',String(type==='timber'));$('stone').setAttribute('aria-pressed',String(type==='stone'));
 $('iron').textContent=s.stone+' left';$('waterCount').textContent='· '+s.water;
 $('rotate').disabled=!attempt||type!=='timber'||shape(s,'timber',rot).length===1||s.status!=='play';
 $('stone').disabled=!attempt||!s.stone||s.status!=='play';$('timber').disabled=!attempt||s.status!=='play';$('restart').disabled=!attempt;$('water').disabled=!attempt||!s.water||s.status!=='play';
 $('build').disabled=!attempt||!p||!!p.why||s.status!=='play';
 const msg=p?(p.why||coord(...selected)+' · Ready to build') : s.note;
 if(msg!==seen){$('note').textContent=msg;seen=msg}
 updateClock();
 if(s.status!=='play'&&attempt){audio();$('veil').hidden=false;let final=s.i===MAPS.length-1;
  $('endTitle').textContent=s.status==='lost'?'The bell went quiet.':final?'King of the Ashes':'Bell reached.';
  $('endText').textContent=s.status==='lost'?'Try a shorter route or use water to hold the fire back.':final?'All three bells are lit. You made it out.':'The next foundry gives you less time between burns.';
  $('start').textContent=s.status==='won'&&!final?'Next foundry':s.status==='won'?'Play again':'Retry foundry';
 }
}
function updateClock(){const n=s.m.wind-s.turn;$('moves').textContent=n+' build'+(n===1?'':'s');$('clock').textContent='or '+Math.max(0,Math.ceil(50-s.clock))+' sec'}
function init(i,reset=false){s=fresh(i);type='timber';rot=false;selected=null;attempt=true;last=0;$('veil').hidden=true;if(reset&&audioSource)sound.currentTime=0;audio();paint()}
function build(){if(!selected||!attempt||s.status!=='play')return;if(place(s,...selected,type,rot)){selected=null;if(type==='stone'&&!s.stone)type='timber'}paint()}
function rotate(){if(!$('rotate').disabled){rot=!rot;paint()}}
$('start').onclick=()=>init(s.status==='won'?(s.i+1)%MAPS.length:s.i,!attempt||s.status==='lost'||s.i===MAPS.length-1);
$('restart').onclick=()=>{if(attempt)init(s.i,true)};
$('timber').onclick=()=>{type='timber';paint()};$('stone').onclick=()=>{type='stone';paint()};
$('water').onclick=()=>{if(soak(s)){selected=null;paint()}};
$('rotate').onclick=rotate;$('build').onclick=build;
window.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||!attempt)return;if(e.key.toLowerCase()==='r')rotate();
 if(e.key==='Enter'&&selected&&(e.target===document.body||board.contains(e.target))){e.preventDefault();build()}
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
 if(d&&board.contains(e.target)){e.preventDefault();const [x,y]=selected??[...s.m.anchors[0]];selected=[Math.min(W-1,Math.max(0,x+d[0])),Math.min(H-1,Math.max(0,y+d[1]))];cells[selected[1]*W+selected[0]].focus();paint()}
});
function frame(ms){if(last&&attempt&&!document.hidden&&s.status==='play'){const old=s.heat;tick(s,Math.min(.25,(ms-last)/1000));if(old!==s.heat){selected=null;paint()}else if(Math.ceil(50-s.clock)!==Math.ceil(50-s.clock+.25))updateClock()}last=ms;requestAnimationFrame(frame)}
paint();syncMusic();requestAnimationFrame(frame);
