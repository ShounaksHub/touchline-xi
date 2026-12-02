import {FORMATIONS,getTeam,getPlayer} from './data.js';

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const lerp=(a,b,p)=>a+(b-a)*p;
const settings={ctx:null,lastSize:null};

export function playerPositions(match, side, time=0) {
  // If match has authoritative spatial playerStates from continuous simulation, use them!
  if (match.playerStates && match.playerStates[side] && match.playerStates[side].length > 0) {
    return match.playerStates[side].map((p, i) => {
      const idleX = Math.sin(time / 1200 + i * 4.2 + (match.minute || 0) * 0.6) * 0.5;
      const idleY = Math.cos(time / 1500 + i * 3.4 + (match.minute || 0) * 0.5) * 0.5;
      return {
        x: clamp(p.x + (i === 0 ? 0 : idleX), 2, 98),
        y: clamp(p.y + (i === 0 ? 0 : idleY), 2, 98),
        role: p.role,
        id: p.id
      };
    });
  }

  const positions=FORMATIONS[match.formations[side]] ?? FORMATIONS['4-3-3'];
  const attack=match.possession===side;
  const tactics=match.tactics[side];
  const width=0.73+(tactics.width/100)*0.46;
  const ball=match.ball;
  const direction=side==='home'?1:-1;
  const drift=(ball.x-50)*0.2 + (attack?5:-3)*direction;
  return positions.map(([role,x,y],i)=>{
    let xx=side==='home'?x:100-x;
    let yy=50+(y-50)*width;
    if(i!==0){
      xx=clamp(xx+drift+(Math.sin(time/1170+i*4.2+match.minute*.6)*.8),5,95);
      yy=clamp(yy+(ball.y-50)*.09+Math.cos(time/1510+i*3.4+match.minute*.5)*.85,5,95);
    }
    return {x:xx,y:yy,role,id:match.lineups[side][i]};
  });
}

function roundedRect(ctx,x,y,w,h,r){if(ctx.roundRect){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}else{ctx.beginPath();ctx.rect(x,y,w,h);}}
function setText(ctx,fill,font,align='center'){ctx.fillStyle=fill;ctx.font=font;ctx.textAlign=align;ctx.textBaseline='middle';}

