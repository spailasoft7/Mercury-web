(()=>{
'use strict';

/* =====================================================================
   1. SETTINGS + DATA
   cards = the boxes, edges = the arrows between them.
   Everything on screen is drawn FROM these two lists.
   ===================================================================== */
// $('x') is a shortcut for document.getElementById('x'). It is used everywhere below.
const $=id=>document.getElementById(id);
// root = the <html> element. We use it to set CSS variables like --sheet.
const root=document.documentElement;
// Grab the main HTML elements once, so we don't search for them again and again.
const viewport=$('viewport'),world=$('world'),edgeLayer=$('edgeLayer'),tempLine=$('tempLine'),sheet=$('sheet');
const SVGNS='http://www.w3.org/2000/svg';
// Colors you can pick for cards and arrows (the round swatches in the edit panel).
const COLORS=['#0a1f4c','#1f51ff','#12b76a','#f79009','#ee46bc','#7a5af8','#f04438','#475467'];
// Default color for each card kind (used when an older card has no color saved).
const KINDS={Idea:'#1f51ff',Task:'#12b76a',Milestone:'#f79009',Goal:'#7a5af8',Research:'#ee46bc',Note:'#475467',Link:'#0891b2'};
// The 6 card types: label shown on the card, icon name (from ICONS below) and default color.
const TYPES={idea:{label:'Idea',icon:'bulb',color:'#1f51ff'},task:{label:'Task',icon:'check',color:'#12b76a'},goal:{label:'Goal',icon:'target',color:'#7a5af8'},
  milestone:{label:'Milestone',icon:'flag',color:'#f79009'},note:{label:'Note',icon:'note',color:'#475467'},link:{label:'Link',icon:'link',color:'#0891b2'}};
// The 3 task states. Tapping the status pill on a Task card cycles through them.
const STATUS={todo:{label:'Not started',icon:'circle'},doing:{label:'In progress',icon:'clock'},done:{label:'Completed',icon:'circleCheck'}};
/* Lucide-style icons, drawn inline so they work offline */
const ICONS={
 home:'<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 menu:'<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
 redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13"/>',
 fit:'<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
 x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',down:'<path d="m6 9 6 6 6-6"/>',
 bulb:'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
 check:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/>',
 target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
 flag:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
 note:'<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v5a1 1 0 0 0 1 1h5"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
 play:'<polygon points="6 3 20 12 6 21 6 3"/>',ext:'<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
 globe:'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
 image:'<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
 video:'<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
 circle:'<circle cx="12" cy="12" r="10"/>',clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',circleCheck:'<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'};
const ico=(n,sz=18)=>`<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]||''}</svg>`;
const hydrate=()=>document.querySelectorAll('[data-i]').forEach(e=>{e.innerHTML=ico(e.dataset.i,+e.dataset.s||20)});
// Pastel background for cards that came from the notes app, by note category.
const NOTE_BG={personal:'#FFE0E6',goal:'#D9FBE4',idea:'#E5DEFF',thought:'#FFF0A8',lesson:'#D9F0FF',work:'#FFE4C7',study:'#DDE5FF'};
// MIN_S / MAX_S = zoom limits. GRID = snap grid size in px. STORE = localStorage key we save to.
// OLD_STORE = key used by the older version (so old saves still load).
const MIN_S=.15,MAX_S=3,GRID=20,STORE='spaila-canvas-v2',OLD_STORE='spaila-canvas';

// The two lists that hold ALL the data: cards (boxes) and edges (arrows).
let cards=[],edges=[];
let view={x:0,y:0,s:.8};                 // x,y = pan offset, s = zoom
let settings={snap:false,grid:true,previews:true,title:'Spailã Canvas'};
let sel=null;                            // {type:'card'|'edge', id}
let sheetOpen=false;
const els={};                            // card id -> DOM element
const gEls={};                           // edge id -> its SVG pieces

// Starter data. Only shown the very first time, when nothing is saved yet.
const SEED={cards:[
 {id:'a',x:420,y:260,w:218,kind:'Main goal',title:'Build my app',body:'Turn the idea into a real product people can use.',color:'#1f51ff'},
 {id:'b',x:120,y:500,w:218,kind:'Research',title:'Study competitors',body:'Find what works, what feels confusing, and what is missing.',color:'#ee46bc'},
 {id:'c',x:780,y:510,w:218,kind:'Milestone',title:'Design the first version',body:'Decide how the workspace and cards should behave.',color:'#f79009'},
 {id:'d',x:1120,y:260,w:218,kind:'Task',title:'Build the canvas',body:'Create cards, connectors, zoom, pan, and saving.',color:'#12b76a'}],
 edges:[{from:'b',to:'c'},{from:'c',to:'d'},{from:'d',to:'a'}]};

/* small helpers */
// clamp: keep a number between a minimum and a maximum.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// num: turn a value into a number, or use the fallback f if it is not a number.
const num=(v,f)=>{const n=parseFloat(v);return Number.isFinite(n)?n:f};
// uid: make a new random id for a card or an arrow.
const uid=()=>'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
// byId / edgeById: find a card or an arrow by its id.
const byId=id=>cards.find(c=>c.id===id);
const edgeById=id=>edges.find(e=>e.id===id);
// debounce: wait ms after the LAST call before running f. Stops us saving on every keystroke.
const debounce=(f,ms)=>{let t;return()=>{clearTimeout(t);t=setTimeout(f,ms)}};
// snapV: round a position to the grid if Snap is on, otherwise to a whole pixel.
const snapV=v=>settings.snap?Math.round(v/GRID)*GRID:Math.round(v);
// toast: show a small message at the bottom of the screen for 1.6 seconds.
let toastTimer;
function toast(s){const t=$('toast');t.textContent=s;t.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.opacity=0,1600)}

/* Accepts BOTH the new format and your old Save/Export format (left/top as "120px") */
function normalize(d){
  // Build clean card objects. Every field gets a safe default, so old or broken data can't crash the app.
  const cs=(d.cards||[]).map((c,i)=>({
    id:String(c.id??uid()),x:num(c.x??c.left,i*40),y:num(c.y??c.top,i*40),
    w:clamp(num(c.w,218),140,520),kind:String(c.kind??'Idea'),title:String(c.title??''),body:String(c.body??''),
    color:c.color||KINDS[c.kind]||'#1f51ff',
    noteId:(c.noteId!=null&&c.noteId!=='')?String(c.noteId):null,
    type:typeOf(c),status:['todo','doing','done'].includes(c.status)?c.status:'todo',link:normLink(c.link)}));
  // Only keep arrows whose two cards really exist, and never an arrow from a card to itself.
  const ids=new Set(cs.map(c=>c.id));
  const es=(d.edges||[]).filter(e=>ids.has(e.from)&&ids.has(e.to)&&e.from!==e.to).map(e=>({
    id:String(e.id??uid()),from:e.from,to:e.to,color:e.color||'#5577dc',
    style:e.style==='straight'?'straight':'curve',dashed:!!e.dashed,label:String(e.label??'')}));
  return{cards:cs,edges:es};
}

/* =====================================================================
   2. SAVE + UNDO
   commit() = "I finished a change": it saves and remembers it for undo.
   ===================================================================== */
// last = the most recent saved snapshot (text). undoStack / redoStack = lists of older / newer snapshots.
let last='',undoStack=[],redoStack=[];
// snapshot: the current cards + arrows turned into one text string (used to compare and for undo).
const snapshot=()=>JSON.stringify({cards,edges});
// persist: save everything to the phone's localStorage. The try/catch stops a full storage from crashing the app.
function persist(){try{localStorage.setItem(STORE,JSON.stringify({cards,edges,view,settings}))}catch(e){}}
// persistSoon: same, but waits 400ms. Used while panning/zooming so we don't save every frame.
const persistSoon=debounce(persist,400);
// Grey out the Undo / Redo buttons when there is nothing to undo / redo.
function updateUndoUI(){$('undo').disabled=!undoStack.length;$('redo').disabled=!redoStack.length}
function commit(){
  // If nothing changed since the last snapshot, do nothing.
  const now=snapshot();if(now===last)return;
  // Put the previous state on the undo list (we only keep the last 80).
  undoStack.push(last);if(undoStack.length>80)undoStack.shift();
  // A new change clears the redo list, then we save.
  redoStack=[];last=now;persist();updateUndoUI();
}
const commitSoon=debounce(commit,500);   // used while typing
// restore: load a snapshot back into cards / edges and redraw everything.
function restore(json){const d=normalize(JSON.parse(json));cards=d.cards;edges=d.edges;rebuild()}
// Undo: save any pending change first, then step back one snapshot.
function doUndo(){commit();if(!undoStack.length)return;redoStack.push(last);last=undoStack.pop();restore(last);persist();updateUndoUI()}
// Redo: the opposite of undo.
function doRedo(){commit();if(!redoStack.length)return;undoStack.push(last);last=redoStack.pop();restore(last);persist();updateUndoUI()}

/* =====================================================================
   3. DRAWING CARDS + ARROWS
   ===================================================================== */
// The 4 connector dots (top, right, bottom, left) plus the resize handle. They are added inside every card,
// but the CSS only shows them on the selected card.
const PORTS='<i class="port" data-side="t"></i><i class="port" data-side="r"></i><i class="port" data-side="b"></i><i class="port" data-side="l"></i><i class="rs"></i>';
// makeCard: create the HTML element for one card, then fill it in with paintCard.
function makeCard(c){
  const el=document.createElement('div');el.className='card';el.dataset.id=c.id;
  el.innerHTML='<div class="hd"><span class="chip"></span><span class="kind"></span><span class="status"></span></div><div class="thumb"></div><h3></h3><p></p><div class="src"></div>'+PORTS;
  world.appendChild(el);els[c.id]=el;paintCard(c);
}
// paintCard: update a card's element so it matches its data (title, text, color, size, position, status, link preview).
function paintCard(c){
  const el=els[c.id],T=TYPES[c.type]||TYPES.idea,L=c.link,S=STATUS[c.status]||STATUS.todo;
  // data-t / data-s let the CSS style cards by type and by task status.
  el.dataset.t=c.type;el.dataset.s=c.type==='task'?c.status:'';
  // --c is the card's color. The CSS uses it for the dots, the icon chip and the outline.
  el.style.setProperty('--c',c.color);el.style.width=c.w+'px';
  // Cards imported from the notes app get a pastel background.
  el.classList.toggle('note',!!c.noteId);if(c.noteId)el.style.setProperty('--bg',NOTE_BG[c.kind.toLowerCase()]||'#FFF0A8');
  el.style.transform=`translate(${c.x}px,${c.y}px)`;   // transform = smooth, no layout work
  // Icon chip + kind label at the top of the card.
  el.querySelector('.chip').innerHTML=ico(T.icon,16);
  el.querySelector('.kind').textContent=c.kind||T.label;
  // The status pill only shows on Task cards.
  const st=el.querySelector('.status');st.hidden=c.type!=='task';st.innerHTML=ico(S.icon,13)+'<span></span>';st.lastChild.textContent=S.label;
  // Link cards show a thumbnail. 'key' lets us skip rebuilding it when nothing changed.
  const th=el.querySelector('.thumb'),key=L?L.kind+'|'+L.thumb:'';
  th.hidden=!L;
  if(th.dataset.k!==key){                       // only rebuild the preview when it really changed
    th.dataset.k=key;
    if(L){
      // Fallback icon, used if the thumbnail is missing or fails to load.
      const icon=L.kind==='video'?'video':L.kind==='image'?'image':'globe';
      // build(true) tries the image first. If the image fails, build(false) shows the icon instead.
      const build=withImg=>{
        th.textContent='';
        if(withImg&&L.thumb){const im=new Image();im.loading='lazy';im.decoding='async';im.alt='';im.referrerPolicy='no-referrer';im.onerror=()=>build(false);im.src=L.thumb;th.appendChild(im)}
        else th.innerHTML=ico(icon,28);
        // Videos get a play button on top of the thumbnail.
        if(L.kind==='video'||L.kind==='file'){const pl=document.createElement('span');pl.className='play';pl.innerHTML=ico('play',20);th.appendChild(pl)}
      };build(true);
    }else th.textContent='';
  }
  // Title falls back to the website name, then to 'Untitled'.
  el.querySelector('h3').textContent=c.title||(L?hostOf(L.url):'Untitled');
  // Hide the text paragraph when the card has no body text.
  const p=el.querySelector('p');p.textContent=c.body;p.hidden=!c.body;
  const sr=el.querySelector('.src');sr.hidden=!L;if(L)sr.textContent=L.provider||hostOf(L.url);
}
// mkPath: create one SVG <path> with a CSS class.
const mkPath=cls=>{const p=document.createElementNS(SVGNS,'path');p.setAttribute('class',cls);return p};
// makeEdge: create the SVG pieces for one arrow: a wide invisible 'hit' line (easy to tap),
// the visible line, the arrow head and the label.
function makeEdge(e){
  const g=document.createElementNS(SVGNS,'g');g.dataset.eid=e.id;
  const hit=mkPath('hit'),line=mkPath('edge');
  const arrow=document.createElementNS(SVGNS,'polygon'),label=document.createElementNS(SVGNS,'text');
  label.setAttribute('class','elabel');label.setAttribute('text-anchor','middle');
  g.append(hit,line,arrow,label);edgeLayer.appendChild(g);
  gEls[e.id]={g,hit,line,arrow,label};drawEdge(e);
}
/* Which side of each card should the arrow leave/enter? Pick the sides that face each other. */
function anchor(c,w,h,s){
  return s==='t'?{x:c.x+w/2,y:c.y,nx:0,ny:-1}:s==='b'?{x:c.x+w/2,y:c.y+h,nx:0,ny:1}:
         s==='l'?{x:c.x,y:c.y+h/2,nx:-1,ny:0}:{x:c.x+w,y:c.y+h/2,nx:1,ny:0};
}
// cardH: the card's current height (it changes with the text, so we read it live).
const cardH=c=>els[c.id].offsetHeight;
// geom: pick the sides of card a and card b that face each other. Returns the two attach points p and q.
function geom(a,b){
  const ha=cardH(a),hb=cardH(b),dx=(b.x+b.w/2)-(a.x+a.w/2),dy=(b.y+hb/2)-(a.y+ha/2);
  let sa,sb;
  // If the cards are further apart sideways than up/down, use left/right sides. Otherwise use top/bottom.
  if(Math.abs(dx)/(a.w/2+b.w/2)>Math.abs(dy)/(ha/2+hb/2)){sa=dx>0?'r':'l';sb=dx>0?'l':'r'}
  else{sa=dy>0?'b':'t';sb=dy>0?'t':'b'}
  return{p:anchor(a,a.w,ha,sa),q:anchor(b,b.w,hb,sb)};
}
// drawEdge: draw one arrow from its start card to its end card (curve or straight, color, dashes, label).
function drawEdge(e){
  const a=byId(e.from),b=byId(e.to),o=gEls[e.id];if(!a||!b||!o)return;
  // dist = length of the arrow. It decides how bendy the curve is.
  const {p,q}=geom(a,b),dist=Math.hypot(q.x-p.x,q.y-p.y)||1;
  let d,u,mid;
  // Straight arrow: a line from p to q, stopping a little early so the arrow head fits.
  if(e.style==='straight'){
    u={x:(q.x-p.x)/dist,y:(q.y-p.y)/dist};
    d=`M${p.x},${p.y} L${q.x-u.x*9},${q.y-u.y*9}`;
    mid={x:(p.x+q.x)/2,y:(p.y+q.y)/2};
  }else{
    // Curved arrow: a bezier curve. c1 and c2 are 'pull' points that make it bend away from each card's side.
    const k=clamp(dist*.4,40,180);u={x:-q.nx,y:-q.ny};
    const c1={x:p.x+p.nx*k,y:p.y+p.ny*k},c2={x:q.x+q.nx*k,y:q.y+q.ny*k};
    d=`M${p.x},${p.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${q.x-u.x*9},${q.y-u.y*9}`;
    mid={x:(p.x+3*c1.x+3*c2.x+q.x)/8,y:(p.y+3*c1.y+3*c2.y+q.y)/8};
  }
  // Arrow head: a small triangle at the end, pointing in direction u.
  const bx=q.x-u.x*11,by=q.y-u.y*11,px=-u.y*6,py=u.x*6;
  // Apply the shape, colors and label to the SVG pieces.
  o.hit.setAttribute('d',d);o.line.setAttribute('d',d);
  o.line.style.stroke=e.color;o.line.style.strokeDasharray=e.dashed?'9 8':'none';
  o.arrow.setAttribute('points',`${q.x},${q.y} ${bx+px},${by+py} ${bx-px},${by-py}`);o.arrow.style.fill=e.color;
  o.label.textContent=e.label;o.label.setAttribute('x',mid.x);o.label.setAttribute('y',mid.y+4);o.label.style.fill=e.color;
  o.label.style.display=e.label?'':'none';
}
// drawEdgesFor: redraw every arrow connected to one card (used while that card is being dragged).
const drawEdgesFor=id=>edges.forEach(e=>{if(e.from===id||e.to===id)drawEdge(e)});

// rebuild: wipe the screen and draw everything again from the cards / edges lists (used by undo, import and clear).
function rebuild(){
  Object.values(els).forEach(el=>el.remove());Object.keys(els).forEach(k=>delete els[k]);
  edgeLayer.innerHTML='';Object.keys(gEls).forEach(k=>delete gEls[k]);
  cards.forEach(makeCard);edges.forEach(makeEdge);
  select(null);$('empty').hidden=cards.length>0;
}

/* =====================================================================
   4. VIEW (pan + zoom). One rAF loop = one repaint per frame = smooth.
   ===================================================================== */
// To stay smooth we don't redraw on every touch event. We only mark WHAT changed (viewDirty / dirty)
// and redraw once per frame.
let raf=0,viewDirty=false;const dirty=new Set();
// frame: runs once per screen refresh. Applies the new pan/zoom and redraws arrows of cards that moved.
function frame(){raf=0;if(viewDirty){applyView();viewDirty=false}dirty.forEach(drawEdgesFor);dirty.clear()}
// schedule: ask the browser for a frame, but only once even if called many times.
const schedule=()=>{if(!raf)raf=requestAnimationFrame(frame)};
// markView = pan/zoom changed. markCard = this card moved or changed, so redraw its arrows.
const markView=()=>{viewDirty=true;schedule()};
const markCard=id=>{dirty.add(id);schedule()};

// applyView: move and scale the whole canvas ('world') to match view.x, view.y and view.s.
function applyView(){
  world.style.transform=`translate3d(${view.x}px,${view.y}px,0) scale(${view.s})`;
  let g=GRID*view.s;while(g<14)g*=2;                    // grid dots follow the zoom
  viewport.style.backgroundSize=`${g}px ${g}px`;
  viewport.style.backgroundPosition=`${view.x-g/2}px ${view.y-g/2}px`;
  // Show the zoom % on the zoom button.
  $('zoomPct').textContent=Math.round(view.s*100)+'%';
  const el=sel&&sel.type==='card'&&els[sel.id];
  if(el)el.style.setProperty('--inv',clamp(1/view.s,.4,3));   // keeps dots a good size for fingers
}
// toWorld: convert a screen point into a canvas point (undoes the pan and zoom).
const toWorld=p=>({x:(p.x-view.x)/view.s,y:(p.y-view.y)/view.s});
// zoomAt: zoom in/out while keeping the point p (finger or mouse) in the same place on screen.
function zoomAt(p,factor){
  const ns=clamp(view.s*factor,MIN_S,MAX_S),wp=toWorld(p);
  view.s=ns;view.x=p.x-wp.x*ns;view.y=p.y-wp.y*ns;markView();persistSoon();
}
// anim holds the running animation frame id, so we can cancel it.
let anim=0;
function stopAnim(){if(anim){cancelAnimationFrame(anim);anim=0}}
// goTo: move the view to a target (x, y, zoom). Animates over ms milliseconds, or jumps if animate is false.
function goTo(t,animate=true,ms=280){
  stopAnim();
  if(!animate){view={...t};applyView();return}
  const f={...view},t0=performance.now();
  const step=now=>{
    // k = progress from 0 to 1. e = 'ease out', so the movement slows down at the end.
    const k=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-k,3);
    view.x=f.x+(t.x-f.x)*e;view.y=f.y+(t.y-f.y)*e;view.s=f.s+(t.s-f.s)*e;applyView();
    if(k<1)anim=requestAnimationFrame(step);else{anim=0;persistSoon()}
  };anim=requestAnimationFrame(step);
}
// sheetH: height of the edit panel when it is open. We subtract it so things stay centered in the visible area.
const sheetH=()=>sel&&sheetOpen?sheet.offsetHeight:0;
// zoomButton: the + and - buttons. Zooms around the center of the visible canvas.
function zoomButton(f){
  const p={x:viewport.clientWidth/2,y:(viewport.clientHeight-sheetH())/2},ns=clamp(view.s*f,MIN_S,MAX_S),wp=toWorld(p);
  goTo({s:ns,x:p.x-wp.x*ns,y:p.y-wp.y*ns},true,180);
}
// fit: zoom and move so ALL cards are visible on screen.
function fit(animate=true){
  const vw=viewport.clientWidth,vh=viewport.clientHeight-sheetH();
  // No cards? Just show an empty, centered view.
  if(!cards.length)return goTo({x:vw/2-300,y:vh/2-200,s:1},animate);
  // Find the box that contains every card (x1,y1 = top-left, x2,y2 = bottom-right).
  let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;
  cards.forEach(c=>{x1=Math.min(x1,c.x);y1=Math.min(y1,c.y);x2=Math.max(x2,c.x+c.w);y2=Math.max(y2,c.y+cardH(c))});
  const pad=44,s=clamp(Math.min((vw-pad*2)/(x2-x1),(vh-pad*2)/(y2-y1)),MIN_S,1.2);
  goTo({s,x:(vw-(x2-x1)*s)/2-x1*s,y:(vh-(y2-y1)*s)/2-y1*s},animate);
}
function ensureVisible(c){          // if the edit panel would cover the card, slide the canvas up
  const top=c.y*view.s+view.y,bottom=(c.y+cardH(c))*view.s+view.y;
  const limit=viewport.clientHeight-sheetH()-14;
  let dy=bottom-limit;if(dy<=0)return;
  dy=Math.min(dy,top-10);if(dy>0)goTo({...view,y:view.y-dy},true,220);
}

/* =====================================================================
   5. SELECTION + EDIT PANEL
   ===================================================================== */
// zTop: a counter that lifts the selected card above the others.
let zTop=10;
// select: select a card, an arrow, or nothing (null). Highlights it and updates the edit panel.
function select(s){
  sel=s;if(!s)sheetOpen=false;
  for(const id in els)els[id].classList.toggle('selected',!!s&&s.type==='card'&&s.id===id);
  for(const id in gEls)gEls[id].g.classList.toggle('sel',!!s&&s.type==='edge'&&s.id===id);
  if(s&&s.type==='card')els[s.id].style.zIndex=++zTop;
  syncSheet();applyView();
}
// openSheet: slide up the edit panel for the selected card or arrow.
function openSheet(){if(!sel)return;sheetOpen=true;syncSheet()}

// Color pickers for cards and arrows. swatches() builds the circles and returns a 'refresh' function
// that marks which color is current.
const refreshCardColors=swatches($('cardColors'),()=>{const c=byId(sel.id);return c?c.color:'#1f51ff'},(col,now)=>{
  const c=byId(sel.id);c.color=col;paintCard(c);now?commit():commitSoon();});
const refreshEdgeColors=swatches($('edgeColors'),()=>{const e=edgeById(sel.id);return e?e.color:'#5577dc'},(col,now)=>{
  const e=edgeById(sel.id);e.color=col;drawEdge(e);now?commit():commitSoon();});
// swatches: add one round button per color in COLORS, plus a custom color picker, into 'box'.
// get = read the current color, set = change it.
function swatches(box,get,set){
  COLORS.forEach(col=>{const b=document.createElement('button');b.className='sw';b.style.background=col;b.dataset.c=col;
    b.onclick=()=>{set(col,true);refresh()};box.appendChild(b)});
  const inp=document.createElement('input');inp.type='color';inp.title='Custom color';
  inp.oninput=()=>{set(inp.value,false);refresh()};inp.onchange=()=>commit();box.appendChild(inp);
  // refresh: highlight the swatch that matches the current color.
  function refresh(){const cur=get().toLowerCase();
    box.querySelectorAll('.sw').forEach(b=>b.classList.toggle('on',b.dataset.c===cur));
    if(/^#[0-9a-f]{6}$/.test(cur))inp.value=cur;}
  return refresh;
}
// setSeg: in a row of option buttons, highlight the one whose data value matches val.
function setSeg(box,attr,val){box.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset[attr]===String(val)))}

// syncSheet: fill the edit panel with the selected card / arrow's data and show or hide the right sections.
function syncSheet(){
  const c=sel&&sel.type==='card'?byId(sel.id):null,e=sel&&sel.type==='edge'?edgeById(sel.id):null;
  // If the selected thing no longer exists, deselect it.
  if(sel&&!c&&!e){sel=null;sheetOpen=false}
  $('cardTools').hidden=!c;$('edgeTools').hidden=!e;
  $('shTitle').textContent=c?'Card':'Connector';
  $('noteHint').hidden=!(c&&c.noteId);
  // A card is selected: fill title, text, type, status, link info, colors and size buttons.
  if(c){
    $('fTitle').value=c.title;$('fBody').value=c.body;setSeg($('fType'),'t',c.type);$('taskTools').hidden=c.type!=='task';setSeg($('fStatus'),'s',c.status);$('linkTools').hidden=!c.link;$('lkUrl').textContent=c.link?c.link.url:'';refreshCardColors();
    // Highlight the size button closest to the card's width.
    const near=[...$('fSize').children].find(b=>Math.abs(+b.dataset.w-c.w)<8);setSeg($('fSize'),'w',near?near.dataset.w:'');
  }
  // An arrow is selected: fill label, color, style and dashed buttons.
  if(e){$('fLabel').value=e.label;refreshEdgeColors();setSeg($('fStyle'),'v',e.style);setSeg($('fDash'),'v',e.dashed?1:0)}
  // Slide the panel up or down, and tell the CSS how tall it is (--sheet) so the floating buttons stay above it.
  sheet.classList.toggle('open',!!sel&&sheetOpen);
  root.style.setProperty('--sheet',sheetH()+'px');
}
// Whenever the panel changes size, update --sheet again.
new ResizeObserver(()=>root.style.setProperty('--sheet',sheetH()+'px')).observe(sheet);

/* panel inputs */
// Typing in the title / text boxes updates the card live. commitSoon saves an undo step after a short pause.
$('fTitle').oninput=()=>{const c=byId(sel.id);c.title=$('fTitle').value;paintCard(c);markCard(c.id);commitSoon()};
$('fBody').oninput=()=>{const c=byId(sel.id);c.body=$('fBody').value;paintCard(c);markCard(c.id);commitSoon()};
// Type, status and size buttons. One listener sits on the whole row, and we find which button was tapped (closest('button')).
$('fType').onclick=ev=>{const b=ev.target.closest('button');if(b)setType(byId(sel.id),b.dataset.t)};
$('fStatus').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const c=byId(sel.id);c.status=b.dataset.s;paintCard(c);setSeg($('fStatus'),'s',c.status);commit()};
// Link tools: View (inside the app), Open (new browser tab), Refresh (fetch the preview again).
$('lkView').onclick=()=>openViewer(byId(sel.id));
$('lkOpen').onclick=()=>openExt(byId(sel.id).link.url);
$('lkRef').onclick=()=>{if(!navigator.onLine){toast('You are offline');return}toast('Refreshing preview…');fetchPreview(byId(sel.id),true)};
$('fSize').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const c=byId(sel.id);c.w=+b.dataset.w;paintCard(c);markCard(c.id);setSeg($('fSize'),'w',c.w);commit()};
// Arrow tools: label text, curve / straight, solid / dashed, reverse direction.
$('fLabel').oninput=()=>{const e=edgeById(sel.id);e.label=$('fLabel').value;drawEdge(e);commitSoon()};
$('fStyle').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const e=edgeById(sel.id);e.style=b.dataset.v;drawEdge(e);setSeg($('fStyle'),'v',e.style);commit()};
$('fDash').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const e=edgeById(sel.id);e.dashed=b.dataset.v==='1';drawEdge(e);setSeg($('fDash'),'v',b.dataset.v);commit()};
$('reverse').onclick=()=>{const e=edgeById(sel.id);[e.from,e.to]=[e.to,e.from];drawEdge(e);commit();toast('Arrow reversed')};
// Both delete buttons use the same function.
$('delEdge').onclick=deleteSelected;$('delCard').onclick=deleteSelected;
// Duplicate: copy the selected card a little down-right of the original.
// The notes-app id is not copied, so notes imports don't get confused.
$('dup').onclick=()=>{
  const c=byId(sel.id);if(!c)return;const n={...c,id:uid(),x:c.x+30,y:c.y+30,noteId:null,link:c.link?{...c.link}:null};
  cards.push(n);makeCard(n);select({type:'card',id:n.id});sheetOpen=true;syncSheet();commit();toast('Card duplicated');
};
// Close the panel, and minimize / expand it (the little arrow button).
$('shClose').onclick=()=>select(null);
$('shMin').onclick=()=>{sheet.classList.toggle('min');$('shMin').textContent=sheet.classList.contains('min')?'▴':'▾'};

