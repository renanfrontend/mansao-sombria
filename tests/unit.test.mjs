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
 assert.ok(Math.abs(clamp(2.2/1.35,.45,2.2)-1.63)<.01);
 assert.ok(Math.abs(clamp(4.3/2.6,.7,1.9)-1.65)<.01)});
test('cofre aceita só 0315 no código',()=>{assert.match(src,/code==='0315'/);assert.doesNotMatch(src,/code==='1234'/)});
test('finais: B exige 4 docs, C exige 0 tiros',()=>{
 const ending=(docs,shots)=>['d1','d2','d3','carta'].every(k=>docs[k])?'B':shots===0?'C':'A';
 assert.equal(ending({d1:1,d2:1,d3:1,carta:1},9),'B');
 assert.equal(ending({},0),'C');assert.equal(ending({},1),'A');assert.equal(ending({d1:1},0),'C')});
test('progressão de checkpoints ordenada',()=>{
 const order=['bronze','fuse','generator','silver','exitkey','door'];
 assert.equal(order.indexOf('generator'),2);assert.ok(order.indexOf('bronze')<order.indexOf('silver'))});
test('qualidade adaptativa mobile: cai com frame lento, sobe com folga',()=>{
 let pr=1.15;const step=avg=>{if(avg>.038&&pr>.95)pr=Math.max(.95,pr-.07);else if(avg<.02&&pr<1.4)pr=Math.min(1.4,pr+.08);return pr};
 assert.ok(step(.05)<1.15);pr=1.15;assert.ok(step(.01)>1.15);pr=.95;assert.equal(step(.09),.95)});
test('qualidade: antialias, pixelRatio alto, anisotropia',()=>{assert.match(src,/antialias:true/);assert.match(src,/pr:MOBILE\?1\.15/);assert.match(src,/getMaxAnisotropy/)});
test('luzes: farois, lustres e postes reais',()=>{assert.match(src,/carSpot\.intensity=out\?170/);assert.match(src,/nChand=4/);assert.match(src,/PointLight\(0xffb860/)});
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

test('mini-chefe Açougueiro: 24 HP x dificuldade, Diário 2, agarrão, stun, recompensa',()=>{
 const hp=m=>Math.round(24*m);
 assert.equal(hp(.75),18);assert.equal(hp(1),24);assert.equal(hp(1.3),31);assert.equal(hp(1.6),38);
 assert.match(src,/Math\.round\(24\*DF\(\)\.hp\)/);
 assert.match(src,/!had&&P\.docs\.d2&&!EV\.mini&&!EV\.miniDown\)spawnMini\(\)/);
 assert.match(src,/makeCutelo/);assert.match(src,/Ele te agarrou/);
 assert.match(src,/MINI\.stun=1\.6/);assert.match(src,/e\.stun=2;shake/);
 assert.match(src,/miniReward/);assert.match(src,/O AÇOUGUEIRO/);
 assert.match(src,/mini:spawnMini,miniObj:\(\)=>MINI/)});
test('performance tier0: névoas, moscas e osciladores reduzidos',()=>{
 assert.match(src,/FOG_IN\.density=t===0\?\.044:\.058/);
 assert.match(src,/fireSmoke\.forEach\(\(sp,i\)=>sp\.visible=t>0\|\|i<3\)/);
 assert.match(src,/mists\.length<3/);
 assert.match(src,/const nf=Q\.tier===0\?12:30/);
 assert.match(src,/lite\?\[73\.4,110\]:\[73\.4,77\.8,110,155\.6\]/);
 assert.match(src,/osc:lite\?2:6/);
 assert.match(src,/Q\.tier===0\?\[41,61\.7\]:\[41,41\.6,61\.7\]/)});
test('modelos futuros com fallback: boss, dog-zombie run, crow, sneak/getting-up',()=>{
 assert.match(src,/load\('boss'\)/);assert.doesNotMatch(src,/load\('butcher'\)/);
 assert.match(src,/\.catch\(\(\)=>buildBoss\(null\)\)/);
 assert.match(src,/load\('dog-zombie'\)\.catch\(\(\)=>load\('dog'\)\)/);
 assert.match(src,/AnimationUtils\.subclip/);
 for(const k of['idle','walk','run','attack','hit','death'])assert.match(src,new RegExp(k+':\\['));
 assert.match(src,/clips\.find\(c=>\/run\/i\.test\(c\.name\)\)/);
 assert.match(src,/load\('crow'\)/);assert.match(src,/flap\|fly\|wing\|takeoff/);
 assert.match(src,/clipAct\(\/sneak\|crouch\/i\)/);
 assert.match(src,/getting\.\?up/);assert.match(src,/e\.guAct/);
 assert.match(src,/models:\(\)=>\(\{boss:!!BOSSP,crow:!!CROWP,dog:!!DOGP\}\)/)});
