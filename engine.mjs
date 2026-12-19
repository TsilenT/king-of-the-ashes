export const W=7,H=10;
export const MAPS=[
 {name:'The Bell Foundry', intro:'Climb the center, cross to the masonry ledges, then reach the bell.', anchors:[[3,0],[1,2],[5,5],[2,7]], goal:[3,9], rocks:[[3,3],[3,4],[2,6],[3,6],[4,6]], stone:3, water:2, wind:6},
 {name:'The Split Chimney', intro:'The center shaft is blocked. Work around it before crossing to the far wall.', anchors:[[1,0],[1,3],[4,5],[6,7]],goal:[5,9],rocks:[[2,1],[2,2],[3,2],[2,4],[3,4],[3,5],[5,6],[5,7],[5,8]],stone:3,water:2,wind:5},
 {name:'The Crownworks',intro:'The upper ledges alternate sides. A short bridge saves wood but costs a brace.',anchors:[[5,0],[5,2],[2,4],[4,7]],goal:[1,9],rocks:[[4,1],[4,2],[4,3],[3,5],[3,6],[3,7],[3,8],[1,7]],stone:3,water:2,wind:4},
];
const key=(x,y)=>y*W+x;
const near=(x,y)=>[[x,y-1],[x-1,y],[x+1,y],[x,y+1]].filter(([a,b])=>a>=0&&a<W&&b>=0&&b<H);
export const HAND=[['timber',1],['timber',2],['timber',1],['timber',1],['timber',2],['timber',1],['timber',1]];
export function fresh(i=0){const m=MAPS[i];return {i,m,board:Array(W*H).fill(null),turn:0,heat:-2,clock:0,stone:m.stone,water:m.water,hand:0,unlocked:0,status:'play',lost:0,note:m.intro}}
export const shape=(s,type,rot)=>type==='stone'?[[0,0]]:HAND[s.hand%HAND.length][1]===1?[[0,0]]:rot?[[0,0],[0,1]]:[[0,0],[1,0]];
const staticAt=(list,x,y)=>list.some(([a,b])=>a===x&&b===y);
function support(s){
 const q=s.m.anchors.slice(0,s.unlocked+1),seen=new Set(q.map(([x,y])=>key(x,y)));
 for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [a,b] of near(x,y)){const k=key(a,b);if(s.board[k]&&!seen.has(k)){seen.add(k);q.push([a,b])}}}
 for(let k=0;k<s.board.length;k++)if(s.board[k]&&!seen.has(k)){s.lost++;s.board[k]=null;}
}
function advance(s){
 s.clock=0;s.heat++;
 for(let i=0;i<s.board.length;i++){if(Math.floor(i/W)<=s.heat&&s.board[i]==='timber'){s.board[i]=null;s.lost++}}
 support(s);
 if(s.heat>=s.m.goal[1]){s.status='lost';s.note='The fire reached the bell.'}
 else s.note='Fire reached row '+(s.heat+1)+'. Unsupported timber falls.';
}
export function tick(s,dt){if(s.status!=='play')return;s.clock+=dt;if(s.clock>=50)advance(s)}
export function soak(s){if(s.status!=='play'||!s.water)return false;s.water--;s.clock=0;s.turn-=2;s.note='Water bought two extra placements and reset the burn timer.';return true;}
export function check(s,x,y,type='timber',rot=false){
 const cells=shape(s,type,rot).map(([a,b])=>[a+x,b+y]);
 if(s.status!=='play')return {cells,why:'This climb is finished.'};
 if(type==='stone'&&!s.stone)return {cells,why:'No iron braces remain.'};
 if(cells.some(([a,b])=>a<0||a>=W||b<0||b>=H||staticAt(s.m.anchors,a,b)||staticAt(s.m.rocks,a,b)||s.board[key(a,b)]))return {cells,why:'Needs clear space.'};
 const top=Math.max(s.m.anchors[s.unlocked][1],s.board.reduce((n,v,k)=>v?Math.max(n,Math.floor(k/W)):n,0));
 if(y>top+1)return {cells,why:'Climb toward that row first.'};
 if(type==='timber'&&cells.some(([,b])=>b<=s.heat))return {cells,why:'That row is already burning. An iron brace can go there.'};
 if(!cells.some(([a,b])=>near(a,b).some(([c,d])=>staticAt(s.m.anchors.slice(0,s.unlocked+1),c,d)||s.board[key(c,d)])))return {cells,why:'Connect to the tower or a stone ledge.'};
 return {cells,why:''};
}
export function place(s,x,y,type='timber',rot=false){
 const {cells,why}=check(s,x,y,type,rot);if(why){s.note=why;return false}
 for(const [a,b] of cells)s.board[key(a,b)]=type;
 if(type==='stone')s.stone--;else s.hand++;
 const next=s.m.anchors[s.unlocked+1];
 const lockedGoal=cells.some(([a,b])=>a===s.m.goal[0]&&b===s.m.goal[1]);
 if(lockedGoal&&s.unlocked<s.m.anchors.length-1){for(const [a,b] of cells)s.board[key(a,b)]=null;if(type==='stone')s.stone++;else s.hand--;s.note='Connect every ledge before placing the bell block.';return false}
 if(next&&cells.some(([a,b])=>Math.abs(a-next[0])+Math.abs(b-next[1])===1))s.unlocked++;
 s.note=type==='stone'?'Iron holds even below the fire line.':'Timber locked into place.';
 if(s.board[key(...s.m.goal)]){s.status='won';s.note='The bell is yours.';return true}
 s.turn++;if(s.turn>=s.m.wind){s.turn=0;advance(s)}return true;
}