// deleteSelected: delete the selected card (and every arrow touching it) or the selected arrow.
function deleteSelected(){
  if(!sel)return;
  if(sel.type==='card'){
    // Remove the arrows that touch this card, including their SVG pieces on screen.
    const id=sel.id;edges=edges.filter(e=>{const x=e.from===id||e.to===id;if(x&&gEls[e.id]){gEls[e.id].g.remove();delete gEls[e.id]}return!x});
    els[id].remove();delete els[id];cards=cards.filter(c=>c.id!==id);toast('Card deleted');
  }else{
    const id=sel.id;gEls[id].g.remove();delete gEls[id];edges=edges.filter(e=>e.id!==id);toast('Connector deleted');
  }
  select(null);$('empty').hidden=cards.length>0;commit();
}

/* =====================================================================
   6. ADDING CARDS
   ===================================================================== */
// addCard: make a new card in the middle of the visible canvas. If url is given, it becomes a link card.
function addCard(kind,url){
  const wp=toWorld({x:viewport.clientWidth/2,y:(viewport.clientHeight-sheetH())/2});
  let x=snapV(wp.x-109),y=snapV(wp.y-50);
  // If another card is already at this spot, nudge down-right so they don't stack exactly.
  while(cards.some(c=>Math.abs(c.x-x)<12&&Math.abs(c.y-y)<12)){x+=28;y+=28}
  const type=TYPES[kind.toLowerCase()]?kind.toLowerCase():'idea',T=TYPES[type];
  const c={id:uid(),x,y,w:url?260:218,kind:T.label,type,status:'todo',link:url?normLink({url}):null,title:url?hostOf(url):'New '+T.label.toLowerCase(),body:'',color:T.color};
  cards.push(c);makeCard(c);select({type:'card',id:c.id});openSheet();$('empty').hidden=true;commit();if(url)fetchPreview(c);
}
// Every button in the Add menu has data-add="Idea" / "Task" / etc. Link asks for a web address first.
document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{$('addMenu').hidden=true;b.dataset.add==='Link'?askLink():addCard(b.dataset.add)});