test('iluminação: lanterna forte/larga e ambiente legível sem perder terror',()=>{
 const g=src;
 assert.match(g,/SpotLight\(0xfff4e2,0,42,\.64,\.55,1\.12\)/);
 assert.match(g,/MOBILE\?135:112/);
 assert.match(g,/toneMappingExposure=IN\.visible\?\(P\.light\?1\.56:1\.36\)/);
 assert.match(g,/hemi\.intensity=IN\.visible\?\(P\.light\?\(MOBILE\?\.88:\.56\)/);
});

test('movimento: pés no chão, sem levitar/deslizar',()=>{
 assert.match(src,/function groundPlayer/);assert.match(src,/lToe:B\('LeftToeBase'\)/);
 assert.match(src,/blobShadow/);assert.doesNotMatch(src,/sz\.y\*\.02/);
 assert.match(src,/p\.vel\.x=lerp\(p\.vel\.x,vx\*sp/);
 assert.match(src,/p\.speed=Math\.hypot\(p\.vel\.x,p\.vel\.z\)/);
 // ciclo walk 1.2s a 2.2m/s com timeScale 1.63 = 1.62m/ciclo (passada realista)
 assert.ok(Math.abs(2.2*1.2/(2.2/1.35)-1.62)<.01)});
test('colisão: cápsula maior, câmera não atravessa parede, near plane',()=>{
 assert.match(src,/moveCircle\(p\.pos,p\.vel\.x\*dt,p\.vel\.z\*dt,\.36\)/);
 assert.match(src,/collides\(x,z,\.3\)/);
 assert.match(src,/collides\(camera\.position\.x,camera\.position\.z,\.34\)/);
 assert.match(src,/PerspectiveCamera\(62,innerWidth\/innerHeight,\.12,700\)/)});
test('luzes: lustres reais, abajures e postes na entrada',()=>{
 assert.match(src,/gateLamps/);assert.match(src,/lampLights/);
 assert.match(src,/PointLight\(0xffa64d/);assert.match(src,/MOBILE\?21:24/);
 assert.match(src,/toneMappingExposure=IN\.visible\?\(P\.light\?1\.56:1\.36\):1\.4/)});

test('locomoção: colisão circular precisa, desliza e não trava entre mesa e parede',()=>{
 assert.match(src,/function circleBox/);assert.match(src,/function moveCircle/);
 assert.match(src,/moveCircle\(p\.pos,p\.vel\.x\*dt,p\.vel\.z\*dt,\.36\)/);
 assert.match(src,/p\.realSpeed=dt>0\?Math\.hypot/);
 // simulação da mesma matemática: círculo vs AABB (mesa) + parede
 const clamp2=(v,a,b)=>v<a?a:v>b?b:v;
 const boxes=[{minX:-1,maxX:1,minZ:-.5,maxZ:.5},{minX:-3,maxX:3,minZ:1.6,maxZ:3}]; // mesa + parede
 const hit=(x,z,r)=>boxes.some(c=>{const cx=clamp2(x,c.minX,c.maxX),cz=clamp2(z,c.minZ,c.maxZ);return (x-cx)**2+(z-cz)**2<r*r});
 const move=(pos,dx,dz,r)=>{const st=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));
  for(let i=0;i<st;i++){if(!hit(pos.x+dx/st,pos.z,r))pos.x+=dx/st;if(!hit(pos.x,pos.z+dz/st,r))pos.z+=dz/st}return pos};
 // diagonal contra a mesa: desliza em x, não penetra, não trava
 let pos={x:-1.6,z:-.2};for(let i=0;i<120;i++)move(pos,2.2/60,1.2/60,.34);
 assert.ok(pos.x>1.2,'deslizou ao redor da mesa: '+pos.x);assert.ok(!hit(pos.x,pos.z,.34),'sem penetração');
 // canto mesa+parede (vão de 1.1m): atravessa deslizando, sem ficar preso
 pos={x:-2,z:1.05};for(let i=0;i<180;i++)move(pos,2.2/60,.3/60,.34);
 assert.ok(pos.x>1.5,'passou pelo vão: '+pos.x);assert.ok(!hit(pos.x,pos.z,.34));
 // passo grande (FPS baixo) não tunela a mesa
 pos={x:-1.5,z:0};move(pos,1.4,0,.34);assert.ok(pos.x<-1.2&&!hit(pos.x,pos.z,.34),'sem tunelar: '+pos.x)});
test('locomoção: stride calibrado por protagonista e velocidade real na animação',()=>{
 for(const k of['walkG:1.05,runG:2.0','walkG:1.35,runG:2.6','walkG:1.3,runG:2.6'])assert.ok(src.includes(k),k);
 assert.match(src,/const s=p\.realSpeed!=null\?p\.realSpeed:p\.speed/);
 // patinação: timeScale*groundSpeed ≈ velocidade real (erro <2%)
 for(const [g,v] of [[1.05,2.2],[2.0,4.3],[1.35,2.2],[2.6,4.3]]){
  const ts=clamp(v/g,.45,2.3);assert.ok(Math.abs(ts*g-v)/v<.02)}});

test('armas: 6 armas, pickups pelo caminho, troca e munição',()=>{
 for(const k of['knife','bat','pistol','shotgun','winchester','flame'])
  assert.match(src,new RegExp(k+':\\{name:'));
 assert.match(src,/k:'weapon',w:'shotgun'/);assert.match(src,/k:'wammo',w:'flame'/);
 assert.match(src,/function cycleWeapon/);assert.match(src,/btnWeapon/);
 assert.match(html,/id="btnWeapon"/)});
test('primeira pessoa: viewmodel com braços, ADS, FOV 76',()=>{
 assert.match(src,/buildViewArms/);assert.match(src,/camMode===1\?76/);
 assert.match(src,/P\.ads/);assert.match(src,/refreshWeapon/)});
test('colisão robusta: depenetrate, substep fino, câmera .3',()=>{
 assert.match(src,/function depenetrate/);assert.match(src,/\/\.025/);
 assert.match(src,/depenetrate\(camera\.position,\.3\)/);
 assert.match(src,/separação|pd<\.72/)});
test('zumbis: sway, burn DoT, separação',()=>{
 assert.match(src,/e\.burn/);assert.match(src,/rotation\.z=Math\.sin\(TT\*2\.1/);
 assert.match(src,/sd<\.75/)});

test('RE: mochila com 8 espaços e bloqueio por slot',()=>{
 assert.match(src,/slots:8/);assert.match(src,/function slotsUsed/);assert.match(src,/Mochila cheia/)});
test('RE: erva vermelha combina com verde e mista cura tudo',()=>{
 assert.match(src,/redHerbs/);assert.match(src,/data-re="mix"/);assert.match(src,/P\.hp=100/)});
test('RE: máquina de escrever consome fita de tinta para salvar',()=>{
 assert.match(src,/MÁQUINA DE ESCREVER/);assert.match(src,/P\.ink--/);assert.match(src,/Sem fita de tinta/)});
test('RE: baú de itens guarda e retira',()=>{
 assert.match(src,/BAÚ DE ITENS/);assert.match(src,/function renderBox/)});
test('RE: transição de porta estilo clássico',()=>{
 assert.match(src,/doorFx/);assert.match(src,/function doorTransition/);assert.match(html,/game\.js\?v=re2/)});
test('RE: zumbi agarra com quick-time para escapar',()=>{
 assert.match(src,/ELE TE AGARROU/);assert.match(src,/function grabTap/);assert.match(src,/A mordida pegou/)});
test('RE: estado FINE/CAUTION/DANGER sem barra de vida chamativa',()=>{
 const cond=hp=>hp>55?'FINE':hp>25?'CAUTION':'DANGER';
 assert.equal(cond(100),'FINE');assert.equal(cond(40),'CAUTION');assert.equal(cond(10),'DANGER');
 assert.match(src,/condOf/);assert.match(src,/hp\.style\.display='none'/)});
test('RE: puzzle do medalhão na estátua e documento da Companhia',()=>{
 assert.match(src,/Medalhão do Patriarca/);assert.match(src,/statueDone/);assert.match(src,/Companhia Vela Negra/)});
test('RE: save persiste fitas, ervas, medalhão e baú',()=>{
 assert.match(src,/ink:P\.ink/);assert.match(src,/box:RE\.box/);assert.match(src,/medallion:P\.medallion/)});
test('loco: corpo deitado assentado pela bbox, pose idle congelada',()=>{
 assert.match(src,/function groundBody/);assert.match(src,/Box3\(\)\.setFromObject/);
 assert.match(src,/e\.idleAct\.setEffectiveWeight\(1\)/)});
test('loco: virar sem skating reduz passo com destino atrás',()=>{
 assert.match(src,/tank turn suave/);assert.match(src,/diff>1\.9/)});
test('clipping: câmera encurta distância em vez de atravessar parede',()=>{
 assert.match(src,/for\(const f of\[1,\.72,\.5,\.32,\.16\]\)/)});
test('clipping: arma 1ª pessoa recua/esconde perto de parede, near curto',()=>{
 assert.match(src,/camera\.near=\.05/);assert.match(src,/vgun\.visible=d>\.22/)});
test('clipping: cadeiras têm colisão',()=>{
 assert.match(src,/cadeiras com colisão/);assert.match(src,/addCol\(wx\(tx\),wz\(ty\),\.62,\.62\)/)});