function kitInk(hex) {
  const safe = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex : '#1d3f72';
  const channels = safe.slice(1).match(/../g).map(pair => {
    const value = parseInt(pair, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = channels[0]*0.2126 + channels[1]*0.7152 + channels[2]*0.0722;
  return luminance > 0.179 ? '#000' : '#fff';
}

function colorDistance(a,b){
  const parse=value=>/^#[0-9a-f]{6}$/i.test(value||'')?[1,3,5].map(index=>parseInt(value.slice(index,index+2),16)):[0,0,0];
  const aa=parse(a),bb=parse(b);
  return Math.hypot(aa[0]-bb[0],aa[1]-bb[1],aa[2]-bb[2]);
}

export function renderPitch(canvas,match,t=0) {
  if(!canvas||!match)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  // Render at device pixel ratio when possible; keep world coordinates stable.
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const scale=Math.min(window.devicePixelRatio||1,2);
  const wPx=Math.max(1,Math.round(rect.width*scale)),hPx=Math.max(1,Math.round(rect.height*scale));
  if(canvas.width!==wPx||canvas.height!==hPx){canvas.width=wPx;canvas.height=hPx;}
  const W=rect.width,H=rect.height;
  const field={x:W*.058,y:H*.078,w:W*.884,h:H*.844};
  const actions=Array.isArray(match.visualActions)?match.visualActions:[];
  const camera=canvas._camera??={x:50,y:50,zoom:1,lastT:t};
  const latestAction=actions.at(-1);
  const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const dynamicCamera=match.cameraMode!=='fixed'&&!reducedMotion&&match.phase!=='PRE_MATCH';
  const targetZoom=dynamicCamera?(latestAction?.type==='shot'?1.13:latestAction?.type==='through'?1.07:1):1;
  const targetX=dynamicCamera&&latestAction?.to?.x!=null?clamp(latestAction.to.x,28,72):50;
  const targetY=dynamicCamera&&latestAction?.to?.y!=null?clamp(latestAction.to.y,32,68):50;
  const cameraDt=Math.min(50,Math.max(1,t-(camera.lastT||t)));
  const cameraBlend=1-Math.exp(-cameraDt*.0045);
  camera.x=lerp(camera.x,targetX,cameraBlend);camera.y=lerp(camera.y,targetY,cameraBlend);camera.zoom=lerp(camera.zoom,targetZoom,cameraBlend);camera.lastT=t;
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,W,H);
  const grad=ctx.createLinearGradient(0,0,W,H);grad.addColorStop(0,'#122e22');grad.addColorStop(1,'#0d241d');
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  // Stadium perimeter and hand-tuned crop.
  ctx.fillStyle='#1b4532';ctx.fillRect(16,17,W-32,H-34);
  const {x,y,w,h}=field;
  ctx.save();
  if(camera.zoom>1.001){
    const focusX=x+w*camera.x/100,focusY=y+h*camera.y/100;
    ctx.translate(W/2,H/2);ctx.scale(camera.zoom,camera.zoom);ctx.translate(-focusX,-focusY);
  }
  ctx.save();
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  const turf=ctx.createLinearGradient(x,y,x+w*.3,y+h);
  turf.addColorStop(0,'#193f32');turf.addColorStop(.28,'#316449');turf.addColorStop(1,'#244f39');
  ctx.fillStyle=turf;ctx.fillRect(x,y,w,h);
  for(let i=0;i<12;i++){ctx.fillStyle=i%2===0?'rgba(144,195,135,.050)':'rgba(0,0,0,.065)';ctx.fillRect(x+i*w/12,y,w/12,h);}
  // A slight broadcast grain texture, seeded by integer pixel grid, no randomness.
  for(let i=0;i<300;i++){
    const px=x+((i*317.71)%w),py=y+((i*137.93)%h);
    ctx.fillStyle=i%3===0?'rgba(196,230,167,.13)':'rgba(8,38,25,.18)';ctx.fillRect(px,py,2.2,1);
  }
  ctx.restore();
  const line='rgba(209,239,207,.60)';ctx.strokeStyle=line;ctx.lineWidth=Math.max(1,W/850);
  ctx.strokeRect(x+1,y+1,w-2,h-2);
  ctx.beginPath();ctx.moveTo(x+w/2,y);ctx.lineTo(x+w/2,y+h);ctx.stroke();
  ctx.beginPath();ctx.ellipse(x+w/2,y+h/2,h*.144,h*.144,0,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#d5ebd0';ctx.beginPath();ctx.arc(x+w/2,y+h/2,2,0,Math.PI*2);ctx.fill();
  // 18-yard boxes and six-yard boxes, both sides.
  ctx.strokeRect(x,y+h*.205,w*.155,h*.59);ctx.strokeRect(x+w*.845,y+h*.205,w*.155,h*.59);
  ctx.strokeRect(x,y+h*.34,w*.055,h*.32);ctx.strokeRect(x+w*.945,y+h*.34,w*.055,h*.32);
  ctx.fillStyle=line;ctx.beginPath();ctx.arc(x+w*.11,y+h*.5,1.6,0,Math.PI*2);ctx.arc(x+w*.89,y+h*.5,1.6,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(x+w*.11,y+h*.5,h*.145,-Math.PI*.29,Math.PI*.29);ctx.stroke();
  ctx.beginPath();ctx.arc(x+w*.89,y+h*.5,h*.145,Math.PI*.71,Math.PI*1.29);ctx.stroke();
  // Small goal nets.
  for(const right of [false,true]) {
    const gx=right?x+w:x;
    const nx=right?gx+Math.max(7,W*.012):gx-Math.max(7,W*.012);
    ctx.fillStyle='rgba(255,255,255,.05)';ctx.fillRect(Math.min(gx,nx),y+h*.445,Math.abs(gx-nx),h*.11);
    ctx.fillStyle='rgba(4,17,14,.3)';ctx.fillRect(Math.min(gx,nx)+1,y+h*.555,Math.abs(gx-nx),3);
    ctx.strokeStyle='rgba(232,248,221,.72)';ctx.lineWidth=1;
    ctx.strokeRect(Math.min(gx,nx),y+h*.445,Math.abs(gx-nx),h*.11);
    ctx.strokeStyle='rgba(232,248,221,.42)';
    ctx.beginPath();
    for(let i=1;i<3;i++){const xx=gx+(nx-gx)*i/3;ctx.moveTo(xx,y+h*.445);ctx.lineTo(xx,y+h*.555);}
    ctx.stroke();
    for(let i=1;i<4;i++){const yy=y+h*(.445+i*.11/4);ctx.beginPath();ctx.moveTo(gx,yy);ctx.lineTo(nx,yy);ctx.stroke();}
  }
  const toPixel=(pos)=>({x:x+(pos.x/100)*w,y:y+(pos.y/100)*h});
  const homeTeam=getTeam(match.homeId),awayTeam=getTeam(match.awayId);
  const homeKit=homeTeam?.primary||'#d8ff69';
  const awayPreferred=awayTeam?.secondary||awayTeam?.primary||'#b7d8ff';
  const awayKitColor=colorDistance(homeKit,awayPreferred)<92?(kitInk(homeKit)==='#fff'?'#f2d26b':'#173f78'):awayPreferred;
  const home=playerPositions(match,'home',t),away=playerPositions(match,'away',t);

  // Initialize or update persistent 60 FPS smooth visual interpolation state on the canvas
  if (!canvas._vis) {
    canvas._vis = {
      lastT: t,
      seed: match.seed,
      ball: { x: (match.ball?.x ?? 50) / 100 * w + x, y: (match.ball?.y ?? 50) / 100 * h + y, trail: [] },
      players: new Map(),
      actionKey: '',
      actionStartedAt: t
    };
  }
  const vis = canvas._vis;
  if (vis.seed !== match.seed || (match.minute === 0 && match.phase === 'PRE_MATCH')) {
    vis.seed = match.seed;
    vis.ball.x = (match.ball?.x ?? 50) / 100 * w + x;
    vis.ball.y = (match.ball?.y ?? 50) / 100 * h + y;
    vis.ball.trail = [];
    vis.players.clear();
  }

  const dt = vis.lastT ? Math.min(48, Math.max(1, t - vis.lastT)) : 16;
  vis.lastT = t;

  const spd = Math.max(1, Math.min(5, match.speed || 1));
  const playerBlend = 1 - Math.exp(-dt * 0.009 * spd);
  const ballBlend = 1 - Math.exp(-dt * 0.016 * spd);

  // Replay the action path emitted by the simulation engine. One simulated
  // minute can contain a chain of passes, a through-ball and a shot.
  const actionKey=`${match.minute}:${actions.map(action=>`${action.type}-${action.fromId||''}-${action.toId||''}-${action.outcome||''}`).join('|')}`;
  if(vis.actionKey!==actionKey){vis.actionKey=actionKey;vis.actionStartedAt=t;vis.ball.trail=[];}
  let actionBall=null,activeAction=null;
  if(actions.length){
    const sequenceMs=Math.max(420,Math.min(820,760/spd));
    const slot=sequenceMs/actions.length;
    const elapsed=Math.max(0,t-vis.actionStartedAt);
    const actionIndex=Math.min(actions.length-1,Math.floor(elapsed/slot));
    if(elapsed<sequenceMs){
      activeAction=actions[actionIndex];
      const raw=clamp((elapsed-actionIndex*slot)/slot,0,1);
      const eased=1-Math.pow(1-raw,3);
      const from=toPixel(activeAction.from),to=toPixel(activeAction.to);
      actionBall={x:lerp(from.x,to.x,eased),y:lerp(from.y,to.y,eased)};
      if(activeAction.type==='shot') actionBall.y-=Math.sin(Math.PI*raw)*Math.max(6,H*.018);
    }
  }
  const ballTarget = actionBall || toPixel(match.ball);
  const travelBlend=actionBall?Math.min(1,ballBlend*2.8):ballBlend;
  vis.ball.x = lerp(vis.ball.x, ballTarget.x, travelBlend);
  vis.ball.y = lerp(vis.ball.y, ballTarget.y, travelBlend);

  // Motion trail when ball is traveling fast
  const ballDist = Math.hypot(ballTarget.x - vis.ball.x, ballTarget.y - vis.ball.y);
  if (ballDist > 2.5) {
    vis.ball.trail.push({ x: vis.ball.x, y: vis.ball.y });
    if (vis.ball.trail.length > 5) vis.ball.trail.shift();
  } else if (vis.ball.trail.length > 0) {
    vis.ball.trail.shift();
  }

  const teams=[{name:'home',players:home,team:homeTeam},{name:'away',players:away,team:awayTeam}];
  const carrierId = match.ballState?.carrierId;
  const actionPlayers=new Set(activeAction?[activeAction.fromId,activeAction.toId].filter(Boolean):[]);
  const activeSide = match.possession || 'home';

  // Draw subtle passing channels between nearest players, dynamically anchored to the moving ball
  if(match.minute > 0){
    const playing = teams.find(q => q.name === activeSide) || teams[0];
    const nearest = playing.players.slice(1).map(p => ({ p, dist: (p.x - match.ball.x)**2 + (p.y - match.ball.y)**2 })).sort((a,b) => a.dist - b.dist).slice(0, 3);
    ctx.strokeStyle = 'rgba(211,255,173,.18)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 7]);
    nearest.slice(1).forEach(({p}) => {
      const pt = toPixel(p);
      ctx.beginPath();
      ctx.moveTo(vis.ball.x, vis.ball.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    });
    ctx.setLineDash([]);
  }

  for(const {name,players,team} of teams){
    const awayKit=name==='away';
    const kitColor=awayKit?awayKitColor:homeKit;
    const ink=kitInk(kitColor);
    const active = name === activeSide;
    players.forEach((p,i)=>{
      const pl=getPlayer(team,p.id);if(!pl)return;
      const targetPt = toPixel(p);

      // Smooth visual interpolation for each player node
      const pKey = `${name}-${p.id}`;
      let vp = vis.players.get(pKey);
      if (!vp) {
        vp = { x: targetPt.x, y: targetPt.y, angle:name==='home'?0:Math.PI };
        vis.players.set(pKey, vp);
      } else {
        const dx=targetPt.x-vp.x,dy=targetPt.y-vp.y;
        if(Math.hypot(dx,dy)>.25) vp.angle=Math.atan2(dy,dx);
        vp.x = lerp(vp.x, targetPt.x, playerBlend);
        vp.y = lerp(vp.y, targetPt.y, playerBlend);
      }
      const pt = { x: vp.x, y: vp.y };
      const r = clamp(W*.014,8,14.2);

      ctx.save();ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(pt.x,pt.y+r*.72,r*.95,r*.36,0,0,Math.PI*2);ctx.fill();ctx.restore();
      ctx.save();ctx.shadowColor='rgba(0,0,0,.39)';ctx.shadowBlur=9;ctx.shadowOffsetY=3;
      ctx.fillStyle=kitColor;ctx.strokeStyle=ink;ctx.lineWidth=2;
      if(awayKit) roundedRect(ctx,pt.x-r,pt.y-r,r*2,r*2,r*.28);
      else {ctx.beginPath();ctx.arc(pt.x,pt.y,r,0,Math.PI*2);}
      ctx.fill();ctx.stroke();
      ctx.shadowBlur=0;ctx.shadowOffsetY=0;
      ctx.fillStyle=ink;ctx.beginPath();
      ctx.arc(pt.x+Math.cos(vp.angle)*r*.68,pt.y+Math.sin(vp.angle)*r*.68,Math.max(1.5,r*.15),0,Math.PI*2);ctx.fill();

      // Active ball carrier indicator
      const isCarrier = (active && (carrierId ? p.id === carrierId : (i === 9 || i === 1)));
      if(isCarrier && match.minute > 0){
        const pulse = 1.0 + Math.sin(t / 200) * 0.18;
        ctx.strokeStyle='rgba(237,255,188,.95)';
        ctx.lineWidth=2.0;
        ctx.beginPath();
        ctx.arc(pt.x,pt.y,r + 4.5 * pulse,0,Math.PI*2);
        ctx.stroke();
      }
      setText(ctx,ink,`800 ${Math.max(8,Math.round(r*.96))}px Arial`);ctx.fillText(String(pl.number),pt.x,pt.y+.5);
      
      // Mini stamina bar below player marker
      if (match.stamina && match.stamina[p.id] !== undefined) {
        const stam = match.stamina[p.id];
        const barW = r * 1.5;
        const barH = 2.2;
        const barX = pt.x - barW / 2;
        const barY = pt.y + r + 2.5;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = stam > 65 ? '#55efc4' : stam > 40 ? '#fdcb6e' : '#ff7675';
        ctx.fillRect(barX, barY, Math.max(1, barW * (stam / 100)), barH);
      }

      // Yellow/Red Card Discipline Badge
      const cardCount = match.bookings?.[name]?.[p.id] || 0;
      if (cardCount > 0) {
        const cardW = 5, cardH = 7.5;
        const cardX = pt.x + r - 3;
        const cardY = pt.y - r - 2;
        ctx.fillStyle = cardCount >= 2 ? '#ff3838' : '#ffd32a';
        ctx.strokeStyle = '#1e272e';
        ctx.lineWidth = 1;
        ctx.fillRect(cardX, cardY, cardW, cardH);
        ctx.strokeRect(cardX, cardY, cardW, cardH);
      }

      if(W>620 && (i===0||isCarrier||actionPlayers.has(p.id))){
        const parts=(pl.name||'').trim().split(/\s+/);
        const label=(parts[parts.length-1]||pl.role||'').toUpperCase();
        setText(ctx,'rgba(236,249,222,.77)',`700 ${Math.max(7,W*.008)}px Arial`);
        ctx.fillText(label,pt.x,pt.y+r+11);
      }
      ctx.restore();
    });
  }

  // Draw ball motion trail
  if (vis.ball.trail.length > 1) {
    for (let ti = 0; ti < vis.ball.trail.length - 1; ti++) {
      const alpha = ((ti + 1) / (vis.ball.trail.length + 1)) * 0.40;
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = Math.max(1.5, W * 0.0035);
      ctx.beginPath();
      ctx.moveTo(vis.ball.trail[ti].x, vis.ball.trail[ti].y);
      ctx.lineTo(vis.ball.trail[ti + 1].x, vis.ball.trail[ti + 1].y);
      ctx.stroke();
    }
  }

  // Draw smooth glowing white ball
  const b = { x: vis.ball.x, y: vis.ball.y };
  ctx.save();
  ctx.shadowColor = 'rgba(255,255,255,.9)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(b.x, b.y, Math.max(3.5, W * 0.0054), 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#15261e';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
  // Edge scales.
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='rgba(236,255,224,.37)';ctx.font=`700 ${Math.max(8,W*.010)}px Arial`;
  ctx.fillText('HOME  →',x+w*.16,y-13);ctx.fillText('←  AWAY',x+w*.84,y-13);
  ctx.restore();
}