/* =====================================================================
   7. TOUCH / MOUSE (pointer events)
   One finger on empty space = pan. One finger on a card = drag it.
   Two fingers = pinch zoom (and pan at the same time).
   ===================================================================== */
const ptrs=new Map();      // active fingers: pointerId -> {x,y} in canvas coordinates
// mode = what the current gesture is (pan, card, resize, link, pinch). g = details of that gesture.
// vrect = where the canvas is on screen.
let mode=null,g=null,vrect=viewport.getBoundingClientRect(),lastTap={t:0,id:null},hoverEl=null;
// upd: store a finger position relative to the canvas.
const upd=(p,e)=>{p.x=e.clientX-vrect.left;p.y=e.clientY-vrect.top};

// pointerdown: a finger or mouse touched the canvas. Work out what the user is trying to do.
viewport.addEventListener('pointerdown',e=>{
  stopAnim();closeMenu();
  if(document.activeElement&&document.activeElement.blur&&/INPUT|TEXTAREA/.test(document.activeElement.tagName))document.activeElement.blur();
  vrect=viewport.getBoundingClientRect();
  // Remember this finger.
  const p={};upd(p,e);ptrs.set(e.pointerId,p);
  try{viewport.setPointerCapture(e.pointerId)}catch(_){}
  // Second finger down = pinch zoom. More than two fingers are ignored.
  if(ptrs.size===2){startPinch();return}
  if(ptrs.size>2)return;
  // Find out what was touched: a connector dot, the resize handle, a card, or an arrow.
  const t=e.target,port=t.closest('.port'),rs=t.closest('.rs'),cardEl=t.closest('.card'),edgeEl=t.closest('[data-eid]');
  const c=cardEl&&byId(cardEl.dataset.id);
  // Touched a dot: start dragging a new arrow.
  if(port&&c){
    mode='link';g={pid:e.pointerId,from:c.id,side:port.dataset.side,moved:false};tempLine.style.display='block';updateLink(p);
  }else if(rs&&c){
    // Touched the resize handle: start resizing.
    mode='resize';g={pid:e.pointerId,id:c.id,sx:p.x,w:c.w};
  }else if(c){
    // Touched a card: select it and get ready to drag it. 'act' marks a special tap (status pill or thumbnail).
    select({type:'card',id:c.id});
    mode='card';g={pid:e.pointerId,id:c.id,sx:p.x,sy:p.y,ox:c.x,oy:c.y,moved:false,act:t.closest('.status')?'status':(t.closest('.thumb')&&c.link?'media':null)};
  }else{
    // Touched empty space (or an arrow): start panning. If the finger never moves, it counts as a tap.
    mode='pan';g={pid:e.pointerId,sx:p.x,sy:p.y,vx:view.x,vy:view.y,moved:false,edge:edgeEl?edgeEl.dataset.eid:null};
  }
});

