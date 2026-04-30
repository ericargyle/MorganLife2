const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hint = document.getElementById('hint');
const dialogue = document.getElementById('dialogue');
const dialogueText = document.getElementById('dialogueText');
const dialogueButtons = document.getElementById('dialogueButtons');

const houses = [
  { x: 90, y: 220, w: 150, h: 110, body: '#d88a5a', roof: '#9f4f2e', door: '#4d2c1f', name: 'Mina' },
  { x: 300, y: 220, w: 150, h: 110, body: '#69b8de', roof: '#3e6f92', door: '#2d3c4a', name: 'Tori' },
  { x: 510, y: 220, w: 150, h: 110, body: '#b46adf', roof: '#6e3e99', door: '#4b2c61', name: 'Jun' },
];

const residents = [
  { name: 'Mina', x: 140, y: 420, mood: 'happy', line: 'Hey! Click me.' },
  { name: 'Tori', x: 400, y: 420, mood: 'sad', line: 'Could use some company.' },
  { name: 'Jun', x: 640, y: 420, mood: 'excited', line: 'Let us hang out!' },
];

let W = 0, H = 0, dpr = 1;
let player = { x: 60, y: 460, vx: 0, vy: 0, r: 16, carry: null };
let state = 'town';
let currentHouse = null;
let dragging = null;
let keys = {};
let activeResident = null;

function resize(){
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  W = canvas.width; H = canvas.height;
}

function sx(x){ return x * (W / 720); }
function sy(y){ return y * (H / 540); }
function circle(x,y,r,c){ ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }
function rect(x,y,w,h,c){ ctx.fillStyle=c; ctx.fillRect(x,y,w,h); }
function door(h){ return { x: sx(h.x + h.w/2 - 12), y: sy(h.y + h.h - 20), w: sx(24), h: sy(20) }; }
function insideDoor(p, h){ const d = door(h); return p.x > d.x && p.x < d.x + d.w && p.y > d.y && p.y < d.y + d.h; }

function drawMii(x,y,skin,shirt){
  circle(x, y-22*dpr, 14*dpr, skin);
  rect(x-12*dpr, y-8*dpr, 24*dpr, 34*dpr, shirt);
  rect(x-8*dpr, y+26*dpr, 6*dpr, 14*dpr, '#333');
  rect(x+2*dpr, y+26*dpr, 6*dpr, 14*dpr, '#333');
}

function drawTown(){
  rect(0,0,W,H,'#87c8ff');
  rect(0,sy(300),W,H-sy(300),'#84bf63');
  rect(0,sy(292),W,sy(12),'#d8c39a');
  rect(0,0,sy(20),sy(20),'#ffe650');

  houses.forEach((h)=>{
    const x = sx(h.x), y = sy(h.y), w = sx(h.w), hh = sy(h.h);
    rect(x,y,w,hh,h.body);
    ctx.fillStyle = h.roof;
    ctx.beginPath();
    ctx.moveTo(x - sx(10), y + sy(6));
    ctx.lineTo(x + w/2, y - sy(34));
    ctx.lineTo(x + w + sx(10), y + sy(6));
    ctx.closePath();
    ctx.fill();
    const d = door(h);
    rect(d.x,d.y,d.w,d.h,h.door);
    rect(x+sx(18), y+sy(20), sx(18), sy(18), '#fff8d8');
    rect(x+w-sx(36), y+sy(20), sx(18), sy(18), '#fff8d8');
  });

  residents.forEach((m, i) => drawMii(sx(m.x), sy(m.y), i===0?'#f1c48f':'#f0c48a', i===1?'#8d62d6':'#2f66ff'));
  drawMii(player.x * dpr, player.y * dpr, '#ffe0b8', '#2f66ff');
}

function drawHouse(){
  const h = houses[currentHouse];
  rect(0,0,W,H,'#dff2ff');
  rect(0,sy(350),W,H-sy(350),'#e3c894');
  rect(sx(50),sy(280),sx(220),sy(60),'#b57a66');
  rect(sx(320),sy(220),sx(220),sy(120),'#f0e1c1');
  rect(sx(550),sy(300),sx(120),sy(32),'#6a4b3a');
  circle(sx(610), sy(180), 32*dpr, '#ffe47a');
  drawMii(player.x * dpr, player.y * dpr, '#ffe0b8', '#2f66ff');
}

function openDialogue(mii){
  activeResident = mii;
  dialogueText.textContent = `${mii.name}: ${mii.line}`;
  dialogueButtons.innerHTML = '';
  [['Hi','Hi!'],['What’s up?','Just taking it easy.'],['Bye','See ya.']].forEach(([label,response])=>{
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => { dialogueText.textContent = `You: ${response}`; setTimeout(() => dialogue.classList.add('hidden'), 700); };
    dialogueButtons.appendChild(b);
  });
  dialogue.classList.remove('hidden');
}

function step(){
  let dx = 0, dy = 0;
  if (keys.KeyA || keys.ArrowLeft) dx -= 1;
  if (keys.KeyD || keys.ArrowRight) dx += 1;
  if (keys.KeyW || keys.ArrowUp) dy -= 1;
  if (keys.KeyS || keys.ArrowDown) dy += 1;
  const len = Math.hypot(dx,dy) || 1;
  const speed = 2.6 * dpr;
  player.x += (dx/len) * speed;
  player.y += (dy/len) * speed;
  player.x = Math.max(20*dpr, Math.min(W-20*dpr, player.x));
  player.y = Math.max(180*dpr, Math.min(H-20*dpr, player.y));
}

function loop(){
  resize();
  step();

  if (state === 'town') {
    drawTown();
    for (let i = 0; i < houses.length; i++) {
      if (insideDoor({x: player.x, y: player.y}, houses[i])) {
        currentHouse = i;
        state = 'house';
        player.y = 430 * dpr;
        break;
      }
    }
    activeResident = residents.find(r => Math.hypot(player.x - sx(r.x), player.y - sy(r.y)) < 50*dpr) || null;
    hint.textContent = activeResident ? `Click ${activeResident.name} to talk.` : 'Walk to a door to enter a house.';
  } else {
    drawHouse();
    const h = houses[currentHouse];
    const d = door(h);
    if (player.x > d.x && player.x < d.x + d.w && player.y > d.y && player.y < d.y + d.h) {
      state = 'town';
      player.x = 70 * dpr;
      player.y = 460 * dpr;
    }
    hint.textContent = 'Walk back out the door to return to town.';
  }

  requestAnimationFrame(loop);
}

canvas.addEventListener('click', (e) => {
  if (state !== 'town') return;
  const mx = e.clientX * dpr, my = e.clientY * dpr;
  const clicked = residents.find(r => Math.hypot(mx - sx(r.x), my - sy(r.y)) < 40*dpr);
  if (clicked) openDialogue(clicked);
});

document.addEventListener('keydown', e => keys[e.code] = true);
document.addEventListener('keyup', e => keys[e.code] = false);
window.addEventListener('resize', resize);
resize();
loop();
