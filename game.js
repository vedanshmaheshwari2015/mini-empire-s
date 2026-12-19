(() => {
  const canvas = document.querySelector('#world');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const state = {
    wood: 120, food: 80, people: 3, cap: 8, army: 0, day: 1,
    buildings: [], mode: null, campHealth: 100, captured: false,
    resources: [
      { type: 'tree', x: 95, y: 120, amount: 3 }, { type: 'tree', x: 205, y: 90, amount: 3 },
      { type: 'tree', x: 105, y: 300, amount: 3 }, { type: 'tree', x: 310, y: 150, amount: 3 },
      { type: 'tree', x: 255, y: 460, amount: 3 }, { type: 'tree', x: 410, y: 90, amount: 3 },
      { type: 'berry', x: 180, y: 220, amount: 4 }, { type: 'berry', x: 360, y: 280, amount: 4 },
      { type: 'berry', x: 410, y: 450, amount: 4 }, { type: 'berry', x: 80, y: 470, amount: 4 }
    ],
    decor: Array.from({ length: 64 }, (_, i) => ({ x: (i * 137 + 41) % W, y: (i * 223 + 17) % H, s: 2 + (i % 4) }))
  };
  const specs = {
    House: { wood: 35, food: 0, color: '#e4bd80', cap: 4 },
    Farm: { wood: 45, food: 0, color: '#91ac5e' },
    Barracks: { wood: 70, food: 25, color: '#9882b2' }
  };
  const ui = {
    wood: document.querySelector('#wood'), food: document.querySelector('#food'), people: document.querySelector('#people'), army: document.querySelector('#army'),
    day: document.querySelector('#day-label'), notice: document.querySelector('#notice'), hint: document.querySelector('#map-hint'), objective: document.querySelector('#objective')
  };
  let mouse = { x: -100, y: -100 };

  function message(text) {
    ui.notice.innerHTML = `<span class="notice-spark">✦</span><span>${text}</span>`;
  }
  function updateUI() {
    ui.wood.textContent = state.wood;
    ui.food.textContent = state.food;
    ui.people.textContent = `${state.people} / ${state.cap}`;
    ui.army.textContent = state.army;
    ui.day.textContent = `Day ${state.day}`;
    if (state.captured) ui.objective.textContent = 'Enemy camp captured! Greenvale is growing.';
    else if (state.army >= 2) ui.objective.textContent = `Enemy camp · ${state.campHealth} health`;
    else if (!state.buildings.some(b => b.type === 'House')) ui.objective.textContent = 'Build a home for your people';
    else ui.objective.textContent = 'Grow your village and raise an army';
  }

  function drawGround() {
    ctx.fillStyle = '#b8d39a'; ctx.fillRect(0, 0, W, H);
    // Soft patches of meadow give the map a little texture.
    for (let i = 0; i < 14; i++) {
      const x = (i * 193 + 40) % W, y = (i * 127 + 25) % H;
      ctx.fillStyle = i % 2 ? '#c4dba6' : '#adcc91';
      ctx.beginPath(); ctx.ellipse(x, y, 53 + i % 3 * 11, 25 + i % 4 * 4, -.2, 0, Math.PI * 2); ctx.fill();
    }
    // A winding path connects the village to the nearby enemy territory.
    ctx.strokeStyle = '#dfd0a1'; ctx.lineWidth = 31; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(370, 310); ctx.bezierCurveTo(510, 360, 550, 250, 660, 295); ctx.bezierCurveTo(730, 325, 755, 300, 830, 310); ctx.stroke();
    ctx.strokeStyle = '#e8d9ad'; ctx.lineWidth = 20; ctx.stroke();
    state.decor.forEach((d, i) => {
      if ((d.x > 365 && d.x < 570 && d.y > 235 && d.y < 390) || (d.x > 780 && d.y > 235 && d.y < 390)) return;
      ctx.fillStyle = i % 2 ? '#8aac70' : '#a1bd7e'; ctx.globalAlpha = .45;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.s, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    });
    // Map edge and subtle grid.
    ctx.strokeStyle = '#688b5d22'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  }

  function drawTree(node) {
    ctx.fillStyle = '#567c4c'; ctx.beginPath(); ctx.ellipse(node.x, node.y + 14, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#775c3b'; ctx.fillRect(node.x - 4, node.y + 1, 8, 16);
    ctx.fillStyle = '#477c4d'; ctx.beginPath(); ctx.arc(node.x, node.y - 5, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d9056'; ctx.beginPath(); ctx.arc(node.x - 9, node.y - 10, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#72a263'; ctx.beginPath(); ctx.arc(node.x + 8, node.y - 12, 10, 0, Math.PI * 2); ctx.fill();
    drawResourceLabel(node, 'WOOD');
  }
  function drawBerry(node) {
    ctx.fillStyle = '#61915a'; ctx.beginPath(); ctx.ellipse(node.x, node.y + 7, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
    for (const [dx, dy] of [[-9, 0], [0, -5], [9, 1], [2, 6]]) { ctx.fillStyle = '#c66a69'; ctx.beginPath(); ctx.arc(node.x + dx, node.y + dy, 4, 0, Math.PI * 2); ctx.fill(); }
    drawResourceLabel(node, 'FOOD');
  }
  function drawResourceLabel(node, label) {
    if (Math.hypot(mouse.x - node.x, mouse.y - node.y) > 34) return;
    ctx.font = 'bold 9px DM Sans, sans-serif'; const width = ctx.measureText(label).width + 14;
    ctx.fillStyle = '#ffffffed'; roundedRect(ctx, node.x - width / 2, node.y - 43, width, 18, 9); ctx.fill();
    ctx.fillStyle = '#58704f'; ctx.textAlign = 'center'; ctx.fillText(`+${label === 'WOOD' ? 20 : 15} ${label}`, node.x, node.y - 31);
  }
  function roundedRect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

  function drawHouse(b) {
    ctx.fillStyle = '#00000020'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 18, 29, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e6c68f'; ctx.fillRect(b.x - 21, b.y - 5, 42, 29);
    ctx.fillStyle = '#a95f4a'; ctx.beginPath(); ctx.moveTo(b.x - 27, b.y - 5); ctx.lineTo(b.x, b.y - 29); ctx.lineTo(b.x + 27, b.y - 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6f4f38'; ctx.fillRect(b.x - 5, b.y + 7, 10, 17);
    ctx.fillStyle = '#f6e0a8'; ctx.fillRect(b.x - 16, b.y + 2, 8, 8); ctx.fillRect(b.x + 8, b.y + 2, 8, 8);
  }
  function drawFarm(b) {
    ctx.fillStyle = '#00000018'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 16, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d5bd83'; ctx.fillRect(b.x - 29, b.y - 10, 58, 30);
    for (let i = -2; i <= 2; i++) { ctx.strokeStyle = '#74894a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x + i * 10, b.y - 8); ctx.lineTo(b.x + i * 10, b.y + 18); ctx.stroke(); }
    ctx.fillStyle = '#86a751'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(b.x + i * 10, b.y - 4, 3, 0, Math.PI * 2); ctx.fill(); }
  }
  function drawBarracks(b) {
    ctx.fillStyle = '#00000020'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 18, 32, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c5b7d6'; ctx.fillRect(b.x - 25, b.y - 5, 50, 30);
    ctx.fillStyle = '#735d8d'; ctx.beginPath(); ctx.moveTo(b.x - 30, b.y - 5); ctx.lineTo(b.x - 16, b.y - 24); ctx.lineTo(b.x + 21, b.y - 24); ctx.lineTo(b.x + 30, b.y - 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#614d72'; ctx.fillRect(b.x - 6, b.y + 7, 12, 18);
    ctx.fillStyle = '#eadfb8'; ctx.fillRect(b.x + 14, b.y - 18, 2, 11); ctx.fillStyle = '#be5951'; ctx.beginPath(); ctx.moveTo(b.x + 16, b.y - 18); ctx.lineTo(b.x + 29, b.y - 14); ctx.lineTo(b.x + 16, b.y - 9); ctx.fill();
  }
  function drawBuildings() { state.buildings.forEach(b => { if (b.type === 'House') drawHouse(b); if (b.type === 'Farm') drawFarm(b); if (b.type === 'Barracks') drawBarracks(b); }); }

  function drawTown() {
    // town hall
    ctx.fillStyle = '#00000020'; ctx.beginPath(); ctx.ellipse(500, 319, 42, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d5c39b'; ctx.fillRect(469, 278, 62, 41);
    ctx.fillStyle = '#806b4b'; ctx.beginPath(); ctx.moveTo(461, 279); ctx.lineTo(500, 249); ctx.lineTo(539, 279); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#af5144'; ctx.fillRect(496, 292, 9, 27);
    ctx.fillStyle = '#e6d8b4'; ctx.fillRect(476, 289, 10, 10); ctx.fillRect(514, 289, 10, 10);
    ctx.fillStyle = '#f3e8ce'; ctx.font = 'bold 9px DM Sans'; ctx.textAlign = 'center'; ctx.fillText('GREENVALE', 500, 340);
    const visible = Math.min(state.army, 14);
    for (let i = 0; i < visible; i++) {
      const angle = i * 2.4, radius = 43 + (i % 2) * 11, x = 500 + Math.cos(angle) * radius, y = 310 + Math.sin(angle) * radius;
      ctx.fillStyle = '#425f4a'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0bf8c'; ctx.beginPath(); ctx.arc(x, y - 5, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawCamp() {
    const x = 824, y = 303;
    ctx.fillStyle = '#00000024'; ctx.beginPath(); ctx.ellipse(x, y + 38, 63, 18, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.save(); ctx.translate(x + Math.cos(a) * 47, y + Math.sin(a) * 28); ctx.rotate(a); ctx.fillStyle = '#745440'; ctx.fillRect(-4, -19, 8, 40); ctx.restore(); }
    ctx.fillStyle = state.captured ? '#77956b' : '#a7564c'; ctx.beginPath(); ctx.moveTo(x - 34, y + 24); ctx.lineTo(x - 26, y - 15); ctx.lineTo(x, y - 31); ctx.lineTo(x + 28, y - 13); ctx.lineTo(x + 35, y + 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#75463c'; ctx.fillRect(x - 7, y + 1, 14, 24);
    ctx.fillStyle = '#513e36'; ctx.fillRect(x + 21, y - 64, 4, 54);
    ctx.fillStyle = state.captured ? '#86a972' : '#d56b5d'; ctx.beginPath(); ctx.moveTo(x + 25, y - 63); ctx.lineTo(x + 48, y - 53); ctx.lineTo(x + 25, y - 43); ctx.fill();
    ctx.textAlign = 'center'; ctx.font = 'bold 10px DM Sans'; ctx.fillStyle = '#fffdf4'; ctx.fillText(state.captured ? 'CAPTURED' : 'BANDIT CAMP', x, y + 53);
    if (!state.captured) {
      ctx.fillStyle = '#553d38'; roundedRect(ctx, x - 27, y + 60, 54, 5, 3); ctx.fill();
      ctx.fillStyle = '#d66d5b'; roundedRect(ctx, x - 27, y + 60, 54 * state.campHealth / 100, 5, 3); ctx.fill();
    }
  }

  function draw() {
    drawGround();
    state.resources.forEach(n => n.type === 'tree' ? drawTree(n) : drawBerry(n));
    drawCamp(); drawBuildings(); drawTown();
    if (state.mode) {
      const s = specs[state.mode], valid = state.wood >= s.wood && state.food >= s.food;
      ctx.globalAlpha = .66; ctx.fillStyle = valid ? s.color : '#be6359'; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 19, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 19, 0, Math.PI * 2); ctx.stroke();
    }
    requestAnimationFrame(draw);
  }

  function mapPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * W / rect.width, y: (event.clientY - rect.top) * H / rect.height };
  }
  function placeBuilding(type, point) {
    const spec = specs[type];
    if (point.x < 25 || point.y < 25 || point.x > W - 25 || point.y > H - 25 || Math.hypot(point.x - 500, point.y - 300) < 55 || Math.hypot(point.x - 824, point.y - 303) < 70) {
      message('Choose an open spot outside the town square and enemy camp.'); return;
    }
    if (state.buildings.some(b => Math.hypot(b.x - point.x, b.y - point.y) < 54)) { message('That spot is too close to another building.'); return; }
    if (state.wood < spec.wood || state.food < spec.food) { message(`You need ${spec.wood} wood${spec.food ? ` and ${spec.food} food` : ''} for a ${type.toLowerCase()}.`); return; }
    state.wood -= spec.wood; state.food -= spec.food;
    state.buildings.push({ type, x: point.x, y: point.y });
    if (spec.cap) state.cap += spec.cap;
    state.mode = null; document.querySelectorAll('.build-card').forEach(b => b.classList.remove('selected'));
    ui.hint.textContent = type === 'Farm' ? 'Farm planted · food arrives every 8 seconds' : `${type} added to your village`;
    message(`${type} built. Your kingdom is taking shape.`); updateUI();
  }

  canvas.addEventListener('pointermove', e => { mouse = mapPoint(e); });
  canvas.addEventListener('pointerleave', () => { mouse = { x: -100, y: -100 }; });
  canvas.addEventListener('click', e => {
    const p = mapPoint(e);
    if (state.mode) { placeBuilding(state.mode, p); return; }
    const node = state.resources.find(n => Math.hypot(n.x - p.x, n.y - p.y) < 29);
    if (node) {
      if (node.amount <= 0) { message('This spot is empty for now.'); return; }
      if (node.type === 'tree') { state.wood += 20; node.amount--; message('You gathered 20 wood.'); }
      else { state.food += 15; node.amount--; message('You gathered 15 food.'); }
      if (node.amount === 0) { setTimeout(() => { node.amount = node.type === 'tree' ? 3 : 4; }, 12000); }
      updateUI(); return;
    }
    if (Math.hypot(p.x - 824, p.y - 303) < 65) attackCamp();
  });

  document.querySelectorAll('.build-card').forEach(button => button.addEventListener('click', () => {
    const type = button.dataset.building;
    if (state.mode === type) { state.mode = null; button.classList.remove('selected'); ui.hint.textContent = 'Gather from trees and berries to get started'; return; }
    state.mode = type;
    document.querySelectorAll('.build-card').forEach(b => b.classList.toggle('selected', b === button));
    ui.hint.textContent = `Placing ${type.toLowerCase()} · click an open spot`;
    message(`Click an open spot on the map to place your ${type.toLowerCase()}.`);
  }));

  document.querySelector('#recruit-button').addEventListener('click', () => {
    if (!state.buildings.some(b => b.type === 'Barracks')) { message('Build a barracks before recruiting soldiers.'); return; }
    if (state.people >= state.cap) { message('Your homes are full. Build a house to grow your population cap.'); return; }
    if (state.wood < 8 || state.food < 15) { message('You need 8 wood and 15 food to recruit.'); return; }
    state.wood -= 8; state.food -= 15; state.people++; state.army++;
    message('A soldier has joined your army. Keep them fed for the journey ahead.'); updateUI();
  });
  function attackCamp() {
    if (state.captured) { message('The camp is yours. Your people celebrate the victory!'); return; }
    if (state.army < 2) { message('You need at least 2 soldiers. Build a barracks and recruit an army.'); return; }
    state.army -= 2; state.campHealth = Math.max(0, state.campHealth - 20);
    if (!state.campHealth) {
      state.captured = true; state.wood += 100; state.food += 100;
      message('Victory! You captured the bandit camp and claimed 100 wood and 100 food.');
    } else message(`Your soldiers struck the camp. ${state.campHealth} camp health remains.`);
    updateUI();
  }
  document.querySelector('#attack-button').addEventListener('click', attackCamp);
  document.querySelector('#help-button').addEventListener('click', () => document.querySelector('#help-modal').classList.remove('hidden'));
  document.querySelector('#close-help').addEventListener('click', () => document.querySelector('#help-modal').classList.add('hidden'));
  document.querySelector('#got-it').addEventListener('click', () => document.querySelector('#help-modal').classList.add('hidden'));
  document.querySelector('#help-modal').addEventListener('click', e => { if (e.target.id === 'help-modal') e.currentTarget.classList.add('hidden'); });
  document.querySelector('#reset-button').addEventListener('click', () => { if (confirm('Start a fresh kingdom? Your current progress will be lost.')) location.reload(); });

  // Farms produce food, while the village consumes some each day. A well-fed town grows slowly.
  setInterval(() => {
    state.day++;
    state.food = Math.max(0, state.food - Math.max(1, Math.ceil(state.people / 5)));
    state.food += state.buildings.filter(b => b.type === 'Farm').length * 10;
    if (state.food >= 35 && state.people < state.cap) { state.people++; message('Your village welcomed a new resident.'); }
    if (state.food === 0 && state.people > 1) { state.people--; message('Food is running low. Gather berries or build a farm.'); }
    updateUI();
  }, 8000);
  updateUI(); requestAnimationFrame(draw);
})();