// pointermove: the finger moved. Do whatever the current mode needs.
viewport.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId);if(!p)return;upd(p,e);
  if(mode==='pinch'){doPinch();return}
  if(!g||g.pid!==e.pointerId)return;
  if(mode==='pan'){
    const dx=p.x-g.sx,dy=p.y-g.sy;
    // Ignore tiny movements (under 5px), so a tap is not treated as a drag.
    if(!g.moved&&Math.hypot(dx,dy)<5)return;
    g.moved=true;viewport.classList.add('panning');view.x=g.vx+dx;view.y=g.vy+dy;markView();
  }else if(mode==='card'){
    // Dragging a card: move it by the finger distance divided by zoom. Only the transform changes (smooth), then its arrows are redrawn.
    const dx=p.x-g.sx,dy=p.y-g.sy;
    if(!g.moved&&Math.hypot(dx,dy)<4)return;
    g.moved=true;const c=byId(g.id);
    c.x=snapV(g.ox+dx/view.s);c.y=snapV(g.oy+dy/view.s);
    els[c.id].style.transform=`translate(${c.x}px,${c.y}px)`;markCard(c.id);
  }else if(mode==='resize'){
    // Resizing: new width from how far the finger moved (min 140, max 520).
    const c=byId(g.id);c.w=clamp(Math.round(g.w+(p.x-g.sx)/view.s),140,520);
    els[c.id].style.width=c.w+'px';markCard(c.id);
  }else if(mode==='link'){
    // Dragging a new arrow: draw the dashed preview line and highlight the card under the finger as the target.
    if(Math.hypot(p.x-g.sx0,p.y-g.sy0)>8||g.moved)g.moved=true;
    updateLink(p);
    const hit=document.elementFromPoint(e.clientX,e.clientY),cardEl=hit&&hit.closest&&hit.closest('.card');
    const next=cardEl&&cardEl.dataset.id!==g.from?cardEl:null;
    if(next!==hoverEl){if(hoverEl)hoverEl.classList.remove('target');hoverEl=next;if(hoverEl)hoverEl.classList.add('target')}
  }
});

