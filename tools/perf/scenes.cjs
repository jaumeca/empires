/**
 * Reproducible performance scenes (0.31.0, block 21). Each scene sets up a
 * known studio (same seed, same purchases), lets it run 1x for a few seconds
 * and records: frame time (mean, p95, worst), draw calls, triangles,
 * geometries, textures and JS heap. Same machine before/after = comparable.
 * In this container the GPU is software (SwiftShader): absolute numbers are
 * much slower than a real device; compare runs, not devices.
 * Usage: node tools/perf/scenes.cjs http://localhost:4173 [out.json] [--scenes=1,2]
 */
const { chromium } = require('../e2e/lib/browser.cjs');
const fs = require('fs');
const base = process.argv[2] || 'http://localhost:4173';
const outFile = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : null;
const only = (process.argv.find((a) => a.startsWith('--scenes=')) || '').slice(9).split(',').filter(Boolean).map(Number);

// Scene setups (run in the page). `n` employees, office size, decoration, collection.
const SCENES = [
  { id: 1, name: 'habitación vacía (fundador, sin proyecto)', people: 0, size: 'room', decor: 0, games: 0 },
  { id: 2, name: 'fundador trabajando en un juego', people: 0, size: 'room', decor: 0, games: 0, project: true },
  { id: 3, name: 'equipo de 3 en la habitación', people: 3, size: 'room', decor: 2, games: 0, project: true },
  { id: 4, name: 'estudio con 6 personas y decoración', people: 6, size: 'studio', decor: 10, games: 0, project: true },
  { id: 5, name: 'sede con 10 personas', people: 10, size: 'hq', decor: 10, games: 0, project: true },
  { id: 6, name: 'sede llena: 10 personas, mucha decoración', people: 10, size: 'hq', decor: 30, games: 0, project: true },
  { id: 7, name: 'sede con colección grande (20 juegos)', people: 10, size: 'hq', decor: 10, games: 20, project: true },
  { id: 8, name: 'sede con ventana abierta (catálogo)', people: 10, size: 'hq', decor: 10, games: 20, project: true, modal: 'products' },
  // 0.45.0 (A9): the representative load — people, the four pets, their toys, beds and bowls, decoration.
  { id: 9, name: 'sede con equipo, 4 mascotas y juguetes', people: 10, size: 'hq', decor: 10, games: 0, project: true, pets: true },
];
const PET_THINGS = ['pet_ball', 'pet_rope', 'pet_mouse', 'pet_yarn', 'pet_bed_small', 'pet_bed_large', 'pet_bed_cat', 'pet_bowl_food', 'pet_ball', 'pet_yarn'];
const DECOR = ['plant_tall', 'lamp_floor', 'sofa', 'whiteboard', 'coffee_machine', 'arcade', 'bookshelf', 'plant_small', 'rug_round', 'monstera', 'beanbag', 'side_table', 'book_stack', 'lamp_arc', 'water_cooler'];

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const results = [];
  for (const sc of SCENES.filter((x) => !only.length || only.includes(x.id))) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    // 0.39.0: EMPIRES_QUALITY=high|medium|low fixes the graphics quality (D-123); unset = the game's automatic choice.
    if (process.env.EMPIRES_QUALITY) await page.addInitScript((q) => { try { localStorage.setItem('empires.quality', q); } catch { /* ignore */ } }, process.env.EMPIRES_QUALITY);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/?fresh&debug&seed=201`);
    await page.waitForTimeout(1500);
    await page.click('#start-game');
    await page.waitForTimeout(500);
    const setup = await page.evaluate((sc) => {
      const E = window.__empires, g = E.game, s = g.state;
      g.dispatch({ type: 'tutorial', action: 'skip' }); E.unlockAll(); s.company.money = 5e6; E.ui.setSpeed(0);
      if (sc.size !== 'room') g.dispatch({ type: 'expand_office' });
      if (sc.size === 'hq') g.dispatch({ type: 'expand_office' });
      const fit = (id) => { for (let z = 0; z < s.office.d; z++) for (let x = 0; x < s.office.w; x++) for (const rot of [0, 1, 2, 3]) if (g.dispatch({ type: 'buy_item', defId: id, x, z, rot }).ok) return true; return false; };
      for (let i = 0; i < sc.people; i++) { fit('desk_basic'); s.hiring.candidates.push({ id: `H${i}`, name: `P${i}`, appearance: { skin: i % 5, hairStyle: i % 6, hairColor: i % 7, top: i % 4, topColor: i % 6, pantsColor: i % 4, accessory: i % 3 }, baseSkills: { tech: 5, design: 5, creativity: 5, management: 4 }, trait: 'sociable', salary: 400, expiresDay: 9999 }); g.dispatch({ type: 'hire', candidateId: `H${i}` }); }
      if (sc.pets) { for (const id of sc.petIds) g.dispatch({ type: 'adopt_pet', pet: id }); for (const it of sc.petThings) fit(it); }
      let placed = 0;
      for (let i = 0; i < sc.decor; i++) if (fit(sc.decorList[i % sc.decorList.length])) placed++;
      for (let i = 0; i < sc.games; i++) {
        g.dispatch({ type: 'start_project', name: `G${i}`, topicId: ['kart', 'pirates', 'cooking', 'robots'][i % 4], size: 'small', focus: 0.6, budget: 500, days: 21, price: 9.99 });
        for (let k = 0; k < 40000 && s.activeProjectId; k++) { const d = s.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.kind === 'deadline' ? 'release' : d.options[d.options.length - 1].id }); else g.tick(); }
      }
      if (sc.project) g.dispatch({ type: 'start_project', name: 'Medición', topicId: 'kart', size: 'medium', focus: 0.6, budget: 1000, days: 300, price: 9.99 });
      return { people: s.empirians.length, pets: (s.office.pets ?? []).length, items: s.office.items.length, released: s.projects.filter((p) => p.result).length, size: s.office.size ?? 'room' };
    }, { ...sc, decorList: DECOR, petIds: ['nico', 'lucky', 'bigotes', 'garfield'], petThings: PET_THINGS });
    // Close whatever opened, run 1x (decisions answered so the world keeps moving).
    for (let i = 0; i < 10 && (await page.isVisible('.backdrop')); i++) { if (await page.isVisible('.card .close')) await page.click('.card .close'); else await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
    await page.evaluate(() => { const E = window.__empires; E.ui.setSpeed(1); E.__auto = setInterval(() => { const g = E.game, d = g.state.pendingDecision; if (d) g.dispatch({ type: 'choose_option', decisionId: d.id, optionId: d.options[d.options.length - 1].id }); }, 100); });
    if (sc.modal === 'products') await page.evaluate(() => window.__empires.ui.showProducts());
    await page.waitForTimeout(2500); // warm-up (shaders, first frames)
    const m = await page.evaluate(() => new Promise((resolve) => {
      const ts = [];
      const t0 = performance.now();
      const loop = (t) => { ts.push(t); if (t - t0 < 5000) requestAnimationFrame(loop); else {
        const d = ts.slice(1).map((x, i) => x - ts[i]).sort((a, b) => a - b);
        const st = window.__empires.scene.stats();
        resolve({ frames: d.length, mean: d.reduce((a, b) => a + b, 0) / d.length, p95: d[Math.floor(d.length * 0.95)], worst: d[d.length - 1], calls: st.calls, triangles: st.triangles, geometries: st.geometries, textures: st.textures, heapMB: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null });
      } };
      requestAnimationFrame(loop);
    }));
    const r = { scene: sc.id, name: sc.name, ...setup, ...m, errors: errors.length };
    results.push(r);
    console.log(`${sc.id}. ${sc.name.padEnd(44)} people ${String(setup.people).padStart(2)} pets ${setup.pets} items ${String(setup.items).padStart(3)} games ${String(setup.released).padStart(2)} | frame ${m.mean.toFixed(1)} ms (p95 ${m.p95.toFixed(1)}, worst ${m.worst.toFixed(0)}) | calls ${m.calls} tris ${(m.triangles / 1000).toFixed(0)}k geo ${m.geometries} tex ${m.textures} | heap ${m.heapMB?.toFixed(0)} MB${errors.length ? ' | ERRORS ' + errors.join(' / ') : ''}`);
    await page.close();
  }
  if (outFile) fs.writeFileSync(outFile, JSON.stringify({ date: new Date().toISOString(), base, results }, null, 2));
  await browser.close();
})();
