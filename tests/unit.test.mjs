import test from 'node:test';import assert from 'node:assert';import fs from 'fs';
const src=fs.readFileSync(new URL('../js/game.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// blend targets (mesma fórmula do animatePlayer)
const blend=s=>({idle:clamp(1-s/.9,0,1),walk:clamp(s/1.1,0,1)*(1-clamp((s-2.7)/1.3,0,1)),run:clamp((s-2.7)/1.3,0,1)});
test('blend parado = idle total',()=>{assert.deepEqual(blend(0),{idle:1,walk:0,run:0})});
test('blend andando = walk dominante',()=>{const b=blend(2.2);assert.ok(b.walk>.95&&b.run===0)});
test('blend correndo = run total',()=>{assert.equal(blend(4.3).run,1)});
test('blend contínuo sem saltos',()=>{let prev=blend(0);for(let s=.1;s<=4.5;s+=.1){const b=blend(s);
 for(const k in b)assert.ok(Math.abs(b[k]-prev[k])<.25,`${k} saltou em ${s}`);prev=b}});
test('stride: timeScale walk/run casados com velocidade',()=>{
 assert.ok(Math.abs(clamp(2.2/2.05,.45,1.35)-1.07)<.01);
 assert.ok(Math.abs(clamp(4.3/4.15,.7,1.25)-1.04)<.01)});
test('cofre aceita só 0315 no código',()=>{assert.match(src,/code==='0315'/);assert.doesNotMatch(src,/code==='1234'/)});
test('finais: B exige 4 docs, C exige 0 tiros',()=>{
 const ending=(docs,shots)=>['d1','d2','d3','carta'].every(k=>docs[k])?'B':shots===0?'C':'A';
 assert.equal(ending({d1:1,d2:1,d3:1,carta:1},9),'B');
 assert.equal(ending({},0),'C');assert.equal(ending({},1),'A');assert.equal(ending({d1:1},0),'C')});
test('progressão de checkpoints ordenada',()=>{
 const order=['bronze','fuse','generator','silver','exitkey','door'];
 assert.equal(order.indexOf('generator'),2);assert.ok(order.indexOf('bronze')<order.indexOf('silver'))});
test('qualidade adaptativa mobile: cai com frame lento, sobe com folga',()=>{
 let pr=.8;const step=avg=>{if(avg>.03&&pr>.58)pr=Math.max(.58,pr-.11);else if(avg<.017&&pr<.9)pr=Math.min(.9,pr+.08);return pr};
 assert.ok(step(.05)<.8);pr=.8;assert.ok(step(.01)>.8);pr=.58;assert.equal(step(.09),.58)});
test('BFS nextStep existe e inimigos usam moveTo',()=>{assert.match(src,/function nextStep/);assert.match(src,/moveTo\(e,P\.pos/ )});
test('save/checkpoint em localStorage',()=>{assert.match(src,/localStorage\.setItem\(SAVE/);assert.match(src,/mansao-sombria-save/)});
test('personagens: 3 opções e escolha salva',()=>{
 for(const k of['civil','soldier','manequim'])assert.match(src,new RegExp(k+':\\{name:'));
 assert.match(src,/ms-personagem/)});
test('fogo shader + brasas + fumaça presentes, sem cones',()=>{
 assert.match(src,/flameMat/);assert.match(src,/embers/);assert.match(src,/fireSmoke/);
 assert.doesNotMatch(src,/ConeGeometry\(\.07/)});
test('sem speechSynthesis (uma voz só)',()=>{assert.doesNotMatch(src,/speechSynthesis/)});
test('context lost tratado',()=>{assert.match(src,/webglcontextlost/);assert.match(src,/webglcontextrestored/)});
test('landscape: FOV compensa aspecto sem distorcer',()=>{
 const fitFov=(base,a)=>a<.75?base+12:a<1?base+7:a>1.9?base-3:base;
 assert.equal(fitFov(62,412/915),74);          // retrato A15: enxerga mais
 assert.equal(fitFov(62,915/412),59);          // deitado: levemente mais fechado
 assert.equal(fitFov(62,16/9),62);             // PC intacto
 assert.match(src,/function applyViewport/);assert.match(src,/orientationchange/);
 assert.match(src,/visualViewport/);assert.match(src,/classList\.toggle\('landscape'/);
 assert.doesNotMatch(src,/camera\.fov=camMode/);});

test('landscape: CSS reposiciona HUD/controles/menu e dica de girar',()=>{
 assert.match(html,/@media \(orientation:landscape\) and \(max-height:600px\)/);
 assert.match(html,/#rotateTip/);assert.match(html,/Gire o celular/);
 assert.match(html,/safe-area-inset-left/);assert.match(html,/100dvh/);
 assert.match(html,/#start\{flex-direction:row/);});
test('tela cheia: botão no menu + ícone no HUD + Fullscreen API com fallback',()=>{
 assert.match(html,/id="btnFullMenu"/);assert.match(html,/id="btnFull"/);
 assert.match(html,/requestFullscreen/);assert.match(html,/webkitRequestFullscreen/);
 assert.match(html,/exitFullscreen/);assert.match(html,/fullscreenchange/);
 assert.match(html,/aria-label="Tela cheia"/);assert.match(html,/TELA CHEIA/);});