// updateLink: draw the dashed preview line from the dot to the finger.
function updateLink(p){
  const c=byId(g.from),h=cardH(c),a=anchor(c,c.w,h,g.side),wp=toWorld(p);
  if(g.sx0===undefined){g.sx0=p.x;g.sy0=p.y}
  tempLine.setAttribute('d',`M${a.x},${a.y} C${a.x+a.nx*70},${a.y+a.ny*70} ${wp.x},${wp.y} ${wp.x},${wp.y}`);
}
// clearLink: hide the preview line and the target highlight.
function clearLink(){tempLine.style.display='none';if(hoverEl){hoverEl.classList.remove('target');hoverEl=null}}

// endPointer: the finger lifted (or the gesture was cancelled). Finish the gesture: save changes or treat it as a tap.
function endPointer(e){
  const p=ptrs.get(e.pointerId);if(!p)return;
  const cancelled=e.type==='pointercancel';
  ptrs.delete(e.pointerId);
  if(mode==='pinch'){
    if(ptrs.size<2){                                   // one finger left: keep panning with it
      mode=null;g=null;const first=[...ptrs.entries()][0];
      if(first){mode='pan';g={pid:first[0],sx:first[1].x,sy:first[1].y,vx:view.x,vy:view.y,moved:true,edge:null}}
      persistSoon();
    }
    return;
  }
  if(!g||g.pid!==e.pointerId)return;
  if(mode==='pan'){
    // Pan ended. If it never moved, it was a tap: tap an arrow = select it, tap empty space = deselect.
    viewport.classList.remove('panning');
    if(!g.moved&&!cancelled){
      if(g.edge){select({type:'edge',id:g.edge});openSheet()}else select(null);
    }
    persistSoon();
  }else if(mode==='card'){
    // Card gesture ended. If it moved, save it (undo step). If not, it was a tap.
    if(g.moved)commit();
    else if(!cancelled){
      const now=Date.now(),c=byId(g.id);
      // Tapped the status pill = next status. Tapped a link thumbnail = open the viewer.
      if(g.act==='status'){cycleStatus(c);mode=null;g=null;return}
      if(g.act==='media'){openViewer(c);mode=null;g=null;return}
      // Normal tap on a card: open the edit panel (and scroll the card into view if the panel would cover it).
      openSheet();ensureVisible(c);
      if(lastTap.id===g.id&&now-lastTap.t<320){$('fTitle').focus();$('fTitle').select()}   // double-tap = rename
      lastTap={t:now,id:g.id};
    }
  }else if(mode==='resize'){commit()}
  else if(mode==='link'){
    // Arrow drag ended: connect to the card under the finger, or create a new connected card if it was dropped on empty space.
    const hit=document.elementFromPoint(e.clientX,e.clientY),cardEl=hit&&hit.closest&&hit.closest('.card');
    if(!cancelled&&g.moved){
      if(cardEl&&cardEl.dataset.id!==g.from)connect(g.from,cardEl.dataset.id);
      else if(!cardEl){                                // dropped on empty space: make a new connected card
        const wp=toWorld(p),n={id:uid(),x:snapV(wp.x-109),y:snapV(wp.y-30),w:218,kind:'Idea',title:'New idea',body:'',color:KINDS.Idea};
        cards.push(n);makeCard(n);connect(g.from,n.id,true);select({type:'card',id:n.id});openSheet();$('empty').hidden=true;
      }
    }else if(!cancelled)toast('Drag from the dot to another card');
    clearLink();
  }
  mode=null;g=null;
}
// Listen for the finger lifting, or the gesture being cancelled (for example by a phone call).
viewport.addEventListener('pointerup',endPointer);
viewport.addEventListener('pointercancel',endPointer);
// Stop the long-press menu from popping up on the canvas.
viewport.addEventListener('contextmenu',e=>e.preventDefault());

// connect: add an arrow from card a to card b (blocks exact duplicates).
function connect(a,b,silent){
  if(edges.some(x=>x.from===a&&x.to===b)){toast('Those cards are already connected');return}
  const e={id:uid(),from:a,to:b,color:'#5577dc',style:'curve',dashed:false,label:''};
  edges.push(e);makeEdge(e);commit();if(!silent)toast('Cards connected — tap the arrow to style it');
}

