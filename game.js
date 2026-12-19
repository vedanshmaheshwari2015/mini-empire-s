(() => {
  const lobby = document.querySelector('#lobby');
  const battle = document.querySelector('#battle');
  const canvas = document.querySelector('#battle-map');
  const ctx = canvas.getContext('2d');
  const state = { wood: 120, food: 80, people: 3, cap: 8, army: 0, camp: 100, wins: 0, day: 1, mode: null, buildings: [], captured: false, started: 0, elapsed: 0 };
  const specs = { House: { wood: 35, food: 0, cap: 4 }, Farm: { wood: 45, food: 0 }, Barracks: { wood: 70, food: 25 } };
  const resources = [
    { type: 'tree', x: 110, y: 125, uses: 3 }, { type: 'tree', x: 223, y: 95, uses: 3 }, { type: 'tree', x: 93, y: 330, uses: 3 }, { type: 'tree', x: 348, y: 130, uses: 3 }, { type: 'tree', x: 295, y: 535, uses: 3 }, { type: 'tree', x: 458, y: 100, uses: 3 }, { type: 'tree', x: 580, y: 525, uses: 3 },
    { type: 'berry', x: 194, y: 226, uses: 4 }, { type: 'berry', x: 383, y: 303, uses: 4 }, { type: 'berry', x: 462, y: 473, uses: 4 }, { type: 'berry', x: 95, y: 490, uses: 4 }
  ];
  let hover = { x: -100, y: -100 };

  function say(text) { const toast = document.querySelector('#toast'); if (toast) toast.textContent = text; }
  function update() {
    document.querySelector('#wood').textContent = state.wood;
    document.querySelector('#food').textContent = state.food;
    document.querySelector('#people').textContent = `${state.people} / ${state.cap}`;
    document.querySelector('#army').textContent = state.army;
    document.querySelector('#camp-hp').textContent = `${state.camp} / 100`;
    document.querySelector('#health-bar').style.width = `${state.camp}%`;
    document.querySelector('#wins').textContent = state.wins;
  }
  function openDialog(title, html) {
    document.querySelector('#dialog-title').textContent = title;
    document.querySelector('#dialog-content').innerHTML = html;
    document.querySelector('#dialog').classList.remove('hidden');
  }
  function closeDialog() { document.querySelector('#dialog').classList.add('hidden'); }
  document.querySelector('#dialog-close').addEventListener('click', closeDialog);
  document.querySelector('#dialog-ok').addEventListener('click', closeDialog);
  document.querySelector('#dialog').addEventListener('click', e => { if (e.target.id === 'dialog') closeDialog(); });

  document.querySelector('#queue-button').addEventListener('click', () => {
    lobby.classList.add('hidden'); battle.classList.remove('hidden');
    state.started = Date.now(); say('Welcome to Greenvale. Gather supplies to begin.'); update(); draw();
  });
  document.querySelector('#back-lobby').addEventListener('click', () => { battle.classList.add('hidden'); lobby.classList.remove('hidden'); state.mode = null; });
  document.querySelector('#leave-button').addEventListener('click', () => { battle.classList.add('hidden'); lobby.classList.remove('hidden'); });
  document.querySelector('#change-mode').addEventListener('click', () => {
    openDialog('Choose your game mode', '<p>Start a realm-building match. Gather resources, grow your village, and lead an army to capture the enemy camp.</p><div class="mode-choice"><button class="active">KINGDOMS</button><button>DUEL</button><button>CO-OP</button></div>');
    document.querySelectorAll('.mode-choice button').forEach(btn => btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-choice button').forEach(item => item.classList.remove('active'));
      btn.classList.add('active'); document.querySelector('#mode-name').textContent = btn.textContent;
    }));
  });
  document.querySelector('.add-player').addEventListener('click', () => openDialog('Party invite', '<p>Your party is ready for another kingdom leader. Multiplayer invites can be connected when you add a game server.</p>'));
  document.querySelectorAll('.main-nav [data-tab]').forEach(btn => btn.addEventListener('click', () => {
    if (btn.dataset.tab === 'PLAY') return;
    openDialog(btn.dataset.tab[0] + btn.dataset.tab.slice(1).toLowerCase(), '<p>This menu is part of the lobby preview. The playable kingdom-building match is available from the PLAY tab.</p>');
  }));
  document.querySelectorAll('.subnav button').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.subnav button').forEach(item => item.classList.remove('chosen'));
    btn.classList.add('chosen');
    const descriptions = { LOBBY: 'Pick your mode and queue into a kingdom match.', RANKS: 'Win matches to climb the kingdom ranks.', LEADERBOARD: 'The greatest kingdom leaders will appear here.', CUSTOM: 'Invite friends to your own custom match.', SERVERS: 'Choose a realm to play in.', TUTORIAL: 'Gather wood and berries. Build a house, farm, and barracks. Recruit soldiers, then capture the bandit camp.' };
    if (btn.dataset.subtab === 'TUTORIAL') openDialog('How to play', '<ol><li>Click trees for wood and berry bushes for food.</li><li>Select a building and place it on the map.</li><li>Houses grow your population cap. Farms make food.</li><li>Build a barracks and recruit soldiers.</li><li>Attack the camp with groups of two soldiers.</li></ol>');
    else openDialog(btn.dataset.subtab[0] + btn.dataset.subtab.slice(1).toLowerCase(), `<p>${descriptions[btn.dataset.subtab]}</p>`);
  }));
  document.querySelectorAll('.quick-links button').forEach(btn => btn.addEventListener('click', () => {
    const content = { MISSIONS: '<ul><li>Gather 100 wood</li><li>Build your first farm</li><li>Train 4 soldiers</li><li>Capture the bandit camp</li></ul>', REWARDS: '<p>Complete missions and win battles to earn gems and kingdom banners.</p>', CODES: '<p>There are no active codes in this preview. Codes can be added to the game when online services are connected.</p>' };
    openDialog(btn.dataset.panel[0] + btn.dataset.panel.slice(1).toLowerCase(), content[btn.dataset.panel]);
  }));

  // Canvas map artwork
  function poly(points, color) { ctx.fillStyle = color; ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fill(); }
  function ellipse(x, y, rx, ry, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
  function text(s, x, y, color = '#fff', size = 11, weight = '700') { ctx.fillStyle = color; ctx.font = `${weight} ${size}px Inter, Arial`; ctx.textAlign = 'center'; ctx.fillText(s, x, y); }
  function drawTree(n) {
    ellipse(n.x, n.y + 18, 20, 8, '#648052'); ctx.fillStyle = '#795b39'; ctx.fillRect(n.x - 4, n.y - 1, 8, 25);
    ellipse(n.x, n.y - 9, 19, 21, '#45633e'); ellipse(n.x - 12, n.y - 11, 13, 15, '#527849'); ellipse(n.x + 11, n.y - 13, 12, 14, '#608852');
    if (Math.hypot(hover.x - n.x, hover.y - n.y) < 34) { ctx.fillStyle = '#20291ddd'; ctx.fillRect(n.x - 27, n.y - 46, 54, 17); text('+20 WOOD', n.x, n.y - 34, '#e4d4a9', 8); }
  }
  function drawBerry(n) {
    ellipse(n.x, n.y + 9, 22, 10, '#56774b');
    [[-11,1],[0,-7],[11,0],[3,7]].forEach(([x,y]) => ellipse(n.x+x,n.y+y,4,4,'#c95c56'));
    if (Math.hypot(hover.x - n.x, hover.y - n.y) < 34) { ctx.fillStyle = '#20291ddd'; ctx.fillRect(n.x - 27, n.y - 39, 54, 17); text('+15 FOOD', n.x, n.y - 27, '#f0c99c', 8); }
  }
  function building(b) {
    ellipse(b.x, b.y + 18, 30, 9, '#26332566');
    if (b.type === 'House') {
      ctx.fillStyle = '#dbc28e'; ctx.fillRect(b.x - 19, b.y - 5, 38, 26); poly([[b.x-24,b.y-5],[b.x,b.y-27],[b.x+24,b.y-5]],'#965a42');
      ctx.fillStyle = '#563e30'; ctx.fillRect(b.x-4,b.y+7,9,14); ctx.fillStyle='#f4dea8';ctx.fillRect(b.x-14,b.y+1,7,7);ctx.fillRect(b.x+8,b.y+1,7,7);
    } else if (b.type === 'Farm') {
      ctx.fillStyle='#b89c65';ctx.fillRect(b.x-28,b.y-9,56,30); for(let i=-2;i<=2;i++){ctx.strokeStyle='#788447';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(b.x+i*10,b.y-6);ctx.lineTo(b.x+i*10,b.y+18);ctx.stroke();}
    } else {
      ctx.fillStyle='#aa9cbe';ctx.fillRect(b.x-24,b.y-5,48,27);poly([[b.x-29,b.y-5],[b.x-18,b.y-25],[b.x+18,b.y-25],[b.x+29,b.y-5]],'#5c4e72');ctx.fillStyle='#524363';ctx.fillRect(b.x-5,b.y+7,11,15);
    }
  }
  function drawMap() {
    const grad = ctx.createLinearGradient(0,0,0,640); grad.addColorStop(0,'#8ea96d');grad.addColorStop(.48,'#9db878');grad.addColorStop(1,'#718c5b');ctx.fillStyle=grad;ctx.fillRect(0,0,1000,640);
    for(let i=0;i<26;i++){const x=(i*193+30)%1000,y=(i*137+22)%640;ellipse(x,y,45+(i%3)*13,21+(i%4)*5,i%2?'#abc18455':'#63875228');}
    // path crossing the valley
    ctx.strokeStyle='#c9b27e';ctx.lineWidth=40;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(420,415);ctx.bezierCurveTo(530,362,557,280,655,304);ctx.bezierCurveTo(735,323,772,302,845,309);ctx.stroke();ctx.strokeStyle='#e0cb98';ctx.lineWidth=26;ctx.stroke();
    // river and old stone crossing
    ctx.strokeStyle='#668f9a';ctx.lineWidth=25;ctx.beginPath();ctx.moveTo(40,262);ctx.bezierCurveTo(200,276,224,233,342,263);ctx.bezierCurveTo(430,287,478,258,555,273);ctx.stroke();ctx.strokeStyle='#8fb2ad';ctx.lineWidth=9;ctx.stroke();
    for(let x=0;x<1000;x+=50){for(let y=0;y<640;y+=50){ctx.strokeStyle='#263e2420';ctx.lineWidth=1;ctx.strokeRect(x,y,50,50);}}
    resources.forEach(n=>{if(n.uses<=0)return;n.type==='tree'?drawTree(n):drawBerry(n);});
    // enemy camp
    const ex=845,ey=300;ellipse(ex,ey+32,65,19,'#28302588');
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.save();ctx.translate(ex+Math.cos(a)*45,ey+Math.sin(a)*25);ctx.rotate(a);ctx.fillStyle='#70503a';ctx.fillRect(-4,-20,8,40);ctx.restore();}
    poly([[ex-35,ey+22],[ex-27,ey-14],[ex,ey-31],[ex+28,ey-12],[ex+36,ey+22]],state.camp===0?'#758f63':'#a45449');ctx.fillStyle='#70463a';ctx.fillRect(ex-7,ey+2,14,20);ctx.fillStyle='#503b31';ctx.fillRect(ex+23,ey-64,4,53);poly([[ex+27,ey-63],[ex+48,ey-54],[ex+27,ey-44]],'#d4705e');text(state.camp===0?'CAPTURED':'BANDIT CAMP',ex,ey+48,'#fff',9);
    // player hall and little soldiers
    ellipse(478,395,52,15,'#26332566');ctx.fillStyle='#d5c496';ctx.fillRect(448,354,60,40);poly([[440,355],[478,326],[516,355]],'#735b3e');ctx.fillStyle='#ad493a';ctx.fillRect(474,369,9,25);text('GREENVALE',478,415,'#f6efd6',9);
    for(let i=0;i<Math.min(state.army,15);i++){const a=i*2.4,r=53+(i%2)*12,x=478+Math.cos(a)*r,y=379+Math.sin(a)*r;ellipse(x,y,4,5,'#324b38');ellipse(x,y-6,3,3,'#d4b18b');}
    state.buildings.forEach(building);
    if(state.mode){ctx.globalAlpha=.68;ctx.fillStyle='#f5e2a3';ctx.beginPath();ctx.arc(hover.x,hover.y,20,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();}
  }
  function draw() { if (battle.classList.contains('hidden')) return; drawMap(); requestAnimationFrame(draw); }
  function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*1000/r.width,y:(e.clientY-r.top)*640/r.height};}
  canvas.addEventListener('pointermove',e=>hover=point(e));
  canvas.addEventListener('pointerleave',()=>hover={x:-100,y:-100});
  canvas.addEventListener('click',e=>{
    const p=point(e);
    if(state.mode){
      const spec=specs[state.mode];
      if(p.x<25||p.x>975||p.y<30||p.y>610||Math.hypot(p.x-478,p.y-379)<60||Math.hypot(p.x-845,p.y-300)<72||state.buildings.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<54)){say('That spot is blocked. Choose an open place on the map.');return;}
      if(state.wood<spec.wood||state.food<spec.food){say(`You need ${spec.wood} wood${spec.food?' and '+spec.food+' food':''} to build a ${state.mode}.`);return;}
      state.wood-=spec.wood;state.food-=spec.food;state.buildings.push({type:state.mode,x:p.x,y:p.y});if(spec.cap)state.cap+=spec.cap;
      say(`${state.mode} built. Your kingdom is growing.`);state.mode=null;document.querySelectorAll('.build-option').forEach(x=>x.classList.remove('selected'));document.querySelector('#map-instruction').textContent='Click a resource to gather, or choose a building';update();return;
    }
    const node=resources.find(n=>n.uses>0&&Math.hypot(n.x-p.x,n.y-p.y)<27);
    if(node){if(node.type==='tree'){state.wood+=20;node.uses--;say('Gathered 20 wood from the tree.');}else{state.food+=15;node.uses--;say('Gathered 15 food from the berry patch.');}if(!node.uses)setTimeout(()=>node.uses=node.type==='tree'?3:4,10000);update();return;}
    if(Math.hypot(p.x-845,p.y-300)<65)attackCamp();
  });
  document.querySelectorAll('.build-option').forEach(btn=>btn.addEventListener('click',()=>{
    const name=btn.dataset.build;
    state.mode=state.mode===name?null:name;
    document.querySelectorAll('.build-option').forEach(item=>item.classList.toggle('selected',item===btn&&state.mode));
    document.querySelector('#map-instruction').textContent=state.mode?`PLACING ${name.toUpperCase()} · CLICK AN OPEN SPOT`:'Choose an action below, then click the map';
    if(state.mode)say(`Place your ${name.toLowerCase()} on an open spot on the map.`);
  }));
  document.querySelector('#recruit').addEventListener('click',()=>{
    if(!state.buildings.some(b=>b.type==='Barracks')){say('Build a barracks first to train soldiers.');return;}
    if(state.people>=state.cap){say('No room for new people. Build a house to raise your population cap.');return;}
    if(state.wood<8||state.food<15){say('Recruiting costs 8 wood and 15 food.');return;}
    state.wood-=8;state.food-=15;state.people++;state.army++;say('A new soldier has joined your army.');update();
  });
  function attackCamp(){
    if(state.camp<=0){say('The bandit camp is captured. Your kingdom won!');return;}
    if(state.army<2){say('You need two soldiers. Build a barracks and recruit your army.');return;}
    state.army-=2;state.camp=Math.max(0,state.camp-20);
    if(state.camp===0){state.captured=true;state.wins++;state.wood+=100;state.food+=100;say('VICTORY! The camp is yours. +100 wood and +100 food.');document.querySelector('#leave-button').disabled=false;}
    else say(`Your army hit the enemy camp. ${state.camp} health remains.`);
    update();
  }
  document.querySelector('#attack').addEventListener('click',attackCamp);

  // Farms feed the village. A healthy, fed village slowly grows.
  setInterval(()=>{
    if(battle.classList.contains('hidden'))return;
    state.day++;state.food=Math.max(0,state.food-Math.max(1,Math.ceil(state.people/5)));
    state.food+=state.buildings.filter(b=>b.type==='Farm').length*10;
    if(state.food>=35&&state.people<state.cap){state.people++;say('A new villager joined your kingdom.');}
    if(state.food===0&&state.people>1){state.people--;say('Your people need food. Gather berries or build a farm.');}
    update();
  },8000);
  setInterval(()=>{if(state.started){state.elapsed+=1;const mins=Math.floor(state.elapsed/60);document.querySelector('#battle-clock').textContent=`DAY ${state.day} · ${String(mins).padStart(2,'0')}:${String(state.elapsed%60).padStart(2,'0')}`;document.querySelector('#playtime').textContent=`${(state.elapsed/3600).toFixed(1)}h`; }},1000);
  update();
})();