/* pinch zoom: keep the point between your fingers under your fingers */
function startPinch(){
  if(mode==='link')clearLink();
  if(mode==='card'||mode==='resize')commit();
  viewport.classList.remove('panning');
  const [a,b]=[...ptrs.values()];
  g={d:Math.hypot(a.x-b.x,a.y-b.y)||1,s:view.s,wp:toWorld({x:(a.x+b.x)/2,y:(a.y+b.y)/2})};mode='pinch';
}
// doPinch: scale by how far the fingers moved apart / together, and keep the center point under the fingers.
function doPinch(){
  const [a,b]=[...ptrs.values()],cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
  const s=clamp(g.s*(Math.hypot(a.x-b.x,a.y-b.y)||1)/g.d,MIN_S,MAX_S);
  view.s=s;view.x=cx-g.wp.x*s;view.y=cy-g.wp.y*s;markView();
}

/* mouse wheel / trackpad pinch (desktop) */
viewport.addEventListener('wheel',e=>{
  e.preventDefault();stopAnim();
  const r=viewport.getBoundingClientRect(),dy=e.deltaY*(e.deltaMode===1?16:1);
  zoomAt({x:e.clientX-r.left,y:e.clientY-r.top},Math.exp(-dy*(e.ctrlKey?.01:.0015)));
},{passive:false});
// Remember where the canvas is on screen whenever the window changes size.
window.addEventListener('resize',()=>{vrect=viewport.getBoundingClientRect()});

/* =====================================================================
   8. TOOLBAR BUTTONS, MENU, IMPORT/EXPORT, KEYBOARD
   ===================================================================== */
// Toolbar buttons: undo, redo, zoom in / out, fit everything, and tap the % to reset zoom to 100%.
$('undo').onclick=doUndo;$('redo').onclick=doRedo;
$('zoomIn').onclick=()=>zoomButton(1.3);$('zoomOut').onclick=()=>zoomButton(1/1.3);
$('fit').onclick=()=>fit(true);
$('zoomPct').onclick=()=>{const p={x:viewport.clientWidth/2,y:(viewport.clientHeight-sheetH())/2},wp=toWorld(p);goTo({s:1,x:p.x-wp.x,y:p.y-wp.y},true,200)};

// The 3-dot menu. closeMenu hides both the main menu and the Add menu.
const menu=$('menu');
function closeMenu(){menu.hidden=true;$('addMenu').hidden=true}
// stopPropagation, so the same tap doesn't also trigger the 'tap outside closes the menu' listener below.
$('menuBtn').onclick=ev=>{ev.stopPropagation();menu.hidden=!menu.hidden};
// Tapping anywhere outside the menus closes them.
document.addEventListener('pointerdown',ev=>{if(!ev.target.closest('#menu,#menuBtn,#addMenu,#addBtn'))closeMenu()});
// paintMenu: show On / Off next to each setting, and show or hide the grid dots.
function paintMenu(){
  $('mSnap').lastElementChild.textContent=settings.snap?'On':'Off';
  $('mGrid').lastElementChild.textContent=settings.grid?'On':'Off';
  $('mPrev').lastElementChild.textContent=settings.previews?'On':'Off';
  viewport.classList.toggle('nogrid',!settings.grid);
}
// Menu toggles: flip the setting, update the menu text, and save.
$('mSnap').onclick=()=>{settings.snap=!settings.snap;paintMenu();persist()};
$('mGrid').onclick=()=>{settings.grid=!settings.grid;paintMenu();persist()};
$('mPrev').onclick=()=>{settings.previews=!settings.previews;paintMenu();persist()};

// Export format. The 'format' label and version let imports recognise the file.
const exportData=()=>JSON.stringify({format:'spaila-canvas',version:2,cards,edges},null,2);
// Export: build a JSON file in memory and 'click' a hidden download link.
$('mExport').onclick=()=>{
  closeMenu();
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportData()],{type:'application/json'}));
  a.download='spaila-canvas.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  toast('Exported (if nothing downloads, use Copy JSON)');
};
// Copy JSON: copy to the clipboard. Old browsers fall back to a hidden textarea.
$('mCopy').onclick=async()=>{
  closeMenu();
  try{await navigator.clipboard.writeText(exportData());toast('JSON copied')}
  catch(_){
    const t=document.createElement('textarea');t.value=exportData();document.body.appendChild(t);t.select();
    let ok=false;try{ok=document.execCommand('copy')}catch(__){}t.remove();toast(ok?'JSON copied':'Could not copy here');
  }
};
// Import: open the file picker, read the JSON file, replace the canvas, then fit it on screen.
$('mImport').onclick=()=>{closeMenu();$('fileIn').click()};
$('fileIn').onchange=ev=>{
  const f=ev.target.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{
    try{const d=normalize(JSON.parse(r.result));cards=d.cards;edges=d.edges;rebuild();commit();fit(false);toast('Imported '+cards.length+' cards')}
    catch(_){toast('That file is not a valid canvas JSON')}
  };r.readAsText(f);ev.target.value='';
};
/* =====================================================================
   NEW: link cards, task status, viewer, search
   ===================================================================== */
/* ===== link helpers ===== */
// hostOf: 'https://www.site.com/page' becomes 'site.com'.
function hostOf(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch(_){return String(u)}}
// cleanUrl: add https:// if it is missing and only accept real http / https addresses. Returns null if invalid.
function cleanUrl(v){
  v=String(v||'').trim();if(!v)return null;
  if(!/^[a-z][a-z0-9+.-]*:/i.test(v))v='https://'+v;
  try{const u=new URL(v);return /^https?:$/.test(u.protocol)&&u.hostname.includes('.')?u.href:null}catch(_){return null}
}
// ytId: get the 11-character YouTube video id from a youtube.com or youtu.be address.
function ytId(x,h){
  if(h==='youtu.be')return(x.pathname.match(/^\/([\w-]{11})/)||[])[1];
  if(h==='youtube.com'||h==='music.youtube.com'){const v=x.searchParams.get('v');if(v&&/^[\w-]{11}$/.test(v))return v;return(x.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)||[])[1]}
}
// classify: decide what a link is (YouTube / Vimeo video, image, video file or normal website)
// and build its embed and thumbnail addresses.
function classify(u){
  const x=new URL(u),h=x.hostname.replace(/^(www|m)\./,''),y=ytId(x,h);
  if(y)return{kind:'video',provider:'YouTube',embed:`https://www.youtube.com/embed/${y}?playsinline=1&rel=0`,thumb:`https://i.ytimg.com/vi/${y}/hqdefault.jpg`};
  const v=h==='vimeo.com'&&x.pathname.match(/^\/(\d+)/);
  if(v)return{kind:'video',provider:'Vimeo',embed:`https://player.vimeo.com/video/${v[1]}`};
  if(/\.(jpe?g|png|gif|webp|avif|bmp|svg)$/i.test(x.pathname))return{kind:'image',thumb:u};
  if(/\.(mp4|webm|ogv|m4v|mov)$/i.test(x.pathname))return{kind:'file'};
  return{kind:'site'};
}
function normLink(l){   // re-checks saved/imported links so only safe web addresses are ever used
  if(!l||typeof l!=='object')return null;
  const u=cleanUrl(l.url);if(!u)return null;const k=classify(u);
  return{url:u,kind:k.kind,provider:String(l.provider||k.provider||''),embed:k.embed||'',thumb:String(l.thumb||k.thumb||''),desc:String(l.desc||''),ts:+l.ts||0};
}
// typeOf: work out a card's type. Uses the saved type, or guesses from the link, the notes id or the kind (for older saves).
function typeOf(c){
  if(TYPES[c.type])return c.type;
  if(c.link&&c.link.url)return 'link';
  if(c.noteId!=null&&c.noteId!=='')return 'note';
  const k=String(c.kind||'').toLowerCase();return Object.keys(TYPES).find(t=>k.includes(t))||'idea';
}
/* ===== end link helpers ===== */

/* small pop-up that asks for one line of text */
// mdCb = the function to run when OK is pressed in the pop-up.
let mdCb=null;
// ask(title, description, placeholder, startValue, ok): fill in and show the pop-up, then focus the text box.
function ask(title,desc,ph,val,ok){
  $('mdTitle').textContent=title;$('mdDesc').textContent=desc;$('mdInput').placeholder=ph;$('mdInput').value=val||'';
  mdCb=ok;$('modal').hidden=false;setTimeout(()=>$('mdInput').focus(),60);
}
$('mdCancel').onclick=()=>{$('modal').hidden=true};
$('mdOk').onclick=()=>{const v=$('mdInput').value.trim();$('modal').hidden=true;if(mdCb)mdCb(v)};
$('mdInput').onkeydown=e=>{if(e.key==='Enter')$('mdOk').click()};

/* ----- links ----- */
// askLink: ask for a web address. If a card c is given, attach the link to it. Otherwise create a new link card.
function askLink(c){
  ask('Add a link','Paste a video, image or website address. Titles and thumbnails are fetched online (noembed / microlink) — the link is saved either way.','https://…','',v=>{
    const u=cleanUrl(v);if(!u){toast('That does not look like a web link');return}
    c?attachLink(c,u):addCard('Link',u);
  });
}
// attachLink: turn an existing card into a link card.
function attachLink(c,u){
  if(c.color.toLowerCase()===TYPES[c.type].color)c.color=TYPES.link.color;
  c.link=normLink({url:u});c.type='link';c.kind='Link';if(!c.title||/^New /.test(c.title))c.title=hostOf(u);
  paintCard(c);markCard(c.id);syncSheet();commit();fetchPreview(c);
}
// fetchPreview: ask free online services for the title, description and thumbnail
// (noembed for videos, microlink for websites). Needs internet. Gives up after 9 seconds.
async function fetchPreview(c,force){
  if(!c||!c.link||!navigator.onLine||(!settings.previews&&!force))return;
  const L=c.link,res={},ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),9000);
  try{
    if(L.kind==='video'){
      const d=await(await fetch('https://noembed.com/embed?url='+encodeURIComponent(L.url),{signal:ctl.signal})).json();
      if(d&&!d.error){res.title=d.title||'';res.provider=d.provider_name||'';if(!L.thumb)res.thumb=d.thumbnail_url||''}
    }else if(L.kind==='site'){
      const d=await(await fetch('https://api.microlink.io/?url='+encodeURIComponent(L.url),{signal:ctl.signal})).json();
      if(d&&d.status==='success'){const m=d.data||{};res.title=m.title||'';res.desc=m.description||'';res.provider=m.publisher||'';res.thumb=(m.image&&m.image.url)||(m.logo&&m.logo.url)||''}
    }
  // If the preview fails we just keep the plain link. It still works.
  }catch(_){}
  clearTimeout(tm);
  // The card may have been deleted or changed while we waited, so check before using the result.
  const cur=byId(c.id);if(!cur||!cur.link||cur.link.url!==L.url)return;
  if(!Object.keys(res).length){if(force)toast('No preview available for this link');return}
  Object.keys(res).forEach(k=>{if(res[k])cur.link[k]=String(res[k])});cur.link.ts=Date.now();
  if(res.title&&(!cur.title||cur.title===hostOf(L.url)))cur.title=res.title;
  if(res.desc&&!cur.body)cur.body=res.desc.slice(0,300);
  paintCard(cur);markCard(cur.id);if(sel&&sel.id===cur.id)syncSheet();commit();
}

/* ----- task status + card type ----- */
// cycleStatus: not started, then in progress, then completed, then back to the start.
function cycleStatus(c){
  const order=['todo','doing','done'];c.status=order[(order.indexOf(c.status)+1)%3];
  paintCard(c);if(sel&&sel.id===c.id)syncSheet();commit();toast(STATUS[c.status].label);
}
// setType: change a card's type. The color only changes if the card still has the old type's default color. Link type asks for an address first.
function setType(c,t){
  if(!c)return;
  if(t==='link'&&!c.link){askLink(c);return}
  if(c.color.toLowerCase()===TYPES[c.type].color)c.color=TYPES[t].color;
  c.type=t;c.kind=TYPES[t].label;paintCard(c);markCard(c.id);syncSheet();commit();
}

/* ----- media viewer ----- */
// vUrl = the link being viewed. vPushed = whether we added a browser-history entry (so the phone Back button closes the viewer).
let vUrl='',vPushed=false;
// openExt: open an address in a new browser tab.
function openExt(u){const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener noreferrer';document.body.appendChild(a);a.click();a.remove()}
// openViewer: full-screen viewer for a link card (site info, YouTube / Vimeo player, video file or image). Offline shows a message instead.
function openViewer(c){
  const L=c&&c.link;if(!L)return;
  const b=$('vBody');b.textContent='';vUrl=L.url;$('vTitle').textContent=c.title||hostOf(L.url);$('vNote').textContent='';
  const off=!navigator.onLine;let note='';
  if(L.kind==='site'){
    const d=document.createElement('div');d.className='sitebox';
    if(L.thumb&&!off){const i=new Image();i.alt='';i.referrerPolicy='no-referrer';i.onerror=()=>i.remove();i.src=L.thumb;d.appendChild(i)}
    const h=document.createElement('h3');h.textContent=c.title||hostOf(L.url);
    const p=document.createElement('p');p.textContent=L.desc||L.url;
    const go=document.createElement('button');go.className='soft';go.textContent='Try showing the page here';
    go.onclick=()=>{if(!navigator.onLine){toast('You are offline');return}b.textContent='';const f=document.createElement('iframe');f.referrerPolicy='no-referrer';f.sandbox='allow-scripts allow-same-origin allow-forms allow-popups';f.src=L.url;b.appendChild(f);$('vNote').textContent='Blank page? This site does not allow embedding — tap Open instead.'};
    d.append(h,p,go);b.appendChild(d);note=off?'You are offline. The link is saved and will open when you are back online.':'Many websites do not allow embedding.';
  }else if(off){
    const d=document.createElement('div');d.className='sitebox';const p=document.createElement('p');p.textContent='You are offline. This '+(L.kind==='image'?'image':'video')+' needs internet. The link is saved: '+L.url;d.appendChild(p);b.appendChild(d);
  }else if(L.kind==='video'&&L.embed){
    const f=document.createElement('iframe');f.className='vid';f.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.src=L.embed;b.appendChild(f);note='Video not playing here? Tap Open to watch it in your browser.';
  }else if(L.kind==='file'){
    const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='metadata';v.src=L.url;b.appendChild(v);note='Cannot play it here? Tap Open.';
  }else{
    const i=new Image();i.alt='';i.referrerPolicy='no-referrer';i.src=L.url;b.appendChild(i);note='Image not loading? Tap Open.';
  }
  $('vNote').textContent=note;$('viewer').hidden=false;
  // Add a history entry, so Back closes the viewer instead of leaving the page.
  try{history.pushState({v:1},'');vPushed=true}catch(_){}
}
// closeViewer: hide the viewer and empty it.
function closeViewer(){
  if($('viewer').hidden)return;
  $('vBody').textContent='';$('viewer').hidden=true;           // removing the player also stops the video
  if(vPushed){vPushed=false;try{history.back()}catch(_){}}
}
// Close with the X button, the phone Back button or Escape. Open launches the link in the browser.
$('vClose').onclick=closeViewer;$('vOpen').onclick=()=>openExt(vUrl);
window.addEventListener('popstate',()=>{if(!$('viewer').hidden){vPushed=false;closeViewer()}});
window.addEventListener('keydown',e=>{if(e.key==='Escape')closeViewer()});

/* ----- search ----- */
// sq = search state: ids = matching cards, i = which match we are on.
const sq={ids:[],i:-1};
// runSearch: dim cards that don't match, and show how many were found.
function runSearch(){
  const q=$('q').value.trim().toLowerCase();sq.ids=[];sq.i=-1;
  cards.forEach(c=>{
    const hay=(c.title+' '+c.body+' '+c.kind+' '+(c.link?c.link.url+' '+c.link.provider:'')).toLowerCase(),hit=!q||hay.includes(q);
    if(q&&hit)sq.ids.push(c.id);if(els[c.id])els[c.id].classList.toggle('dim',!!q&&!hit);
  });
  $('qCount').textContent=q?sq.ids.length+' found':'';
}
// nextMatch: jump to the next matching card (Enter key or the Next button).
function nextMatch(){
  if(!sq.ids.length)return;sq.i=(sq.i+1)%sq.ids.length;const c=byId(sq.ids[sq.i]),s=Math.max(view.s,.8);
  goTo({s,x:viewport.clientWidth/2-(c.x+c.w/2)*s,y:(viewport.clientHeight-sheetH())/2-(c.y+cardH(c)/2)*s});
}
// toggleSearch: show or hide the search bar. Hiding it clears the search.
function toggleSearch(){const b=$('searchBar');b.hidden=!b.hidden;if(b.hidden){$('q').value='';runSearch()}else $('q').focus()}
$('q').oninput=runSearch;$('q').onkeydown=e=>{if(e.key==='Enter')nextMatch()};
$('qNext').onclick=nextMatch;$('searchBtn').onclick=toggleSearch;$('qClose').onclick=toggleSearch;

/* ----- top bar: title, add menu, Mercury ----- */
// Save the title as you type.
$('title').oninput=()=>{settings.title=$('title').value;persistSoon()};
// Add button: toggle the Add menu (and close the 3-dot menu first).
$('addBtn').onclick=ev=>{ev.stopPropagation();menu.hidden=true;$('addMenu').hidden=!$('addMenu').hidden};
// Address of the Mercury notes app. Saved on this device only.
const MERC_KEY='spaila-mercury-url';
// leave: go to another page. Blocks javascript: addresses for safety, and saves first so nothing is lost.
function leave(u){if(/^\s*javascript:/i.test(u)){toast('That address is not allowed');return}commit();persist();location.href=u}
// setMercuryAddr: ask for the Mercury address and save it. If go is true, open it right after saving.
function setMercuryAddr(go){
  ask('Mercury address','Web address or file path of Mercury. Saved on this device only.','https://… or ../mercury/index.html',localStorage.getItem(MERC_KEY)||'',v=>{
    if(!v)return;                                   // empty = nothing to save
    try{localStorage.setItem(MERC_KEY,v)}catch(_){}
    if(go)leave(v);else toast('Mercury address saved');
  });
}
// Menu > Mercury: open the saved address (asks for it the first time).
$('mMercury').onclick=()=>{closeMenu();const u=localStorage.getItem(MERC_KEY);u?leave(u):setMercuryAddr(true)};
// Menu > address: change the saved address without leaving the page.
$('mAddr').onclick=()=>{closeMenu();setMercuryAddr(false)};

/* ---- import notes from the notes app (matched by note id, so no duplicates) ---- */
// parseNotes: accept a list of notes or {notes:[...]}, keep only valid notes, and throw an error if the format is wrong.
function parseNotes(text){
  const d=JSON.parse(text),arr=Array.isArray(d)?d:(d&&Array.isArray(d.notes)?d.notes:null);
  if(!arr)throw new Error('bad');
  return arr.filter(n=>n&&n.id!=null&&(typeof n.title==='string'||typeof n.description==='string')).map(n=>({
    id:String(n.id),title:String(n.title||''),category:String(n.category||'Thought'),description:String(n.description||'')}));
}
// localNotes: read notes saved by the notes app on this same device (key 'notes'). Empty list if there are none.
function localNotes(){try{return parseNotes(localStorage.getItem('notes'))}catch(_){return[]}}
// importNotes: add new notes as cards in a grid right of the existing cards, and update cards whose note changed.
// Notes are matched by id, so nothing is duplicated.
function importNotes(list){
  const ids=new Set(list.map(n=>n.id));let added=0,updated=0,same=0;
  // fresh = notes that don't have a card yet.
  const fresh=list.filter(n=>!cards.some(c=>c.noteId===n.id));
  // Where to start placing new cards: right of all existing cards, or top-left of the screen if the canvas is empty.
  let x0,y0;
  if(cards.length){x0=Math.max(...cards.map(c=>c.x+c.w))+80;y0=Math.min(...cards.map(c=>c.y))}
  else{const wp=toWorld({x:30,y:30});x0=wp.x;y0=wp.y}
  // For each note: update its card if it exists, otherwise make a new card (4 per row).
  list.forEach(n=>{
    const c=cards.find(k=>k.noteId===n.id);
    if(c){
      if(c.title!==n.title||c.body!==n.description||c.kind!==n.category){
        c.title=n.title;c.body=n.description;c.kind=n.category;paintCard(c);markCard(c.id);updated++;
      }else same++;
    }else{
      const i=fresh.indexOf(n),nc={id:uid(),noteId:n.id,x:snapV(x0+(i%4)*248),y:snapV(y0+Math.floor(i/4)*220),w:218,
        kind:n.category,type:'note',status:'todo',link:null,title:n.title,body:n.description,color:'#0a1f4c'};
      cards.push(nc);makeCard(nc);added++;
    }
  });
  // gone = cards whose note was deleted in the notes app. We keep the cards and just tell the user.
  const gone=cards.filter(c=>c.noteId&&!ids.has(c.noteId)).length;
  $('empty').hidden=cards.length>0;commit();if(added)fit(true);
  toast(`${added} new, ${updated} updated, ${same} unchanged`+(gone?` · ${gone} no longer in notes app`:''));
}
// runNotesImport: close the import box and import, or warn if the list is empty.
function runNotesImport(list){
  if(!list.length){toast('No notes found there');return}
  $('impBox').hidden=true;importNotes(list);
}
// Import-box buttons: use notes saved on this device, paste JSON, or choose a file.
$('mNotes').onclick=()=>{closeMenu();$('impText').value='';$('impLocal').hidden=!localNotes().length;$('impBox').hidden=false};
$('impCancel').onclick=()=>{$('impBox').hidden=true};
$('impLocal').onclick=()=>runNotesImport(localNotes());
$('impGo').onclick=()=>{try{runNotesImport(parseNotes($('impText').value))}catch(_){toast('That is not valid notes JSON')}};
$('impFile').onclick=()=>$('notesFileIn').click();
$('notesFileIn').onchange=ev=>{
  const f=ev.target.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{try{runNotesImport(parseNotes(r.result))}catch(_){toast('That file is not valid notes JSON')}};
  r.readAsText(f);ev.target.value='';
};
// Clear canvas: remove everything. It is still undoable.
$('mClear').onclick=()=>{closeMenu();cards=[];edges=[];rebuild();commit();toast('Canvas cleared — tap Undo to bring it back')};

// Keyboard shortcuts (desktop): Ctrl+Z undo, Ctrl+Y redo, Delete removes the selection, Esc deselects, + and - zoom.
// Ignored while typing in a box.
window.addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA/.test(e.target.tagName))return;
  const k=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();e.shiftKey?doRedo():doUndo()}
  else if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();doRedo()}
  else if(k==='delete'||k==='backspace'){deleteSelected()}
  else if(k==='escape'){select(null)}
  else if(k==='+'||k==='='){zoomButton(1.3)}else if(k==='-'){zoomButton(1/1.3)}
});
// Save when the app goes into the background or closes, so nothing is lost.
document.addEventListener('visibilitychange',()=>{if(document.hidden){commit();persist()}});
window.addEventListener('pagehide',()=>{commit();persist()});

/* =====================================================================
   9. START
   ===================================================================== */
// init: runs once when the app opens. Load the saved data (or the starter cards), draw everything and restore the last pan / zoom.
(function init(){
  let d=null,saved=null;
  try{const raw=localStorage.getItem(STORE)||localStorage.getItem(OLD_STORE);if(raw){saved=JSON.parse(raw);if(saved&&saved.cards)d=saved}}catch(_){}
  if(d&&d.settings)settings={...settings,...d.settings};
  // normalize() cleans the data, so old or broken saves can't crash anything.
  const data=normalize(d||SEED);cards=data.cards;edges=data.edges;
  hydrate();$('title').value=settings.title||'Spailã Canvas';rebuild();paintMenu();
  // Remember this state as the starting point for undo.
  last=snapshot();updateUndoUI();
  // Restore the saved view if it looks valid, otherwise zoom to fit all cards.
  const v=d&&d.view;
  if(v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.s)){view={x:v.x,y:v.y,s:clamp(v.s,MIN_S,MAX_S)};applyView()}
  else fit(false);
})();
})();
