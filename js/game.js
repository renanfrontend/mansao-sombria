/* Mansão Sombria 3D — motor do jogo (Three.js r160, sem build).
   Pilares: Silent Hill (névoa, rádio estático, vulto), Resident Evil (itens, portas, cofre, mapa, saves),
   Max Payne (noir, narração, câmera lenta), Alone in the Dark (mansão, ocultismo, câmera fixa).
   ?test = loop parado; testes dirigem por window.__dbg. */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const $=id=>document.getElementById(id),V3=THREE.Vector3,PI=Math.PI;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a);
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const angLerp=(a,b,t)=>a+((((b-a+PI)%(2*PI))+2*PI)%(2*PI)-PI)*t;
const TEST=/[?&]test\b/.test(location.search);
const MOBILE=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent);
const _v=new V3(),_v2=new V3(),_v3=new V3(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion();
const SAVE='mansao-sombria-save';

/* ================= Render + pós-processamento ================= */
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:MOBILE?'default':'high-performance',failIfMajorPerformanceCaveat:false});
renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
renderer.shadowMap.enabled=!MOBILE;renderer.shadowMap.type=MOBILE?THREE.BasicShadowMap:THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x020306);
const FOG_IN=new THREE.FogExp2(0x05070b,.058),FOG_OUT=new THREE.FogExp2(0x0b1018,.016);scene.fog=FOG_OUT;
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.12,700);scene.add(camera);
if(!MOBILE)scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;
const IN=new THREE.Group(),OUT=new THREE.Group();scene.add(IN,OUT);
const composer=MOBILE?null:new EffectComposer(renderer,new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:4}));
let bloom=null,grade=null;
if(composer){composer.addPass(new RenderPass(scene,camera));
bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.62,.5,.86);composer.addPass(bloom);
grade=new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},sat:{value:.82},ca:{value:1},grain:{value:.055},vig:{value:1.25},warm:{value:0},con:{value:1},red:{value:0},split:{value:0},rb:{value:0}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float t,sat,ca,grain,vig,warm,con,red,split,rb;varying vec2 v;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*.02*ca;
  vec3 c=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);
  if(rb>.01){vec3 a=c;for(int i=1;i<6;i++)a+=texture2D(tDiffuse,.5+d*(1.-float(i)*.014*rb)).rgb;c=a/6.;}
  float l=dot(c,vec3(.2126,.7152,.0722));float k=clamp((c.r-max(c.g,c.b))*4.-.12,0.,1.)*red;c=mix(vec3(l),c,max(sat,k));c=mix(c,vec3(l*1.25,l*.95,l*.62),warm);
  c*=mix(vec3(1.),mix(vec3(.84,.92,1.1),vec3(1.12,.98,.8),smoothstep(.04,.5,l)),split);c=max((c-.14)*con+.14,0.);
  c*=clamp(1.-r*vig,0.,1.);c+=(h(v*vec2(1213.,1717.)+fract(t))-.5)*grain*(.3+sqrt(max(l,0.)));
  gl_FragColor=vec4(max(c,0.),1.);}`});
composer.addPass(grade);composer.addPass(new OutputPass())}
/* Landscape/portrait: FOV vertical compensa o aspecto (retrato enxerga mais, deitado não distorce) */
let baseFov=62;
const fitFov=(base,aspect)=>aspect<.75?base+12:aspect<1?base+7:aspect>1.9?base-3:base;
function applyFov(){camera.fov=fitFov(baseFov,camera.aspect);camera.updateProjectionMatrix()}
function applyViewport(){camera.aspect=innerWidth/innerHeight;renderer.setSize(innerWidth,innerHeight);
 if(composer)composer.setSize(innerWidth,innerHeight);applyFov();
 document.body.classList.toggle('landscape',innerWidth>innerHeight);
 document.body.classList.toggle('portrait',innerWidth<=innerHeight)}
addEventListener('resize',applyViewport);
addEventListener('orientationchange',()=>{input.x=input.y=0;const st=$('stick');if(st)st.style.transform='';
 setTimeout(applyViewport,60);setTimeout(applyViewport,350)});
if(window.visualViewport)visualViewport.addEventListener('resize',applyViewport);
applyViewport();

/* ================= Texturas e materiais ================= */
const TL=new THREE.TextureLoader(),TX={};
function tex(f,rx=1,ry=1,color=true){let e=TX[f];if(!e){e=TX[f]={c:[]};e.b=TL.load('assets/tex/'+f,()=>e.c.forEach(t=>t.needsUpdate=true))}
 const t=e.b.clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
 t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),MOBILE?4:8);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;e.c.push(t);if(e.b.image)t.needsUpdate=true;return t}
function canvasTex(w,h,fn,rx=1,ry=1){const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;return t}
const std=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.85,envMapIntensity:.3},o));
const MAT={dark:std({color:0x2a1a10,roughness:.8}),wood:std({map:tex('wood_d.webp'),color:0x9a7a62,roughness:.72}),
 brass:std({color:0xc9a25a,metalness:.9,roughness:.32,envMapIntensity:.9}),iron:std({color:0x2a2d33,metalness:.75,roughness:.5,envMapIntensity:.5}),
 steel:std({color:0x59616e,metalness:.7,roughness:.4,envMapIntensity:.6}),marble:std({color:0x8e8379,roughness:.35,envMapIntensity:.5}),
 velvet:std({color:0x5e1420,roughness:.95}),white:std({color:0xb9b2a6,roughness:.9}),black:std({color:0x080808,roughness:.9}),
 stone:std({map:tex('brick_d.webp',1,1),color:0x777068,roughness:.95,envMapIntensity:.15})};
function floorMat(k,w,d){
 if(k==='marble')return std({map:tex('marble_d.webp',w/3.2,d/3.2),normalMap:tex('marble_n.webp',w/3.2,d/3.2,false),roughness:.3,envMapIntensity:.55});
 if(k==='stone')return std({map:tex('brick_d.webp',w/2.6,d/2.6),bumpMap:tex('brick_b.webp',w/2.6,d/2.6,false),bumpScale:1.2,color:0x6f6760,roughness:.95,envMapIntensity:.15});
 return std({map:tex('wood_d.webp',w/2.4,d/2.4),bumpMap:tex('wood_b.webp',w/2.4,d/2.4,false),bumpScale:.5,roughnessMap:tex('wood_r.webp',w/2.4,d/2.4,false),roughness:.95,envMapIntensity:.35})}
const wallpaper=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#5a3d1d';g.fillRect(0,0,w,h);
 for(let x=0;x<w;x+=128){g.fillStyle='rgba(0,0,0,.16)';g.fillRect(x,0,5,h)}
 g.strokeStyle='rgba(226,186,112,.42)';g.fillStyle='rgba(58,34,14,.55)';g.lineWidth=3;
 for(let x=64;x<w+64;x+=128)for(let y=64;y<h+64;y+=128){g.save();g.translate(x,y);
  for(let k=0;k<4;k++){g.rotate(PI/2);g.beginPath();g.moveTo(0,8);g.bezierCurveTo(18,20,30,6,26,-14);g.bezierCurveTo(22,-30,4,-26,8,-12);g.fill();g.stroke()}
  g.beginPath();g.arc(0,0,6,0,7);g.fill();g.stroke();g.restore()}
 const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(0,0,0,.3)');gr.addColorStop(.65,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(30,18,8,.5)');g.fillStyle=gr;g.fillRect(0,0,w,h);
 for(let i=0;i<26;i++){const x=Math.random()*w,y=Math.random()*h,r=20+Math.random()*70,rg=g.createRadialGradient(x,y,0,x,y,r);
  rg.addColorStop(0,'rgba(18,10,4,.38)');rg.addColorStop(1,'rgba(18,10,4,0)');g.fillStyle=rg;g.fillRect(x-r,y-r,2*r,2*r)}},1,2.1);
const WALL=std({map:wallpaper,roughness:.92,envMapIntensity:.2});
const BRICK=std({map:tex('brick_d.webp',1,2.1),bumpMap:tex('brick_b.webp',1,2.1,false),bumpScale:1.5,color:0x958a80,roughness:.95,envMapIntensity:.12});
const rugTex=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#4e1119';g.fillRect(0,0,w,h);g.strokeStyle='#b8955a';g.lineWidth=8;g.strokeRect(14,14,w-28,h-28);
 g.lineWidth=2;g.strokeRect(34,34,w-68,h-68);g.fillStyle='rgba(184,149,90,.45)';
 for(let x=70;x<w-40;x+=60)for(let y=70;y<h-40;y+=60){g.save();g.translate(x,y);g.rotate(PI/4);g.fillRect(-10,-10,20,20);g.restore()}
 for(let i=0;i<900;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.25})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}});
const glintTex=canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,244,210,1)');r.addColorStop(.22,'rgba(255,210,130,.55)');r.addColorStop(1,'rgba(255,200,100,0)');
 g.fillStyle=r;g.fillRect(0,0,64,64);g.fillStyle='rgba(255,250,235,.9)';g.fillRect(31,6,2,52);g.fillRect(6,31,52,2)});
const rainWinTex=canvasTex(128,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2c3f62');gr.addColorStop(1,'#0d1524');g.fillStyle=gr;g.fillRect(0,0,w,h);
 for(let i=0;i<70;i++){const x=Math.random()*w,y=Math.random()*h,l=6+Math.random()*30;g.strokeStyle=`rgba(190,210,240,${.15+Math.random()*.3})`;g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*2,y+l);g.stroke()}
 for(let i=0;i<60;i++){g.fillStyle=`rgba(210,225,250,${.25+Math.random()*.4})`;g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,1+Math.random()*1.6,1.5+Math.random()*2.4,0,0,7);g.fill()}});
const winMat=new THREE.MeshBasicMaterial({map:rainWinTex,color:0x86a0cc});
function paintingTex(hue,title){return canvasTex(256,320,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,`hsl(${hue},30%,20%)`);gr.addColorStop(1,`hsl(${hue},40%,6%)`);g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.fillStyle='rgba(222,205,178,.85)';g.beginPath();g.ellipse(w/2,118,38,48,0,0,7);g.fill();
 g.fillStyle='rgba(8,6,8,.92)';g.beginPath();g.arc(w/2-14,110,6,0,7);g.arc(w/2+14,110,6,0,7);g.fill();g.fillRect(w/2-12,140,24,3);
 g.fillStyle='rgba(18,12,16,.96)';g.beginPath();g.moveTo(w/2-78,h);g.quadraticCurveTo(w/2,150,w/2+78,h);g.fill();
 for(let i=0;i<500;i++){g.fillStyle=`rgba(255,240,200,${Math.random()*.05})`;g.fillRect(Math.random()*w,Math.random()*h,1,3)}
 g.fillStyle='rgba(230,215,190,.75)';g.font='italic 17px Georgia';g.textAlign='center';g.fillText(title,w/2,h-16)})}
const bloodTex=canvasTex(256,256,(g,w,h)=>{for(let i=0;i<46;i++){const x=w/2+(Math.random()-.5)*150,y=h/2+(Math.random()-.5)*150,r=4+Math.random()*36;
 const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(92,2,8,.92)');gr.addColorStop(1,'rgba(60,0,4,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}});
bloodTex.wrapS=bloodTex.wrapT=THREE.ClampToEdgeWrapping;
const cookie=canvasTex(256,256,(g,w,h)=>{const r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'#fff');r.addColorStop(.25,'#f2ead8');r.addColorStop(.42,'#8c8578');
 r.addColorStop(.5,'#b9b09c');r.addColorStop(.62,'#3b3833');r.addColorStop(.9,'#0c0b0a');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,w,h);
 for(let i=0;i<300;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.08})`;g.beginPath();g.arc(Math.random()*w,Math.random()*h,2+Math.random()*10,0,7);g.fill()}});
cookie.wrapS=cookie.wrapT=THREE.ClampToEdgeWrapping;

/* ================= Planta da mansão (40x24 tiles de 1,6 m) ================= */
const MAP=[
"########################################",
"#......#........#..........#...........#",
"#......#........#..........#...........#",
"#......D........S..........E...........#",
"#......#........#..........#...........#",
"#......#........#..........#...........#",
"###.####################################",
"#......................................#",
"#......................................#",
"####.#######.#########.##########.######",
"#..........#.........#..........#......#",
"#..........#.........#..........#......#",
"#..........D.........#..........#..G...#",
"#..........#.........#..........#......#",
"#..........#.........#..........#......#",
"######.#########.#########.########.####",
"#......................................#",
"#......................................#",
"#....########....########....##.#####..#",
"#....#......#....#......#....#......#..#",
"#....#......#....#......#....#......#..#",
"#....D......#....S......#....#......#..#",
"#....#......#....#......#....#......#..#",
"########################################"];
const TS=1.6,MW=40,MH=24,WALL_H=3.4;
const wx=tx=>(tx-MW/2+.5)*TS,wz=ty=>(ty-MH/2+.5)*TS,tileX=x=>Math.floor(x/TS+MW/2),tileY=z=>Math.floor(z/TS+MH/2);
const ROOMS=[
 {n:'Saguão',r:[1,1,6,5],f:'marble'},{n:'Biblioteca',r:[8,1,15,5],f:'wood'},{n:'Escritório',r:[17,1,26,5],f:'wood'},
 {n:'Garagem',r:[28,1,38,5],f:'stone'},{n:'Corredor Norte',r:[1,7,38,8],f:'wood'},{n:'Quarto Oeste',r:[1,10,10,14],f:'wood'},
 {n:'Sala de Jantar',r:[12,10,20,14],f:'marble'},{n:'Sala de Estar',r:[22,10,31,14],f:'wood'},{n:'Casa de Máquinas',r:[33,10,38,14],f:'stone'},
 {n:'Corredor Sul',r:[1,16,38,17],f:'wood'},{n:'Cozinha',r:[6,19,11,22],f:'marble'},{n:'Porão',r:[18,19,23,22],f:'stone'},
 {n:'Quarto de Rafael',r:[30,19,35,22],f:'wood'},{n:'Ala Sul',r:[1,18,4,22],f:'wood'},{n:'Ala Sul',r:[13,18,16,22],f:'wood'},
 {n:'Ala Sul',r:[25,18,28,22],f:'wood'},{n:'Ala Sul',r:[37,18,38,22],f:'wood'}];
const roomAt=(tx,ty)=>ROOMS.findIndex(R=>tx>=R.r[0]&&tx<=R.r[2]&&ty>=R.r[1]&&ty<=R.r[3]);
const state={mode:'title',doors:{D:false,S:false,E:false},power:false,safe:false,kills:0,shots:0,visited:new Set(),cps:{},ui:null,introDone:false,room:-1,retry:false};
function solid(tx,ty){if(tx<0||ty<0||tx>=MW||ty>=MH)return true;const c=MAP[ty][tx];if(c==='#'||c==='G')return true;
 if(c==='D'||c==='S'||c==='E')return !state.doors[c];return false}
const blocked=(x,z)=>solid(tileX(x),tileY(z));
const colliders=[];const addCol=(x,z,w,d)=>colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
function circleBox(x,z,r,minX,maxX,minZ,maxZ){const cx=clamp(x,minX,maxX),cz=clamp(z,minZ,maxZ),dx=x-cx,dz=z-cz;return dx*dx+dz*dz<r*r}
function collides(x,z,r){for(let ty=tileY(z-r);ty<=tileY(z+r);ty++)for(let tx=tileX(x-r);tx<=tileX(x+r);tx++)
  if(solid(tx,ty)&&circleBox(x,z,r,wx(tx)-TS/2,wx(tx)+TS/2,wz(ty)-TS/2,wz(ty)+TS/2))return true;
 for(const c of colliders)if(circleBox(x,z,r,c.minX,c.maxX,c.minZ,c.maxZ))return true;return false}
/* move círculo deslizando: substeps (sem tunelar em FPS baixo), eixo a eixo
   (desliza ao longo de parede/mesa em vez de travar) + push-out se já penetrou */
function depenetrate(pos,r){for(let it=0;it<24&&collides(pos.x,pos.z,r);it++){let best=null,bd=1e9;
  for(let a=0;a<32;a++){const th=a/32*PI*2;for(const d of[.02,.05,.09,.14,.2]){const nx=pos.x+Math.cos(th)*d,nz=pos.z+Math.sin(th)*d;
   if(!collides(nx,nz,r)&&d<bd){bd=d;best=[nx,nz]}}}if(!best)break;pos.x=best[0];pos.z=best[1]}return pos}
function moveCircle(pos,dx,dz,r){depenetrate(pos,r);
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.025)),sx=dx/steps,sz=dz/steps;
 for(let i=0;i<steps;i++){const ox=pos.x,oz=pos.z;
  if(!collides(pos.x+sx,pos.z,r))pos.x+=sx;
  if(!collides(pos.x,pos.z+sz,r))pos.z+=sz;
  if(pos.x===ox&&pos.z===oz&&(sx||sz)){/* diagonal slide */const d=Math.hypot(sx,sz)||1;
   for(const sgn of[1,-1]){const px=-sz/d*sgn*.02,pz=sx/d*sgn*.02;
    if(!collides(pos.x+px,pos.z+pz,r)){pos.x+=px;pos.z+=pz;break}}}}
 return depenetrate(pos,r)}
function los(ax,az,bx,bz,r=0){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.3);
 for(let i=1;i<n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;if(blocked(x,z)||r&&(blocked(x+r,z)||blocked(x-r,z)||blocked(x,z+r)||blocked(x,z-r)))return false}return true}
function rayWall(ox,oz,dx,dz,max){const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;for(let t=.1;t<max;t+=.1)if(blocked(ox+dx*t,oz+dz*t))return t-.1;return max}

/* ---------- Construção ---------- */
function mesh(geo,mat,x,y,z,p=IN,sh=true){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=sh;m.receiveShadow=true;p.add(m);return m}
const bx=(x,y,z,sx,sy,sz,mat,p=IN,sh=true)=>mesh(new THREE.BoxGeometry(sx,sy,sz),mat,x,y,z,p,sh);
const cy=(x,y,z,r1,r2,h,mat,p=IN,seg=14)=>mesh(new THREE.CylinderGeometry(r1,r2,h,seg),mat,x,y,z,p);
function grp(x,z,rot=0,p=IN){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;p.add(g);return g}
function plane(w,h,mat,x,y,z,rx=-PI/2,p=IN){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.rotation.x=rx;m.position.set(x,y,z);m.receiveShadow=true;p.add(m);return m}
ROOMS.forEach(R=>{const[x0,y0,x1,y1]=R.r,w=(x1-x0+1)*TS,d=(y1-y0+1)*TS;plane(w,d,floorMat(R.f,w,d),(wx(x0)+wx(x1))/2,0,(wz(y0)+wz(y1))/2)});
const sillMat=floorMat('wood',TS,TS),sillGeo=new THREE.PlaneGeometry(TS,TS),lintels=[];
for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const c=MAP[y][x];if(c==='#'||roomAt(x,y)>=0)continue;
 const m=new THREE.Mesh(sillGeo,sillMat);m.rotation.x=-PI/2;m.position.set(wx(x),0,wz(y));m.receiveShadow=true;IN.add(m);
 if((MAP[y][x-1]==='#'&&MAP[y][x+1]==='#')||(MAP[y-1]&&MAP[y-1][x]==='#'&&MAP[y+1][x]==='#'))lintels.push([x,y])}
plane(MW*TS,MH*TS,std({map:tex('wood_d.webp',MW*TS/2.4,MH*TS/2.4),color:0x5a3c26,roughness:.9,envMapIntensity:.2}),0,WALL_H,0,PI/2);
const BRICKY=new Set(['Porão','Garagem','Casa de Máquinas']),wallT=[],brickT=[];
for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(MAP[y][x]==='#'){let b=false;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const r=roomAt(x+dx,y+dy);if(r>=0&&BRICKY.has(ROOMS[r].n))b=true}(b?brickT:wallT).push([x,y])}
function inst(geo,mat,list,y,shadow=true){const m=new THREE.InstancedMesh(geo,mat,list.length),o=new THREE.Object3D();
 list.forEach(([x,z],i)=>{o.position.set(wx(x),y,wz(z));o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.castShadow=shadow;m.receiveShadow=true;m.computeBoundingSphere();IN.add(m);return m}
const wallGeo=new THREE.BoxGeometry(TS,WALL_H,TS);inst(wallGeo,WALL,wallT,WALL_H/2);inst(wallGeo,BRICK,brickT,WALL_H/2);
const allW=wallT.concat(brickT);inst(new THREE.BoxGeometry(TS+.04,.24,TS+.04),MAT.dark,allW,.12,false);inst(new THREE.BoxGeometry(TS+.06,.14,TS+.06),MAT.dark,allW,WALL_H-.07,false);
inst(new THREE.BoxGeometry(TS,.6,TS),WALL,lintels,WALL_H-.3);

/* Portas: bronze (D), prata/eletrônica (S), principal (E) — todas em paredes norte-sul */
const doors={D:[],S:[],E:[]};
const DOORMAT={D:std({map:tex('wood_d.webp',1,2),color:0x8a5c34,roughness:.6}),S:MAT.steel,E:std({map:tex('wood_d.webp',1,2),color:0x4a2a16,roughness:.75})};
for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const c=MAP[y][x];if(!'DSE'.includes(c))continue;
 bx(wx(x),WALL_H-.3,wz(y),TS,.6,TS,c==='S'?BRICK:WALL);
 const g=grp(wx(x),wz(y)-TS/2);g.userData.dyn=1;bx(0,1.4,TS/2,.1,2.8,TS-.04,DOORMAT[c],g);
 [-.25,.25].forEach(o=>{bx(.06,1.95,TS/2+o*1.2,.02,.9,.5,c==='S'?MAT.iron:MAT.dark,g,false);bx(-.06,1.95,TS/2+o*1.2,.02,.9,.5,c==='S'?MAT.iron:MAT.dark,g,false)});
 if(c==='E')[.6,2.2].forEach(h=>bx(0,h,TS/2,.13,.1,TS-.04,MAT.iron,g,false));
 [.08,-.08].forEach(o=>cy(o,1.05,TS-.24,.035,.035,.05,MAT.brass,g,10).rotation.z=PI/2);
 bx(0,1.25,TS-.24,.13,.22,.08,c==='S'?std({color:0x220000,emissive:0xaa1111,emissiveIntensity:2}):MAT.brass,g,false);
 doors[c].push({g,x,y,open:false,a:0})}

/* Mobiliário procedural (leve) + detalhes de terror */
function table(tx,ty,w,d,h=.78,mat=MAT.wood){const x=wx(tx),z=wz(ty);bx(x,h,z,w,.07,d,mat);
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bx(x+a*(w/2-.1),h/2,z+b*(d/2-.1),.08,h,.08,MAT.dark,IN,false));addCol(x,z,w,d)}
const books=[];
function shelf(x,z,rot=0){const g=grp(x,z,rot);bx(0,1.5,-.2,2.3,3,.06,MAT.dark,g);bx(-1.15,1.5,0,.06,3,.46,MAT.dark,g);bx(1.15,1.5,0,.06,3,.46,MAT.dark,g);
 g.updateMatrixWorld(true);for(let s=0;s<4;s++){const y=.42+s*.7;bx(0,y,0,2.3,.05,.46,MAT.wood,g,false);let b=-1.08;
  while(b<1.02){const w=.06+Math.random()*.07,h=.34+Math.random()*.2,o=new THREE.Object3D();o.position.set(b+w/2,y+.025+h/2,.02);
   if(Math.random()<.1)o.rotation.z=.18;o.scale.set(w,h,.3+Math.random()*.08);o.updateMatrix();
   books.push({m:o.matrix.clone().premultiply(g.matrixWorld),c:new THREE.Color().setHSL(Math.random()<.5?.02+Math.random()*.06:.55+Math.random()*.1,.35+Math.random()*.25,.1+Math.random()*.14)});b+=w+.012}}
 const v=Math.abs(Math.sin(rot))>.5;addCol(x,z,v?.6:2.4,v?2.4:.6)}
function painting(x,y,z,rot,hue,title){const g=grp(x,z,rot);g.position.y=y;bx(0,0,0,1.2,1.55,.08,MAT.brass,g,false);
 const p=new THREE.Mesh(new THREE.PlaneGeometry(1.02,1.36),std({map:paintingTex(hue,title),roughness:.9}));p.position.z=.05;g.add(p)}
function rug(x,z,w,d,rot=0){const m=plane(w,d,std({map:rugTex,roughness:1,envMapIntensity:.1}),x,.012,z);m.rotation.z=rot}
function decal(x,z,s,map=bloodTex,y=.02){const m=plane(1.7*s,1.7*s,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:0x9a9a9a}),x,y+Math.random()*.004,z);m.rotation.z=Math.random()*7;return m}
function win(x,z,rot){const g=grp(x,z,rot);plane(1.3,2.1,winMat,0,1.8,.02,0,g);
 bx(0,.72,.04,1.5,.1,.16,MAT.dark,g,false);bx(0,2.88,.04,1.5,.1,.16,MAT.dark,g,false);bx(0,1.8,.05,.05,2.1,.04,MAT.dark,g,false);bx(0,1.8,.05,1.3,.05,.04,MAT.dark,g,false);
 bx(-.92,1.75,.1,.42,3.05,.08,MAT.velvet,g,false);bx(.92,1.75,.1,.42,3.05,.08,MAT.velvet,g,false);bx(0,3.27,.1,2.4,.06,.1,MAT.brass,g,false);
 const sh=plane(1.3,4.4,new THREE.MeshBasicMaterial({color:0x8fb4ff,transparent:true,opacity:.06,side:THREE.DoubleSide,depthWrite:false}),0,1.1,1.8,1.06,g);sh.castShadow=sh.receiveShadow=false}
const edge={n:ty=>wz(ty)-TS/2+.02,s:ty=>wz(ty)+TS/2-.02,w:tx=>wx(tx)-TS/2+.02,e:tx=>wx(tx)+TS/2-.02};
[[2,1],[11.5,1],[13.7,1],[21.5,1],[31,1],[35,1]].forEach(([tx,ty])=>win(wx(tx),edge.n(ty),0));
[[7.5,1],[12,1],[16.5,1],[20.5,1]].forEach(([ty,tx])=>win(edge.w(tx),wz(ty),PI/2));
[[7.5,38],[12,38],[16.5,38]].forEach(([ty,tx])=>win(edge.e(tx),wz(ty),-PI/2));
[[8.5,22],[32.5,22]].forEach(([tx,ty])=>win(wx(tx),edge.s(ty),PI));

/* Saguão: lareira, porta da frente, sofá, mesa */
const FX=wx(4.5),FZ=edge.n(1)+.3;
bx(FX-1.05,.62,FZ,.36,1.24,.52,MAT.marble);bx(FX+1.05,.62,FZ,.36,1.24,.52,MAT.marble);bx(FX,1.3,FZ+.02,2.6,.14,.62,MAT.marble);
bx(FX,.6,FZ-.12,1.75,1.2,.28,MAT.black);bx(FX,.04,FZ+.38,2.7,.08,.9,MAT.marble,IN,false);bx(FX,2.38,FZ-.08,2.2,2.05,.4,std({color:0x5d544c,roughness:.5}));
addCol(FX,FZ+.1,2.8,1);painting(FX,2.35,FZ+.14,0,260,'O Patriarca');
const fireLight=new THREE.PointLight(0xff7a2a,9,9,2);fireLight.position.set(FX,.75,FZ+.75);scene.add(fireLight);
/* Fogo real: shader de chamas (fbm) em planos cruzados + brasas + fumaça + luz dinâmica */
const fireUniforms={t:{value:0}};
const flameMat=new THREE.ShaderMaterial({uniforms:fireUniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float t;varying vec2 v;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
 void main(){vec2 p=vec2(v.x*2.-1.,v.y);
  float rise=fbm(vec2(v.x*3.2,v.y*2.6-t*1.9));
  float sway=sin(t*2.3+v.y*5.)*.08*v.y;
  float body=1.-abs(p.x+sway+(rise-.5)*.55);
  float flame=body*(1.-v.y*.92)+ (rise-.5)*.55;
  float a=smoothstep(.18,.72,flame);
  if(a<.01)discard;
  vec3 col=mix(vec3(.55,.06,.0),vec3(1.,.32,.02),smoothstep(.2,.55,flame));
  col=mix(col,vec3(1.,.72,.18),smoothstep(.55,.85,flame));
  col=mix(col,vec3(1.,.96,.78),smoothstep(.85,1.05,flame));
  gl_FragColor=vec4(col*2.4,a*.92);}`});
const flames=[];
for(let i=0;i<3;i++){const f=new THREE.Mesh(new THREE.PlaneGeometry(1.35,1.05),flameMat);
 f.position.set(FX,.62,FZ+.08);f.rotation.y=i*PI/3;f.renderOrder=5;IN.add(f);flames.push(f)}
/* troncos e brasas incandescentes */
const coalMat=std({color:0x1a0d06,emissive:0xff4400,emissiveIntensity:1.6,roughness:1});
for(let i=0;i<7;i++){const c=mesh(new THREE.SphereGeometry(.07+Math.random()*.06,7,6),coalMat,FX+(Math.random()-.5)*1.05,.1+Math.random()*.07,FZ+.02+(Math.random()-.5)*.16,IN,false);c.scale.y=.55}
[[-.32,.16,.5],[.3,.2,-.45],[0,.3,.12]].forEach(([ox,oy,rz])=>{const log=cy(FX+ox,oy,FZ+.05,.055,.065,1.05,std({color:0x2b170b,roughness:1}),IN,8);log.rotation.z=PI/2+rz*.25;log.rotation.y=rz});
/* fagulhas subindo */
const EMBER_N=MOBILE?45:110,emberPos=new Float32Array(EMBER_N*3),emberVel=new Float32Array(EMBER_N);
for(let i=0;i<EMBER_N;i++){emberPos.set([FX+(Math.random()-.5)*1.1,Math.random()*1.3+.15,FZ+.05+(Math.random()-.5)*.2],i*3);emberVel[i]=.25+Math.random()*.55}
const emberGeo=new THREE.BufferGeometry();emberGeo.setAttribute('position',new THREE.BufferAttribute(emberPos,3));
const embers=new THREE.Points(emberGeo,new THREE.PointsMaterial({color:0xffa030,size:.028,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));
embers.frustumCulled=false;IN.add(embers);
/* fumaça da chaminé (sprites suaves subindo) */
const smokeTex=canvasTex(128,128,g=>{const r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(255,255,255,.85)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
const fireSmoke=[];
for(let i=0;i<(MOBILE?6:12);i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,color:0x8a8f98,transparent:true,opacity:.1,depthWrite:false}));
 sp.position.set(FX+(Math.random()-.5)*.5,.9+Math.random()*1.4,FZ);sp.scale.setScalar(.5+Math.random()*.7);sp.userData.ph=Math.random();IN.add(sp);fireSmoke.push(sp)}
const FRONT=new V3(edge.w(1)+.08,0,wz(3));
[-.46,.46].forEach(o=>{bx(FRONT.x,1.38,FRONT.z+o,.1,2.75,.88,DOORMAT.E);cy(FRONT.x+.08,1.2,FRONT.z+o*.2,.04,.04,.06,MAT.brass,IN,10).rotation.z=PI/2});
bx(FRONT.x,2.86,FRONT.z,.18,.22,2.1,MAT.dark);rug(wx(3.6),wz(3.2),5.2,3.6);table(2,4.6,1.7,.9);
/* Biblioteca */
[9.2,11.8,14.4].forEach(t=>shelf(wx(t),edge.n(1)+.3,0));table(11.5,3.6,2.4,1.1);rug(wx(11.7),wz(3.5),5.6,3);
/* Escritório: escrivaninha, cofre */
table(21,3,2.2,1,.8,MAT.dark);bx(wx(21)-.75,.4,wz(3),.6,.8,.9,MAT.dark);bx(wx(21)+.75,.4,wz(3),.6,.8,.9,MAT.dark);
shelf(wx(19.5),edge.s(5)-.3,PI);painting(wx(25.5),2,edge.s(5)-.06,PI,330,'A Herdeira');
const SAFE=new V3(wx(24.5),0,edge.n(1)+.42);bx(SAFE.x,.55,SAFE.z,.9,1.1,.8,MAT.iron);addCol(SAFE.x,SAFE.z,1,.9);
const safeDoor=grp(SAFE.x-.41,SAFE.z+.42);safeDoor.userData.dyn=1;safeDoor.position.y=.55;bx(.41,0,0,.82,1,.06,MAT.steel,safeDoor);
cy(.41,.1,.05,.1,.1,.05,MAT.brass,safeDoor,20).rotation.x=PI/2;bx(.62,-.12,.06,.04,.22,.04,MAT.brass,safeDoor,false);
/* Corredores */
rug(0,wz(7.5),58,1.25);rug(0,wz(16.5),58,1.25);
[[10,'O Irmão',200],[20,'A Viúva',0],[30,'Sem Título',210]].forEach(([tx,t,h])=>painting(wx(tx),1.95,edge.s(6)+.06,0,h,t));
[[10,'A Criança',120],[20,'O Retorno',45],[30,'Os Que Dormem',280]].forEach(([tx,t,h])=>painting(wx(tx),1.95,edge.s(15)+.06,0,h,t));
const CLOCK=new V3(wx(6.4),0,edge.s(6)+.25);bx(CLOCK.x,1.25,CLOCK.z,.7,2.5,.4,MAT.dark);addCol(CLOCK.x,CLOCK.z,.8,.5);
plane(.52,.52,std({roughness:.6,map:canvasTex(128,128,(g)=>{g.fillStyle='#e9dcc0';g.beginPath();g.arc(64,64,62,0,7);g.fill();g.strokeStyle='#2a1e12';g.lineWidth=3;g.stroke();
 for(let i=0;i<12;i++){const a=i/12*PI*2;g.beginPath();g.moveTo(64+Math.sin(a)*50,64-Math.cos(a)*50);g.lineTo(64+Math.sin(a)*58,64-Math.cos(a)*58);g.stroke()}
 g.lineWidth=5;g.beginPath();g.moveTo(64,64);g.lineTo(64+30*Math.sin(PI*2*3.25/12),64-30*Math.cos(PI*2*3.25/12));g.stroke();
 g.lineWidth=3;g.beginPath();g.moveTo(64,64);g.lineTo(108,64);g.stroke()})}),CLOCK.x,2.05,CLOCK.z+.21,0);
cy(CLOCK.x,.85,CLOCK.z+.22,.1,.1,.03,MAT.brass,IN,16).rotation.x=PI/2;
const writing=canvasTex(512,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='rgba(110,4,8,.9)';g.font='bold 44px Georgia';g.fillText('NÃO ACENDA AS LUZES',14,78);
 for(let i=0;i<40;i++){g.fillRect(20+Math.random()*470,70+Math.random()*10,2,10+Math.random()*40)}});writing.wrapS=writing.wrapT=THREE.ClampToEdgeWrapping;
plane(3.2,.8,new THREE.MeshBasicMaterial({map:writing,transparent:true,depthWrite:false,color:0x8a8a8a}),wx(9),1.7,edge.n(18)-.02,0).rotation.y=PI;
[[17,8],[25,16.5],[20,12],[5,17],[30,7.5],[21,20.5],[8,21.5],[36.5,3]].forEach(([tx,ty])=>decal(wx(tx),wz(ty),1.2));
/* Quarto Oeste */
function bed(tx,ty,rot=0){const g=grp(wx(tx),wz(ty),rot);bx(0,.25,0,2.1,.3,1.5,MAT.dark,g);bx(.05,.48,0,2,.18,1.42,MAT.white,g);
 bx(.3,.6,0,1.45,.06,1.46,MAT.velvet,g);bx(-.78,.62,0,.36,.12,1.1,MAT.white,g);bx(-1.06,.75,0,.08,1.1,1.55,MAT.dark,g);addCol(wx(tx),wz(ty),2.2,1.6)}
bed(2,12.2);bx(wx(1.4),.3,wz(10.9),.5,.6,.45,MAT.dark);bx(wx(7.2),.75,edge.n(10)+.25,1.2,.05,.5,MAT.wood);addCol(wx(7.2),edge.n(10)+.25,1.3,.6);
plane(.9,1.1,std({color:0xaab3bd,metalness:1,roughness:.08,envMapIntensity:1.2}),wx(7.2),1.55,edge.n(10)+.04,0);rug(wx(5),wz(12),4,3);
/* Sala de jantar: mesa longa */
table(16,12,4.6,1.3,.8,MAT.dark);rug(wx(16),wz(12),7,3.4);
/* Sala de estar: mesinha do jornal */
table(29.6,11,.7,.7,.6,MAT.dark);
/* Garagem: tambores, bancada, porta de enrolar */
[[29,1.6],[29.8,1.4],[29.3,2.3]].forEach(([tx,ty])=>{cy(wx(tx),.45,wz(ty),.3,.3,.9,std({color:0x4a2416,metalness:.5,roughness:.6}));addCol(wx(tx),wz(ty),.6,.6)});
bx(wx(37),.45,wz(1.3),2,.9,.7,MAT.wood);addCol(wx(37),wz(1.3),2,.7);
const gdoor=bx(edge.e(38)-.06,1.6,wz(3),.1,3.1,4.6,MAT.steel);for(let i=0;i<9;i++)bx(edge.e(38)-.12,.25+i*.34,wz(3),.04,.06,4.6,MAT.iron,IN,false);
/* Casa de máquinas: gerador */
const GEN=new V3(wx(35),0,wz(12));bx(GEN.x,.6,GEN.z,1.5,1.2,1,MAT.iron);cy(GEN.x,1.45,GEN.z,.36,.36,1.3,std({color:0x6b1e14,metalness:.4,roughness:.5}),IN,18).rotation.z=PI/2;
cy(GEN.x+.55,2.4,GEN.z-.3,.07,.07,2,MAT.iron,IN,8);bx(wx(35),1.05,GEN.z+.52,.5,.35,.05,MAT.black,IN,false);
const genLamp=mesh(new THREE.SphereGeometry(.06,10,8),std({color:0x220000,emissive:0xff1111,emissiveIntensity:1.5}),GEN.x+.12,1.1,GEN.z+.56,IN,false);
bx(wx(37.3),.3,wz(13.4),.6,.6,.6,MAT.wood);addCol(wx(37.3),wz(13.4),.6,.6);
[10.5,13.6].forEach(ty=>cy(edge.e(38)-.2,1.6,wz(ty),.09,.09,3.2,MAT.iron,IN,8));
/* Cozinha */
bx(wx(8.4),.45,edge.s(22)-.31,4.3,.9,.62,MAT.wood);bx(wx(8.4),.925,edge.s(22)-.31,4.4,.05,.66,MAT.marble);addCol(wx(8.4),edge.s(22)-.31,4.4,.66);
bx(wx(10.85),.45,edge.s(22)-.31,.8,.9,.62,MAT.iron);addCol(wx(10.85),edge.s(22)-.31,.8,.66);
[[-.18,-.15],[.18,-.15],[-.18,.15],[.18,.15]].forEach(([a,b])=>cy(wx(10.85)+a,.91,edge.s(22)-.31+b,.1,.1,.02,MAT.black,IN,12));
table(8.6,20.2,1.5,.9);decal(wx(8.4),wz(22),.7,bloodTex,.95);
/* Porão: círculo ritual, altar, rádio */
const circle=canvasTex(512,512,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(120,10,12,.85)';g.lineWidth=7;
 [230,190].forEach(r=>{g.beginPath();g.arc(256,256,r,0,7);g.stroke()});g.lineWidth=4;
 for(let i=0;i<7;i++){const a=i/7*PI*2,b=(i+3)/7*PI*2;g.beginPath();g.moveTo(256+Math.cos(a)*190,256+Math.sin(a)*190);g.lineTo(256+Math.cos(b)*190,256+Math.sin(b)*190);g.stroke()}
 g.fillStyle='rgba(120,10,12,.85)';g.font='bold 26px serif';for(let i=0;i<14;i++){const a=i/14*PI*2;g.save();g.translate(256+Math.cos(a)*210,256+Math.sin(a)*210);g.rotate(a+PI/2);g.fillText('ᚱᛟᚦᛗ'[i%4],-8,8);g.restore()}});
circle.wrapS=circle.wrapT=THREE.ClampToEdgeWrapping;plane(3.6,3.6,new THREE.MeshBasicMaterial({map:circle,transparent:true,depthWrite:false,color:0x9a9a9a}),wx(20.5),.016,wz(20.6));
bx(wx(20.5),.45,edge.s(22)-.35,1.5,.9,.6,MAT.stone);addCol(wx(20.5),edge.s(22)-.35,1.5,.6);
bx(wx(19.4),.1,wz(19.7),.32,.18,.14,MAT.black);cy(wx(19.4)+.1,.21,wz(19.7),.01,.01,.25,MAT.steel,IN,6);
/* Quarto de Rafael */
bed(34.3,21.1,PI);table(31,19.7,1.3,.7,.78,MAT.dark);bx(wx(32.6),.25,wz(22.2),.8,.5,.4,std({color:0x3a2a1c,roughness:.7}));
/* Alas e corredores: caixas para cobertura */
[[2,20],[2.6,21.4],[14,21.8],[26,21.6],[27,19.3]].forEach(([tx,ty])=>{bx(wx(tx),.35,wz(ty),.7,.7,.7,MAT.wood);addCol(wx(tx),wz(ty),.7,.7)});
/* Livros instanciados (1 draw call) */
{const bk=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),std({roughness:.85}),books.length);books.forEach((b,i)=>{bk.setMatrixAt(i,b.m);bk.setColorAt(i,b.c)});bk.castShadow=true;bk.receiveShadow=true;IN.add(bk)}
/* Lustres + abajures (emissivos) */
const chand=[],nChand=4;
[[3.6,3.2],[20,7.5],[12,3],[20,16.5]].forEach(([tx,ty],i)=>{const x=wx(tx),z=wz(ty);cy(x,WALL_H-.35,z,.02,.02,.7,MAT.iron,IN,6);
 const ring=mesh(new THREE.TorusGeometry(.6,.04,8,24),MAT.brass,x,WALL_H-.72,z,IN,false);ring.rotation.x=PI/2;
 const bulbs=[];for(let k=0;k<6;k++){const a=k/6*PI*2;cy(x+Math.cos(a)*.6,WALL_H-.62,z+Math.sin(a)*.6,.03,.04,.2,MAT.white,IN,6);
  bulbs.push(mesh(new THREE.SphereGeometry(.04,8,6),new THREE.MeshBasicMaterial({color:0x2a2418}),x+Math.cos(a)*.6,WALL_H-.48,z+Math.sin(a)*.6,IN,false))}
 let l=null;if(i<nChand){l=new THREE.PointLight(0xffb866,0,MOBILE?12:15,1.8);l.position.set(x,WALL_H-.75,z);scene.add(l)}chand.push({l,bulbs})});
const lampLights=[];function lampE(tx,ty,y=1.68){cy(wx(tx),y/2,wz(ty),.04,.08,y,MAT.brass,IN,10);
 const s=mesh(new THREE.ConeGeometry(.3,.36,14,1,true),std({color:0xffd9a0,emissive:0xff9a3c,emissiveIntensity:1.9,side:THREE.DoubleSide}),wx(tx),y,wz(ty),IN,false);
 mesh(new THREE.SphereGeometry(.055,10,8),new THREE.MeshBasicMaterial({color:0xffe6b8}),wx(tx),y-.08,wz(ty),IN,false);
 if(!MOBILE||lampLights.length<2){const l=new THREE.PointLight(0xffb066,5.5,7,1.9);l.position.set(wx(tx),y-.05,wz(ty));scene.add(l);lampLights.push(l)}}
lampE(1.4,1.5);lampE(14.7,4.5);lampE(30.6,10.6);lampE(37.5,13.6,1.1);
const candleLights=[],candleFlames=[];[[16,12],[20.5,22]].slice(0,MOBILE?1:2).forEach(([tx,ty])=>{const l=new THREE.PointLight(0xffa040,2.2,6,2);l.position.set(wx(tx),1.4,wz(ty)-(ty>21?.4:0));scene.add(l);candleLights.push(l);
 const cf=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,color:0xffc060,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
 cf.position.copy(l.position);cf.position.y-=.28;cf.scale.set(.16,.3,1);IN.add(cf);candleFlames.push(cf)});
/* Poeira no ar */
const dust=(()=>{const n=MOBILE?180:800,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=(Math.random()-.5)*MW*TS;a[i*3+1]=Math.random()*WALL_H;a[i*3+2]=(Math.random()-.5)*MH*TS}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));const p=new THREE.Points(g,new THREE.PointsMaterial({color:0xd8c9a3,size:.03,transparent:true,opacity:.45,depthWrite:false}));IN.add(p);return p})();

/* ================= Luzes ================= */
const hemi=new THREE.HemisphereLight(0x8aa2cc,0x2e2016,MOBILE?.72:.46);scene.add(hemi);
const moon=new THREE.DirectionalLight(0x8fa8d8,.34);moon.position.set(-60,90,-300);moon.target.position.set(0,0,-150);scene.add(moon,moon.target);
const flash=new THREE.SpotLight(0xfff4e2,0,42,.64,.55,1.12);flash.map=cookie;flash.castShadow=true;flash.shadow.mapSize.set(MOBILE?512:1024,MOBILE?512:1024);
flash.shadow.bias=-.0004;flash.shadow.camera.near=.2;scene.add(flash,flash.target);
const fill=new THREE.PointLight(0xffe8c8,0,7.5,1.7);scene.add(fill);
const muzzleL=new THREE.PointLight(0xffc070,0,9,2);muzzleL.visible=!MOBILE;scene.add(muzzleL);
const carSpot=new THREE.SpotLight(0xfff2d0,0,60,.58,.5,1.15);scene.add(carSpot,carSpot.target);
const garageSpot=new THREE.SpotLight(0xffe6b0,0,14,.6,.6,1.5);garageSpot.position.set(wx(33)+1.9,.75,wz(3));garageSpot.target.position.set(wx(30),0,wz(3.4));scene.add(garageSpot,garageSpot.target);
const coneMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{k:{value:.06}},
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform float k;varying vec3 p;void main(){float a=pow(clamp(1.-p.z/9.,0.,1.),1.7);float rr=length(p.xy)/(max(p.z,.01)*.47);a*=smoothstep(1.,.15,rr)*k;gl_FragColor=vec4(vec3(1.,.93,.8)*a,1.);}'});
const cone=(()=>{const g=new THREE.ConeGeometry(Math.tan(.44)*9,9,24,1,true);g.translate(0,-4.5,0);g.rotateX(-PI/2);const m=new THREE.Mesh(g,coneMat);m.frustumCulled=false;scene.add(m);return m})();
const Q={tier:MOBILE?0:2,acc:0,n:0,t:0,good:0,pr:MOBILE?1.15:1,fc:0};
function applyTier(){const t=Q.tier,d=devicePixelRatio||1;renderer.setPixelRatio(Math.min(d,t===2?2:t===1?1.5:(MOBILE?Q.pr:1)));
 if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight)}if(bloom)bloom.enabled=t===2;flash.castShadow=!MOBILE&&t>0;Q.cone=t>0||MOBILE;
 /* tier0 (Galaxy A15): menos nevoa/fumaca/poeira p/ aliviar overdraw de sprites transparentes */
 FOG_IN.density=t===0?.044:.058;FOG_OUT.density=t===0?.011:.016;
 fireSmoke.forEach((sp,i)=>sp.visible=t>0||i<3);dust.geometry.setDrawRange(0,t===0?90:800)}
applyTier();

/* ================= Exterior: mesma mansão do jogo, estrada, chuva, lua ================= */
const EX={car:new V3(6,0,-139)};
plane(320,270,std({map:tex('grass_d.webp',46,40),color:0x4a5640,roughness:1,envMapIntensity:.1}),0,-.02,-165,-PI/2,OUT);
plane(7,128,std({color:0x1b1917,roughness:.32,metalness:.15,envMapIntensity:.8}),4.5,0,-96,-PI/2,OUT);
plane(22,14,std({map:tex('brick_d.webp',6,4),color:0x6a625a,roughness:.6,envMapIntensity:.5}),0,.005,-152,-PI/2,OUT);
{const seed=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})(),parts=[],geo=new THREE.CylinderGeometry(.5,1,1,6);geo.translate(0,.5,0);
 for(let i=0;i<26;i++){let x=(seed()-.5)*130,z=-40-seed()*170;if(Math.abs(x-2)<8&&z>-160||Math.abs(x)<24&&z<-150&&z>-185){i--;continue}
  const h=6+seed()*6;parts.push([x,0,z,0,0,.28,h]);for(let k=0;k<5;k++){const a=seed()*PI*2,t=.25+seed()*.5;parts.push([x,h*(.45+k*.1),z,a,t*1.4,.07,2+seed()*2.4])}}
 const m=new THREE.InstancedMesh(geo,std({color:0x15110e,roughness:1,envMapIntensity:.05}),parts.length),o=new THREE.Object3D();
 parts.forEach((p,i)=>{o.position.set(p[0],p[1],p[2]);o.rotation.set(0,p[3],p[4]);o.rotation.order='YXZ';o.rotation.x=0;o.rotation.z=p[4];o.scale.set(p[5],p[6],p[5]);o.updateMatrix();m.setMatrixAt(i,o.matrix)});
 m.castShadow=false;OUT.add(m)}
const softTex=canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
[.4,8.6].forEach((x,i)=>{cy(x,2.2,-120,.08,.12,4.4,MAT.iron,OUT,8);mesh(new THREE.SphereGeometry(.22,10,8),new THREE.MeshBasicMaterial({color:0xffe2ae}),x,4.45,-120,OUT,false);const pl=new THREE.PointLight(0xffb860,MOBILE&&i?0:32,24,1.9);pl.position.set(x,4.4,-120);OUT.add(pl);const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:0xffb860,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.55}));gs.scale.setScalar(3.2);gs.position.set(x,4.45,-120);OUT.add(gs)});
const sky=new THREE.Mesh(new THREE.SphereGeometry(420,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{f:{value:0}},
 vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform float f;varying vec3 p;void main(){float h=clamp(p.y,0.,1.);vec3 c=mix(vec3(.055,.07,.1),vec3(.006,.008,.016),pow(h,.55));c+=f*vec3(.35,.4,.52)*(1.-h*.6);gl_FragColor=vec4(c,1.);}'}));
sky.renderOrder=-2;OUT.add(sky);
const moonS=mesh(new THREE.SphereGeometry(11,32,16),new THREE.MeshBasicMaterial({map:tex('moon.webp'),fog:false,color:0xcfd9ea}),-70,118,-330,OUT,false);moonS.rotation.y=2.2;
const glowS=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,fog:false,color:0x3b5680,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));glowS.scale.set(120,120,1);glowS.position.copy(moonS.position);OUT.add(glowS);
const gateLamps=[];[-3.4,3.4].forEach((x,i)=>{cy(x,2.3,-156.5,.07,.11,4.6,MAT.iron,OUT,10);cy(x,4.68,-156.5,.3,.42,.34,MAT.iron,OUT,4);
 mesh(new THREE.SphereGeometry(.21,12,10),new THREE.MeshBasicMaterial({color:0xffdf9e}),x,4.42,-156.5,OUT,false);
 const pl=new THREE.PointLight(0xffa64d,MOBILE&&i?0:34,26,1.85);pl.position.set(x,4.42,-156.5);OUT.add(pl);gateLamps.push(pl);
 const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:0xffb860,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.75}));gs.scale.setScalar(3.6);gs.position.set(x,4.42,-156.5);OUT.add(gs);
 const pool=plane(7,7,new THREE.MeshBasicMaterial({map:softTex,color:0xff9a3c,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false}),x,.02,-156.5,-PI/2,OUT);pool.receiveShadow=false});
const clouds=[];for(let i=0;i<8;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex('smoke.webp'),fog:false,color:0x1c2230,transparent:true,opacity:.55,depthWrite:false}));
 const k=140+Math.random()*120;s.scale.set(k,k*.5,1);s.position.set(rnd(-220,220),rnd(70,130),rnd(-420,-260));OUT.add(s);clouds.push(s)}
const RN=MOBILE?420:1800,rainPos=new Float32Array(RN*6);
for(let i=0;i<RN;i++){const x=rnd(-26,26),y=rnd(0,24),z=rnd(-26,26);rainPos.set([x,y,z,x+.03,y+.6,z],i*6)}
const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0x9fb0c8,transparent:true,opacity:.32,depthWrite:false}));rain.frustumCulled=false;OUT.add(rain);
const WIN={p:new V3(8.6,8.3,-162.6),w:1.4,h:2.3};
const winLit=plane(WIN.w,WIN.h,new THREE.MeshBasicMaterial({color:0xffc070}),WIN.p.x,WIN.p.y,WIN.p.z,0,OUT);winLit.visible=false;
const silTex=canvasTex(128,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#050302';g.beginPath();g.arc(64,72,22,0,7);g.fill();
 g.beginPath();g.moveTo(20,256);g.quadraticCurveTo(22,120,64,104);g.quadraticCurveTo(106,120,108,256);g.fill()});
const sil=plane(WIN.w*.75,WIN.h*.9,new THREE.MeshBasicMaterial({map:silTex,transparent:true}),WIN.p.x,WIN.p.y-.1,WIN.p.z+.03,0,OUT);sil.visible=false;
function setWorld(w){const out=w==='out';IN.visible=!out;OUT.visible=out;scene.fog=out?FOG_OUT:FOG_IN;moon.userData.base=out?.75:.12;hemi.intensity=out?.22:.3;
 baseFov=out?52:(camMode===2?55:camMode===1?70:62);applyFov();if(AC)rainG.gain.setTargetAtTime(out?.16:.035,AC.currentTime,.4);
 if(P.model)P.model.visible=!out&&camMode!==1;fireLight.intensity=out?0:9;carSpot.intensity=out?170:0;cone.visible=!out&&Q.cone}

/* ================= Carregamento GLB (meshopt + webp, ver CREDITS.md) ================= */
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
/* Progresso real do loading: bytes baixados dos modelos essenciais (pesos = tamanho real dos GLB). */
const ESS={mansion:1780196,ferrari:2196940,protagonist:545204,soldier:556740,zombie:2533592,zombie2:1729576,zombie3:825688,xbot:611424};
const ESS_TOTAL=Object.values(ESS).reduce((a,b)=>a+b,0),essGot={},essDone={};
function loadPctCalc(){let got=0;for(const k in ESS)got+=essDone[k]?ESS[k]:Math.min(essGot[k]||0,ESS[k]*.97);
 return Math.min(96,got/ESS_TOTAL*96)}
function reportLoad(status){const p=loadPctCalc();if(window.__loadUI)window.__loadUI.set(p,status);
 const l=$('loading');if(l&&!window.__gameReady)l.textContent='Carregando modelos 3D… '+Math.round(p)+'%'}
const G={},load=n=>G[n]||(G[n]=new Promise((res,rej)=>{loader.load('assets/models/'+n+'.glb?v=qual1',
 gl=>{if(ESS[n]){essDone[n]=1;reportLoad()}res(gl)},
 xhr=>{if(ESS[n]&&xhr.loaded){essGot[n]=xhr.loaded;reportLoad()}},
 err=>{delete G[n];rej(err)})}));
let loaded=0;const TOTAL=24;const prog=n=>{loaded++;if(n&&ESS[n]){essDone[n]=1}reportLoad()};
function envify(o,k){o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;[].concat(m.material).forEach(x=>{if(x&&'envMapIntensity'in x)x.envMapIntensity=k})}})}
function fit(src,{h,w,clone=true}={}){const o=clone?src.clone(true):src;const b=new THREE.Box3().setFromObject(o),s=b.getSize(new V3());
 o.scale.multiplyScalar(h?h/s.y:w/Math.max(s.x,s.z));const b2=new THREE.Box3().setFromObject(o),c=b2.getCenter(new V3());
 o.position.x-=c.x;o.position.z-=c.z;o.position.y-=b2.min.y;const g=new THREE.Group();g.add(o);return g}
function prop(name,tx,ty,o={}){return load(name).then(gl=>{const g=fit(gl.scene,o);g.position.set(o.x??wx(tx),o.y||0,o.z??wz(ty));g.rotation.y=o.rot||0;envify(g,o.env??.45);
 (o.out?OUT:IN).add(g);g.traverse(m=>{m.updateMatrix();m.matrixAutoUpdate=false});g.updateMatrixWorld(true);if(o.col)addCol(g.position.x,g.position.z,o.col[0],o.col[1]);return g})}
function rig(gl,height,turn=0){const o=SkeletonUtils.clone(gl.scene);o.rotation.y=turn;const w=new THREE.Group();w.add(o);w.updateMatrixWorld(true);
 const bb=new THREE.Box3(),v=new V3();let n=0;o.traverse(b=>{if(b.isBone){b.getWorldPosition(v);bb.expandByPoint(v);n++}});if(n<3)bb.setFromObject(o);
 const sz=bb.getSize(new V3()),c=bb.getCenter(new V3());w.scale.setScalar(height/Math.max(sz.y*(n<3?1:1.06),1e-3));
 o.position.x-=c.x;o.position.z-=c.z;o.position.y-=bb.min.y;
 o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false}});w.rotation.order='YXZ';return w}
let CAR=null,carWheels=[],carSmoke=[],carV=0,carPrevV=0,carEngine=false,smokeT=0;
function makeWheel(x,z){const g=new THREE.Group();g.position.set(x,.34,z);
 const tire=mesh(new THREE.CylinderGeometry(.34,.34,.26,22),std({color:0x0b0b0d,roughness:.95}),0,0,0,g,false);tire.rotation.z=PI/2;
 const hub=mesh(new THREE.CylinderGeometry(.2,.2,.27,18),std({color:0x8a8f96,roughness:.35,metalness:.85}),0,0,0,g,false);hub.rotation.z=PI/2;
 for(let i=0;i<5;i++){const sp=bx(0,0,0,.285,.07,.3,std({color:0x2a2d31,roughness:.4,metalness:.7}),g,false);sp.rotation.x=i*PI*2/5}
 CAR.add(g);carWheels.push(g);return g}
function updCar(dt){if(!CAR||!OUT.visible)return;
 if(carEngine||Math.abs(carV)>.4){smokeT-=dt*(6+Math.abs(carV)*2.2);
  if(smokeT<=0){smokeT=1;const pt=carSmoke.find(q=>q.life<=0);
   if(pt){const side=Math.random()<.5?-.42:.42;_v.set(side,.26,2.3);CAR.localToWorld(_v);
    pt.s.position.copy(_v);pt.life=pt.max=rnd(.9,1.7);
    pt.vel.set(rnd(-.25,.25)-Math.sin(CAR.rotation.y)*carV*.35,rnd(.7,1.3),rnd(-.25,.25)-Math.cos(CAR.rotation.y)*carV*.35);
    pt.s.visible=true}}}
 for(const pt of carSmoke){if(pt.life<=0)continue;pt.life-=dt;if(pt.life<=0){pt.s.visible=false;continue}
  const k=1-pt.life/pt.max;pt.s.position.addScaledVector(pt.vel,dt);pt.vel.y+=dt*.55;pt.vel.multiplyScalar(1-dt*.9);
  const sc=.28+k*1.5;pt.s.scale.set(sc,sc,1);pt.s.material.opacity=.34*(1-k)*(k<.15?k/.15:1);pt.s.material.rotation+=dt*pt.spin}}
const READY0=load('mansion').then(gl=>{prog('mansion');const m=fit(gl.scene,{w:36,clone:false});m.position.set(0,0,-168);envify(m,.35);OUT.add(m)}).catch(()=>{});
load('ferrari').then(gl=>{prog('ferrari');CAR=fit(gl.scene,{w:4.5,clone:false});envify(CAR,1);OUT.add(CAR);
 ['wheel_fl','wheel_fr','wheel_rl','wheel_rr'].forEach(n=>{const w=CAR.getObjectByName(n);if(w)carWheels.push(w)});
 if(!carWheels.length)[[-.82,-1.42],[.82,-1.42],[-.82,1.42],[.82,1.42]].forEach(([x,z])=>makeWheel(x,z));
 [-.42,.42].forEach(x=>{const tip=mesh(new THREE.CylinderGeometry(.045,.05,.16,10),std({color:0x3a3d40,roughness:.3,metalness:.9}),x,.26,2.26,CAR,false);tip.rotation.x=PI/2});
 for(let i=0;i<(MOBILE?16:28);i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:0x9aa0a8,transparent:true,opacity:0,depthWrite:false}));
  sp.visible=false;OUT.add(sp);carSmoke.push({s:sp,life:0,max:1,vel:new V3(),spin:rnd(-1.4,1.4)})}
 const sh=plane(2.4,5,new THREE.MeshBasicMaterial({map:tex('car_ao.webp'),transparent:true,depthWrite:false,blending:THREE.MultiplyBlending,premultipliedAlpha:true,toneMapped:false}),0,.015,0,-PI/2,CAR);sh.receiveShadow=false;
 [-.62,.62].forEach(x=>{mesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshBasicMaterial({color:0xfff8e6}),x,.68,-2.12,CAR,false);const hg=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:0xffe9bb,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.8}));hg.scale.setScalar(1.1);hg.position.set(x,.68,-2.25);CAR.add(hg);bx(x,.78,2.2,.3,.07,.04,new THREE.MeshBasicMaterial({color:0xff1a10}),CAR,false)});
 carSpot.position.set(0,.75,-2.2);carSpot.target.position.set(0,-.4,-18);CAR.add(carSpot,carSpot.target);setCar(EX.car.x,EX.car.z,0,0,0)}).catch(()=>{});
function setCar(x,z,rot,v,dt){if(!CAR)return;const acc=dt>0?(v-carPrevV)/dt:0;carPrevV=v;carV=v;
 CAR.position.set(x,carEngine?.006+Math.sin(TT*47)*.004:0,z);CAR.rotation.y=rot;
 CAR.rotation.x=lerp(CAR.rotation.x,clamp(-acc*.006,-.035,.05),.18);
 CAR.rotation.z=Math.sin(TT*39)*.0025*(carEngine?1:0)+clamp(v*.0012,-.02,.02);
 carWheels.forEach(w=>w.rotation.x-=v*(dt||0)/.34)}
const P={pos:new V3(wx(2.4),0,wz(3)),yaw:PI/2,hp:100,ammo:6,reserve:0,weapon:'pistol',weapons:{pistol:true},wammo:{shotgun:[0,0],winchester:[0,0],flame:[0,0]},swing:0,herbs:0,pills:0,keys:{},docs:{},fuse:false,light:true,cool:0,reload:0,aimT:0,aimW:0,hurt:0,dead:0,stepT:0,speed:0,recoil:0,model:null};
let ZP=null,ZPS=[],MP=null,ghost=null,enemies=[],gun=null,vgun=null,camMode=0;
/* ===== Escolha de protagonista (salva) ===== */
const CHARACTERS={
 civil:{name:'Civil',file:'protagonist',turn:0,walkG:1.05,runG:2.0,desc:'Jaqueta e óculos. O irmão que voltou para buscar Rafael.',icon:'🧥'},
 soldier:{name:'Soldier',file:'soldier',turn:PI,walkG:1.35,runG:2.6,desc:'Equipamento tático completo. Pronto para o pior.',icon:'🪖'},
 manequim:{name:'Manequim',file:'xbot',turn:0,walkG:1.3,runG:2.6,desc:'O manequim da mansão... andando. Não pergunte.',icon:'🗿'}};
let charChoice='civil';try{charChoice=localStorage.getItem('ms-personagem')||'civil'}catch(e){}
if(!CHARACTERS[charChoice])charChoice='civil';
function normalizeRig(gl){gl.scene.traverse(o=>{if(o.name)o.name=o.name.replace(/:/g,'')});
 gl.animations.forEach(a=>{a.name=a.name.charAt(0).toUpperCase()+a.name.slice(1)});return gl}
function setupPlayer(gl,turn){const s=normalizeRig(gl);
 if(P.model)IN.remove(P.model);
 const w=rig(s,1.8,turn);w.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=true;
  if(charChoice==='manequim')[].concat(m.material).forEach(x=>{if(x){x.roughness=.32;x.metalness=.05}});
  if(charChoice==='civil')[].concat(m.material).forEach(x=>{if(x&&x.color)x.color.multiplyScalar(1.12)});[].concat(m.material).forEach(x=>{if(x&&'envMapIntensity'in x){x.envMapIntensity=.55;x.roughness=Math.min(x.roughness??.8,.82)}})}});
 P.model=w;IN.add(w);P.mixer=new THREE.AnimationMixer(w);
 const A=n=>{const c=s.animations.find(a=>a.name===n);if(!c)return null;const a=P.mixer.clipAction(c);a.play();a.setEffectiveWeight(n==='Idle'?1:0);return{a,w:n==='Idle'?1:0}};
  P.anims={idle:A('Idle'),walk:A('Walk'),run:A('Run')};
  const clipAct=re=>{const c=s.animations.find(a=>re.test(a.name));if(!c)return null;const a=P.mixer.clipAction(c);a.play();a.setEffectiveWeight(0);return{a,w:0}};
  P.anims.sneak=clipAct(/sneak|crouch/i);P.anims.getUp=clipAct(/getting.?up/i);
  if(P.anims.getUp){P.anims.getUp.a.setLoop(THREE.LoopOnce);P.anims.getUp.a.clampWhenFinished=true}
 const B=n=>w.getObjectByName('mixamorig'+n);
 P.b={rA:B('RightArm'),rF:B('RightForeArm'),rH:B('RightHand'),lA:B('LeftArm'),lF:B('LeftForeArm'),lH:B('LeftHand'),sp:B('Spine1'),head:B('Head'),hips:B('Hips'),lFoot:B('LeftFoot'),rFoot:B('RightFoot'),lToe:B('LeftToeBase'),rToe:B('RightToeBase')};P.groundY=0;
 return w}
async function chooseCharacter(key){if(!CHARACTERS[key])return;charChoice=key;
 try{localStorage.setItem('ms-personagem',key)}catch(e){}
 const c=CHARACTERS[key];setupPlayer(await load(c.file),c.turn);updateCharUI()}
const blobShadow=new THREE.Mesh(new THREE.CircleGeometry(.42,24),new THREE.MeshBasicMaterial({map:softTex,color:0x000000,transparent:true,opacity:.5,depthWrite:false}));
blobShadow.rotation.x=-PI/2;blobShadow.position.y=.015;blobShadow.renderOrder=1;IN.add(blobShadow);
let previewOn=false;const previewLight=new THREE.PointLight(0xffd9a0,0,9,1.6);scene.add(previewLight);
function setPreview(on){previewOn=on;
 if(on){setWorld('in');state.mode='preview';previewLight.intensity=14;P.pos.set(FX,0,FZ+2.6);P.yaw=PI;P.speed=0;
  if(P.model)P.model.visible=true;$('start').classList.add('hidden');$('charPanel').classList.remove('hidden')}
 else{state.mode='title';previewLight.intensity=0;setWorld('out');$('charPanel').classList.add('hidden');$('start').classList.remove('hidden')}}
function updateCharUI(){const b=$('btnChar');if(b)b.textContent='👤 PERSONAGEM: '+CHARACTERS[charChoice].name.toUpperCase();
 document.querySelectorAll('[data-char]').forEach(el=>{const on=el.dataset.char===charChoice;
  el.style.borderColor=on?'#ffd98a':'rgba(190,160,110,.4)';el.style.background=on?'rgba(80,55,15,.85)':'rgba(10,10,14,.85)'})}
function buildCharUI(){const menu=document.querySelector('#start .menu');if(!menu||$('btnChar'))return;
 const btn=document.createElement('button');btn.className='play';btn.id='btnChar';
 btn.style.background='rgba(20,16,28,.9)';menu.insertBefore(btn,$('loading'));
 const panel=document.createElement('div');panel.id='charPanel';panel.className='screen hidden';
 panel.style.cssText='position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:18px;background:linear-gradient(transparent 45%,rgba(0,0,0,.88))';
 panel.innerHTML='<h2 style="margin:0 0 4px;letter-spacing:.14em">ESCOLHA O PROTAGONISTA</h2>'+
  '<div class="small" style="margin-bottom:12px">Preview ao vivo na lareira • escolha salva no aparelho</div>'+
  '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;max-width:640px">'+
  Object.entries(CHARACTERS).map(([k,c])=>`<button data-char="${k}" style="width:180px;padding:14px 10px;border:2px solid rgba(190,160,110,.4);border-radius:12px;color:#e8e0d0;font-family:Georgia,serif;cursor:pointer">
   <div style="font-size:30px">${c.icon}</div><div style="font-size:17px;letter-spacing:.08em;margin:4px 0">${c.name}</div>
   <div style="font-size:12px;opacity:.85;line-height:1.35">${c.desc}</div></button>`).join('')+'</div>'+
  '<button id="btnCharBack" class="play" style="margin-top:16px;min-width:220px">CONFIRMAR</button>';
 document.body.appendChild(panel);
 btn.addEventListener('click',()=>setPreview(true));
 panel.querySelectorAll('[data-char]').forEach(el=>el.addEventListener('click',()=>chooseCharacter(el.dataset.char)));
 $('btnCharBack').addEventListener('click',()=>setPreview(false));
 updateCharUI()}
const READY=Promise.all([READY0,load(CHARACTERS[charChoice].file).then(g=>({g,turn:CHARACTERS[charChoice].turn})).catch(()=>load('soldier').then(g=>({g,turn:PI}))),load('zombie'),load('xbot'),load('zombie2').catch(()=>null),load('zombie3').catch(()=>null)]).then(([,sg,z,x,z2,z3])=>{prog(CHARACTERS[charChoice].file);prog('zombie');prog('xbot');prog('zombie2');prog('zombie3');
 setupPlayer(sg.g,sg.turn);
 gun=makeGun();IN.add(gun);vgun=makeGun(1.7);setTimeout(()=>refreshWeapon(),0);bx(0,-.09,-.03,.07,.08,.09,std({color:0xa8775a,roughness:.6,envMapIntensity:1.2}),vgun,false);bx(0,-.1,-.2,.11,.12,.3,std({color:0x1d2228,roughness:.9,envMapIntensity:1.2}),vgun,false);vgun.position.set(.19,-.2,-.42);vgun.rotation.y=PI;vgun.visible=false;camera.add(vgun);
 ZP={gl:z,proto:rig(z,1.85)};ZP.proto.traverse(m=>{if(m.isMesh)[].concat(m.material).forEach(x=>{x.color&&x.color.multiplyScalar(.3);x.roughness=Math.max(x.roughness||0,.8);x.metalness=0})});MP={gl:x,proto:rig(x,1.8)};
 ZPS=[ZP];[z2,z3].forEach(g=>{if(g){const pr=rig(g,1.85);pr.traverse(m=>{if(m.isMesh)[].concat(m.material).forEach(x=>{if(x.color)x.color.multiplyScalar(.35);x.roughness=Math.max(x.roughness||0,.85);x.metalness=0})});ZPS.push({gl:g,proto:pr})}});
 ghost=SkeletonUtils.clone(ZP.proto);ghost.traverse(m=>{if(m.isMesh){m.material=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.7});m.castShadow=false}});ghost.visible=false;IN.add(ghost);
 spawnAll([]);try{renderer.compile(scene,camera)}catch(e){}
 window.__gameReady=true;if(window.__loadUI)window.__loadUI.set(100,'Pronto. A porta está aberta.');
 const l=$('loading');if(l)l.textContent='Pronto. Toque para entrar.';const b=$('btnStart');if(b&&b.textContent==='CARREGANDO…')b.textContent='ENTRAR NA MANSÃO';
 buildCharUI();setTimeout(loadProps,TEST?0:600)});
function loadProps(){const J=[
 ['car',0,0,{w:4.6,x:wx(33),z:wz(3),rot:PI/2+.08,col:[4.6,2]}],
 ['living-room',25.6,12,{w:5.2,rot:PI/2,col:[4.6,2.2]}],
 ['haunted-house',14.5,4.3,{w:1.1,y:.95}],['sofa',4.5,3.5,{w:2.3,rot:PI,col:[2.3,1]}],['sofa',27.8,13.3,{w:2.2,rot:PI,col:[2.2,1]}],
 ['chair',1.3,4.6,{h:1.05,rot:PI/2}],['chair',2.7,4.6,{h:1.05,rot:-PI/2}],['chair',21,2.1,{h:1.05}],
 ['chair',14.7,11.2,{h:1.05}],['chair',16,11.2,{h:1.05}],['chair',17.3,11.2,{h:1.05}],['chair',14.7,12.8,{h:1.05,rot:PI}],['chair',16,12.8,{h:1.05,rot:PI}],['chair',17.3,12.8,{h:1.05,rot:PI}],
 ['candle',15.3,12,{h:.36,y:.84}],['candle',16.8,11.8,{h:.36,y:.84}],['candle',19.9,22.2,{h:.36,y:.9,z:edge.s(22)-.35}],['candle',21.1,22.2,{h:.36,y:.9,z:edge.s(22)-.35}],
 ['lantern',11.1,3.4,{h:.55,y:.82}],['lantern',8.9,20.1,{h:.5,y:.82}],['lantern',30.7,19.7,{h:.45,y:.82}],
 ['corset',8.8,10.9,{h:1.7,rot:-.5,col:[.6,.6]}],['skull',20.5,22.2,{h:.28,y:.9,z:edge.s(22)-.35,rot:-.3}],['skull',21.6,3.1,{h:.22,y:.84,rot:.6}],
 ['camera',18,1.6,{h:1.7,rot:.6,col:[.7,.7]}],['haunted-house',0,0,{w:.01,x:9e3,z:0}],
 ['piano',29.5,11,{w:1.6,rot:PI,col:[1.6,1.4]}],['bed',3,12,{w:1.7,rot:PI/2,col:[1.7,2.2]}],['bed',32.5,20.5,{w:1.7,rot:-PI/2,col:[1.7,2.2]}],
 ['chandelier',3.5,3,{w:1.1,y:2.1}],['chandelier',16,12,{w:1,y:2.15}],
 ['clock',6.3,1.6,{h:2.1,rot:PI,col:[.7,.5]}],['clock',19,7.6,{h:2.1,rot:PI,col:[.7,.5]}],
 ['stove',7,21.5,{w:1.1,rot:0,col:[1.1,.8]}],['coffee-mill',9.5,21.3,{h:.45,y:.9}]];
 J.forEach(([n,tx,ty,o])=>prop(n,tx,ty,o).then(prog).catch(()=>{}));
 load('car').then(()=>{garageSpot.intensity=26});}
function makeGun(env=.9){const g=new THREE.Group(),m=std({color:0x2a2c30,metalness:.85,roughness:.35,envMapIntensity:env});
 bx(0,.03,.07,.034,.045,.21,m,g,false);const gr=bx(0,-.035,0,.03,.1,.045,std({color:0x2a1a12,roughness:.7}),g,false);gr.rotation.x=-.25;bx(0,-.005,.05,.012,.03,.05,m,g,false);
 g.userData.muzzle=new V3(0,.035,.18);return g}

/* ================= Itens, documentos e puzzles ================= */
const DOCS={
 note:{t:'Bilhete rasgado',b:'“A chave de bronze está no quarto oeste. O fusível, na biblioteca.”\n\n— R.'},
 d1:{t:'Diário de Rafael — pág. 1',b:'Dia 1. Voltei para vender a casa. O corretor nem quis passar do portão.\nÀ noite ouço passos no corredor norte. Quando o gerador liga, as luzes piscam... e alguma coisa responde lá embaixo.\nTirei o fusível do gerador e escondi aqui na biblioteca. Melhor deixar a casa no escuro.'},
 d2:{t:'Diário de Rafael — pág. 2',b:'Dia 2. Eles dormem no escuro. A luz os acorda.\nTranquei a chave da saída no cofre do escritório. A combinação é a hora em que o relógio do corredor parou — a noite em que tudo começou. Quatro números.'},
 d3:{t:'Diário de Rafael — pág. 3',b:'Dia 3. O círculo do porão não é decoração. O vovô sabia de tudo.\nSe alguém achar isto: não religue o gerador. E se religou... corra.\nEu vou descer. É lá que a casa começa — e é lá que ela precisa terminar.'},
 carta:{t:'Carta do patriarca (1923)',b:'Aos que herdarem esta casa:\nO pacto foi selado sob o porão. Enquanto a luz não tocar os que dormem, a família prosperará.\nNunca, jamais, acendam todas as luzes ao mesmo tempo.\n— A. V.'},
 jornal:{t:'Recorte de jornal (1987)',b:'GAZETA DA SERRA — 14 de março de 1987\nFamília desaparece em mansão da serra. A polícia encontrou o gerador desligado e todas as portas trancadas por dentro. Nenhum corpo foi encontrado. Vizinhos relatam luzes acendendo sozinhas nas noites de tempestade.'}};
const ITEMS=[
 {id:'note',k:'doc',tx:2.1,ty:4.6,y:.83,name:'Bilhete rasgado'},{id:'bronze',k:'key',tx:1.4,ty:10.9,y:.61,name:'Chave de Bronze'},
 {id:'ammo',k:'ammo',n:6,tx:8,ty:7.7,name:'Munição (+6)'},{id:'herb',k:'herb',tx:9,ty:13.4,name:'Erva medicinal'},
 {id:'fuse',k:'fuse',tx:11.9,ty:3.5,y:.83,name:'Fusível'},{id:'d1',k:'doc',tx:12.4,ty:3.75,y:.83,name:'Diário de Rafael (1)'},
 {id:'ammo',k:'ammo',n:6,tx:18,ty:17.2,name:'Munição (+6)'},{id:'silver',k:'key',tx:37.3,ty:13.4,y:.61,name:'Chave de Prata'},
 {id:'herb',k:'herb',tx:28.3,ty:13.4,name:'Erva medicinal'},{id:'ammo',k:'ammo',n:8,tx:31.2,ty:21.5,name:'Munição (+8)'},
 {id:'d2',k:'doc',tx:16.9,ty:12.15,y:.85,name:'Diário de Rafael (2)'},{id:'d3',k:'doc',tx:19,ty:19.75,name:'Diário de Rafael (3)'},
 {id:'carta',k:'doc',tx:20.6,ty:3.1,y:.85,name:'Carta do patriarca'},{id:'jornal',k:'doc',tx:29.6,ty:11,y:.65,name:'Recorte de jornal'},
 {id:'pills',k:'pills',tx:7.6,ty:22.2,y:.95,name:'Analgésicos'},{id:'pills',k:'pills',tx:31.2,ty:19.7,y:.82,name:'Analgésicos'},
 {id:'ammo',k:'ammo',n:6,tx:14.5,ty:20.5,name:'Munição (+6)'},
 {id:'knife',k:'weapon',w:'knife',tx:9.5,ty:21.8,y:.95,name:'Faca de cozinha'},
 {id:'bat',k:'weapon',w:'bat',tx:3.2,ty:13.6,name:'Taco de beisebol'},
 {id:'shotgun',k:'weapon',w:'shotgun',tx:34,ty:4.4,name:'Escopeta'},
 {id:'shells',k:'wammo',w:'shotgun',n:6,tx:35.2,ty:4.4,name:'Cartuchos de escopeta (+6)'},
 {id:'winchester',k:'weapon',w:'winchester',tx:24.5,ty:3.2,y:.85,name:'Winchester'},
 {id:'rifleammo',k:'wammo',w:'winchester',n:8,tx:25.4,ty:3.2,y:.85,name:'Munição Winchester (+8)'},
 {id:'flame',k:'weapon',w:'flame',tx:35.5,ty:13.4,name:'Lança-chamas'},
 {id:'fuel',k:'wammo',w:'flame',n:60,tx:34.4,ty:13.4,name:'Combustível (+60)'},
 {id:'shells2',k:'wammo',w:'shotgun',n:4,tx:16,ty:11.4,y:.85,name:'Cartuchos (+4)'}];
const paperTex=canvasTex(64,80,(g)=>{g.fillStyle='#d8c9a3';g.fillRect(0,0,64,80);g.strokeStyle='rgba(50,36,22,.7)';for(let y=12;y<72;y+=7){g.beginPath();g.moveTo(8,y);g.lineTo(20+Math.random()*36,y);g.stroke()}});
const glintMat=new THREE.SpriteMaterial({map:glintTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});
let items=[];
function itemMesh(d){const g=new THREE.Group();let m=new THREE.Group();
 if(d.k==='key'){const mt=d.id==='silver'?MAT.steel:MAT.brass;const r=mesh(new THREE.TorusGeometry(.06,.015,8,18),mt,0,0,0,m,false);r.rotation.x=PI/2;mesh(new THREE.CylinderGeometry(.012,.012,.18,8),mt,0,0,.12,m,false).rotation.x=PI/2;bx(.03,0,.19,.05,.012,.03,mt,m,false);m.position.y=.01}
 else if(d.k==='herb'){cy(0,.1,0,.1,.08,.2,std({color:0x6b3b22}),m);for(let i=0;i<7;i++){const l=mesh(new THREE.ConeGeometry(.05,.3,6),std({color:0x2e6d32,roughness:.9}),(Math.random()-.5)*.12,.3,(Math.random()-.5)*.12,m,false);l.rotation.z=(Math.random()-.5)*.8}}
 else if(d.k==='fuse'){cy(0,.05,0,.04,.04,.18,std({color:0xb91c1c,roughness:.4}),m).rotation.z=PI/2;[-.1,.1].forEach(x=>cy(x,.05,0,.045,.045,.03,MAT.brass,m).rotation.z=PI/2)}
 else if(d.k==='doc'){const p=plane(.21,.28,std({map:paperTex,roughness:1}),0,.005,0,-PI/2,m);p.rotation.z=Math.random()-.5}
 else if(d.k==='pills'){cy(0,.07,0,.035,.035,.12,std({color:0xe8e4da,roughness:.4}),m);cy(0,.14,0,.037,.037,.03,std({color:0xa01818}),m)}
 else if(d.k==='weapon'||d.k==='wammo'){m.add(makeWeaponMesh(d.w));m.rotation.y=.6;if(d.k==='wammo')m.scale.setScalar(.7)}
 else{bx(0,.08,0,.26,.16,.16,std({color:0x3a4250,roughness:.6}),m);for(let i=0;i<4;i++)cy(-.08+i*.055,.19,0,.012,.012,.06,MAT.brass,m,6)}
 g.add(m);const s=new THREE.Sprite(glintMat);s.scale.setScalar(.32);s.position.y=.28;g.add(s);g.userData.s=s;
 g.position.set(wx(d.tx),d.y||.01,wz(d.ty));IN.add(g);return g}
function buildItems(taken){items.forEach(i=>IN.remove(i.g));items=ITEMS.map((d,i)=>({d,i,g:itemMesh(d),taken:false}));
 (taken||[]).forEach(i=>{if(items[i]){items[i].taken=true;items[i].g.visible=false}})}
const ENDINGS={A:{title:'VOCÊ ESCAPOU',tag:'FINAL — A FUGA'},
 B:{title:'O PACTO DESFEITO',tag:'FINAL VERDADEIRO',text:'Na estrada, olhei pelo retrovisor: todas as janelas da mansão acenderam ao mesmo tempo... e se apagaram, uma a uma. Rafael desceu ao porão e terminou o que o nosso avô começou. A casa finalmente dormia. E, pela primeira vez em três dias, o rádio ficou em silêncio.'},
 C:{title:'SEM DEIXAR RASTROS',tag:'FINAL FANTASMA',text:'Saí sem disparar um único tiro. As criaturas nunca me viram... ou me deixaram ir. No retrovisor, uma silhueta acenou da janela. Rafael? Ou a casa, guardando o meu lugar para a próxima visita?'}};
const endingId=()=>['d1','d2','d3','carta'].every(k=>P.docs[k])?'B':state.shots===0?'C':'A';

/* ================= Inimigos: zumbis (Sketchfab) e manequins (estilo Silent Hill) ================= */
const SPAWNS=[['z',17,7.5],['z',30,8],['z',13,16.5],['z',25,16.5],['z',37,11],['z',22,20.5],['z',23,4.2],['m',9,16.5],['m',34,19.8]];
function spawnAll(dead){enemies.forEach(e=>IN.remove(e.obj));enemies=[];if(!ZP)return;
 SPAWNS.forEach(([t,tx,ty],i)=>{const pr=t==='z'?(ZPS[i%ZPS.length]||ZP):MP,obj=SkeletonUtils.clone(pr.proto);obj.rotation.order='YXZ';obj.position.set(wx(tx),0,wz(ty));IN.add(obj);
  const mixer=new THREE.AnimationMixer(obj),clips=pr.gl.animations,clip=clips.find(c=>/^(walk|Walk1|mixamo\.com)$/i.test(c.name))||clips[0];
  const act=clip?mixer.clipAction(clip):null;if(act){act.play();act.time=Math.random()*clip.duration}
  const atkClip=clips.find(c=>/attack|bite|grab/i.test(c.name)),atkAct=atkClip&&atkClip!==clip?mixer.clipAction(atkClip):null;
  if(atkAct){atkAct.play();atkAct.setEffectiveWeight(0)}
  const idleClip=clips.find(c=>/^idle$/i.test(c.name)),idleAct=idleClip&&idleClip!==clip?mixer.clipAction(idleClip):null;
   if(idleAct){idleAct.play();idleAct.setEffectiveWeight(0)}
   const guClip=clips.find(c=>/getting.?up|stand.?up/i.test(c.name)),guAct=guClip&&guClip!==clip?mixer.clipAction(guClip):null;
   if(guAct){guAct.setLoop(THREE.LoopOnce);guAct.clampWhenFinished=true}
  const e={t,obj,mixer,act,hp:Math.round((t==='z'?5:7)*DF().hp),max:Math.round((t==='z'?5:7)*DF().hp),sleep:t==='z'&&SLEEP.has(i)&&!dead.includes(i),h:t==='z'?1.85:1.8,rad:.38,yaw:rnd(0,PI*2),st:'patrol',lk:new THREE.Vector2(),home:roomAt(tx,ty),wp:null,wait:rnd(0,3),think:0,next:null,
   cool:0,atk:0,hit:false,stag:0,slow:0,groan:rnd(2,8),dead:dead.includes(i),fall:0,side:i%2?1:-1,dmg:t==='z'?14:20,lost:0,creak:0,idx:i,seen:false,atkAct,idleAct,guAct,ts:1,aw:0,iw:0};
  if(e.dead){e.fall=1;obj.rotation.x=-PI/2;obj.position.y=.12}enemies.push(e)})}
const DX=[1,-1,0,0,1,1,-1,-1],DY=[0,0,1,-1,1,-1,1,-1],prevA=new Int32Array(MW*MH),queue=new Int32Array(MW*MH);
function nav(sx,sy,gx,gy){if(sx===gx&&sy===gy)return -1;prevA.fill(-1);let h=0,t=0;const s=sy*MW+sx,goal=gy*MW+gx;queue[t++]=s;prevA[s]=s;
 while(h<t){const c=queue[h++];if(c===goal)break;const cx=c%MW,cy0=(c/MW)|0;
  for(let k=0;k<8;k++){const dx=DX[k],dy=DY[k],nx=cx+dx,ny=cy0+dy;if(nx<0||ny<0||nx>=MW||ny>=MH)continue;const n=ny*MW+nx;
   if(prevA[n]!==-1||solid(nx,ny)||dx&&dy&&(solid(cx+dx,cy0)||solid(cx,cy0+dy)))continue;prevA[n]=c;queue[t++]=n}}
 if(prevA[goal]===-1)return -1;let c=goal;while(prevA[c]!==s)c=prevA[c];return c}
function nextStep(e,tx,tz){const o=e.obj.position;if(Math.hypot(tx-o.x,tz-o.z)<7&&los(o.x,o.z,tx,tz,.32))return{x:tx,z:tz};
 const n=nav(tileX(o.x),tileY(o.z),tileX(tx),tileY(tz));return n<0?{x:tx,z:tz}:{x:wx(n%MW),z:wz((n/MW)|0)}}
function randTile(ri){const R=ROOMS[ri<0?4:ri].r;for(let k=0;k<12;k++){const x=Math.floor(rnd(R[0],R[2]+1)),y=Math.floor(rnd(R[1],R[3]+1));
 if(!solid(x,y)&&!collides(wx(x),wz(y),.3))return new THREE.Vector2(wx(x)+rnd(-.3,.3),wz(y)+rnd(-.3,.3))}return null}
function hearNoise(radius){for(const e of enemies){if(e.dead||e.t!=='z')continue;const d=e.obj.position.distanceTo(P.pos);
 if(d<radius){e.lk.set(P.pos.x,P.pos.z);e.st=d<radius*.5?'chase':'alert';e.lost=0}}}
const ndc=new V3();
function onScreen(e){ndc.copy(e.obj.position);ndc.y=1.1;ndc.project(camera);return ndc.z<1&&Math.abs(ndc.x)<1.08&&Math.abs(ndc.y)<1.1}
function moveTo(e,tx,tz,speed,dt){if(speed<=0)return;if(e.think<=0){e.think=.45;e.next=nextStep(e,tx,tz)}const n=e.next||{x:tx,z:tz},o=e.obj.position;
 const ax=n.x-o.x,az=n.z-o.z,al=Math.hypot(ax,az);if(al<.08){e.think=0;return}
 const ox0=o.x,oz0=o.z;moveCircle(o,ax/al*speed*dt,az/al*speed*dt,e.rad||.32);e.realSp=dt>0?Math.hypot(o.x-ox0,o.z-oz0)/dt:0;
 e.yaw=angLerp(e.yaw,Math.atan2(ax,az),1-Math.pow(.004,dt));
 for(const o2 of enemies){if(o2===e||o2.dead)continue;const sx=o.x-o2.obj.position.x,sz=o.z-o2.obj.position.z,sd=Math.hypot(sx,sz);
  if(sd>0&&sd<.75)moveCircle(o,sx/sd*.02,sz/sd*.02,e.rad||.34)}
 const pdx=o.x-P.pos.x,pdz=o.z-P.pos.z,pd=Math.hypot(pdx,pdz);
 if(pd>0&&pd<.72)moveCircle(o,pdx/pd*.03,pdz/pd*.03,e.rad||.34)}
function updEnemy(e,dt){const o=e.obj.position;
 if(e.dead){if(e.fall<1){e.fall=Math.min(1,e.fall+dt*1.7);e.obj.rotation.x=-PI/2*ease(e.fall);o.y=.12*e.fall;if(e.fall>=1)decal(o.x,o.z,1.3)}return}
 const dx=P.pos.x-o.x,dz=P.pos.z-o.z,d=Math.hypot(dx,dz);e.cool-=dt;
 if(e.burn>0){e.burn-=dt;e.burnT=(e.burnT||0)-dt;if(e.burnT<=0){e.burnT=.5;e.hp-=1;
  bloodBurst(_v.set(o.x,1.1,o.z),22);if(e.hp<=0&&!e.dead){e.dead=true;state.kills++}}}
 e.obj.rotation.z=Math.sin(TT*2.1+e.idx*1.7)*.055;e.obj.rotation.x=-e.stag*.5+Math.sin(TT*1.4+e.idx)*.03;e.stag=Math.max(0,e.stag-dt);e.slow=Math.max(0,e.slow-dt);e.think-=dt;e.groan-=dt;e.creak-=dt;
 if(e.t==='m'){/* manequim: só se move quando ninguém está olhando */
  e.seen=d<28&&onScreen(e)&&los(P.pos.x,P.pos.z,o.x,o.z)&&(P.light||d<4.5);
  if(!e.seen&&d<18&&!P.dead){moveTo(e,P.pos.x,P.pos.z,2.7*DF().sp*(state.power?1.1:1),dt);e.ts=lerp(e.ts,1.4,1-Math.pow(.01,dt));if(e.act)e.act.timeScale=e.ts;e.obj.rotation.z=Math.sin(TT*7+e.idx)*.04;e.mixer.update(dt);
   if(e.creak<=0&&d<11){creak(o.x,o.z);e.creak=rnd(1.2,2.6)}}
  if(d<1.25&&e.cool<=0&&!P.dead){e.cool=1.4;hurt(e.dmg,o)}
  e.obj.rotation.y=e.yaw;e.obj.rotation.x=-e.stag*.5;return}
 const sees=!P.dead&&d<(P.light?16:7)&&(d<3.5||Math.cos(Math.atan2(dx,dz)-e.yaw)>-.1)&&los(o.x,o.z,P.pos.x,P.pos.z);
 if(sees){e.st='chase';e.lk.set(P.pos.x,P.pos.z);e.lost=0}else if(e.st==='chase'&&(e.lost+=dt)>4)e.st='alert';
 if(e.st==='alert'&&Math.hypot(e.lk.x-o.x,e.lk.y-o.z)<.9){e.st='patrol';e.wait=2.5}
 let tx,tz,sp=0;
 if(e.st==='chase'){tx=P.pos.x;tz=P.pos.z;if(d>3){tx+=-dz/d*e.side*1.4;tz+=dx/d*e.side*1.4}sp=1.3}
 else if(e.st==='alert'){tx=e.lk.x;tz=e.lk.y;sp=1}
 else{e.wait-=dt;if(!e.wp||e.wait<=0&&Math.hypot(e.wp.x-o.x,e.wp.y-o.z)<.7){e.wp=randTile(e.home)||e.wp;e.wait=rnd(2,6)}if(e.wp){tx=e.wp.x;tz=e.wp.y;sp=Math.hypot(e.wp.x-o.x,e.wp.y-o.z)>.6?.55:0}}
 sp*=(state.power?1.15:1)*DF().sp*(e.slow>0?.5:1)*(e.stag>0?0:1);
 if(d<1.4&&e.cool<=0&&!P.dead){e.cool=1.25;e.atk=.55;e.hit=false}
 let lean=0;if(e.atk>0){e.atk-=dt;const k=1-e.atk/.55;lean=Math.sin(k*PI)*.38;sp=0;if(!e.hit&&k>.5){e.hit=true;if(d<1.75)hurt(e.dmg,o)}}
 if(sp>0)moveTo(e,tx,tz,sp,dt);if(e.st!=='patrol'&&d<5)e.yaw=angLerp(e.yaw,Math.atan2(dx,dz),1-Math.pow(.02,dt));
 e.obj.rotation.y=e.yaw;e.obj.rotation.x=lean-e.stag*.6;e.obj.rotation.z=sp>0?Math.sin(TT*(2.4+sp*1.8)+e.idx*1.7)*.055:0;
  e.ts=lerp(e.ts,sp>0?.3+(e.realSp||sp)*.55:.18,1-Math.pow(.01,dt));if(e.act)e.act.timeScale=e.ts;
  if(e.atkAct){e.aw=lerp(e.aw,e.atk>0?1:0,1-Math.pow(.0001,dt));e.atkAct.setEffectiveWeight(e.aw);if(e.act)e.act.setEffectiveWeight(1-e.aw*.85)}
  if(e.idleAct){e.iw=lerp(e.iw,sp<=0&&e.atk<=0?1:0,1-Math.pow(.005,dt));e.idleAct.setEffectiveWeight(e.iw);if(e.act&&!e.atkAct)e.act.setEffectiveWeight(1-e.iw*.8)}e.obj.visible=!MOBILE||d<27;if(!MOBILE||d<20||Q.fc%4===0)e.mixer.update(MOBILE&&d>=20?dt*4:dt);
 if(d<13&&e.groan<=0){groan(o.x,o.z);e.groan=rnd(3.5,8)}}
function separate(){for(let i=0;i<enemies.length;i++)for(let j=i+1;j<enemies.length;j++){const a=enemies[i],b=enemies[j];if(a.dead||b.dead)continue;
 const A=a.obj.position,B=b.obj.position,dx=B.x-A.x,dz=B.z-A.z,d=Math.hypot(dx,dz);if(d>0&&d<.8){const k=(.8-d)/2/d;
  if(!collides(A.x-dx*k,A.z-dz*k,.3)){A.x-=dx*k;A.z-=dz*k}if(!collides(B.x+dx*k,B.z+dz*k,.3)){B.x+=dx*k;B.z+=dz*k}}}}

/* ================= Áudio: posicional, rádio, tensão, passos por superfície ================= */
let AC=null,MASTER,NB,rainG,radioG,droneG;
function audio(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
 const comp=AC.createDynamicsCompressor();comp.connect(AC.destination);MASTER=AC.createGain();MASTER.gain.value=.9;MASTER.connect(comp);
 NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);{const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const loop=(type,f,q,g)=>{const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;s.connect(b);b.connect(g);g.connect(MASTER);s.start();return b};
 rainG=AC.createGain();rainG.gain.value=OUT.visible?.16:.035;loop('lowpass',1100,.5,rainG);
 radioG=AC.createGain();radioG.gain.value=0;loop('bandpass',1750,.7,radioG);
 droneG=AC.createGain();droneG.gain.value=0;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=130;lp.connect(droneG);droneG.connect(MASTER);
 (Q.tier===0?[41,61.7]:[41,41.6,61.7]).forEach(f=>{const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(lp);o.start()})}
function pan(x,z,y=1.5){const p=AC.createPanner();p.panningModel=MOBILE?'equalpower':'HRTF';p.distanceModel='inverse';p.refDistance=2;p.maxDistance=40;p.rolloffFactor=1.3;
 if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z);p.connect(MASTER);return p}
function tone(f,dur,type='sine',vol=.14,slide=0,dest){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);
 if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+slide),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(dest||MASTER);o.start();o.stop(t+dur+.02)}
function noiseB(dur,vol,fc,type='lowpass',dest,q=1){if(!AC)return;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=NB;f.type=type;f.frequency.value=fc;f.Q.value=q;
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(dest||MASTER);s.start(t,Math.random()*1.5,dur+.05);return f}
const sfx={pick:()=>{tone(660,.12);setTimeout(()=>tone(990,.16,'sine',.1),80)},locked:()=>{noiseB(.08,.18,500);tone(90,.15,'square',.08)},
 door:(x,z)=>{if(!AC)return;const d=pan(x,z);noiseB(.7,.2,280,'lowpass',d);tone(72,.7,'sawtooth',.07,-24,d);setTimeout(()=>noiseB(.2,.3,180,'lowpass',d),620)},
 shot:()=>{noiseB(.22,.65,3200);tone(110,.14,'square',.28,-70);setTimeout(()=>noiseB(.4,.14,800),95)},empty:()=>tone(900,.05,'square',.06),click:()=>tone(1500,.03,'square',.07),
 hit:(x,z)=>AC&&noiseB(.14,.3,700,'lowpass',pan(x,z,1.3)),hurt:()=>tone(190,.3,'sawtooth',.16,-95),power:()=>[220,330,440,660].forEach((f,i)=>setTimeout(()=>tone(f,.25,'sine',.12),i*110)),
 heal:()=>[523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,.2,'sine',.1),i*90)),thunder:()=>{noiseB(2.4,.34,170);noiseB(.5,.18,900)},beep:()=>tone(1250,.06,'square',.05),
 unlock:()=>{tone(800,.08,'square',.06);setTimeout(()=>tone(1200,.12,'square',.06),90);setTimeout(()=>noiseB(.3,.2,600),200)},buzz:()=>tone(110,.35,'sawtooth',.12)};
function groan(x,z){if(!AC)return;const d=pan(x,z,1.6);tone(rnd(70,105),rnd(.6,1.1),'sawtooth',.06,-28,d);noiseB(.5,.05,400,'bandpass',d,3)}
function creak(x,z){if(!AC)return;const d=pan(x,z,1);const f=noiseB(.5,.06,700,'bandpass',d,8);if(f)f.frequency.linearRampToValueAtTime(420,AC.currentTime+.5);tone(rnd(150,210),.45,'triangle',.03,40,d)}
function whisper(x,z){if(!AC)return;const d=pan(x,z,1.7);[0,.25].forEach(o=>setTimeout(()=>{const f=noiseB(1.3,.09,1100,'bandpass',d,5);if(f){f.frequency.linearRampToValueAtTime(2300,AC.currentTime+.6);f.frequency.linearRampToValueAtTime(900,AC.currentTime+1.3)}},o*1000))}
function footstep(run){const ri=roomAt(tileX(P.pos.x),tileY(P.pos.z)),f=ri>=0?ROOMS[ri].f:'wood',v=run?1.5:1;
 if(f==='marble'){noiseB(.04,.05*v,3000,'highpass');noiseB(.06,.05*v,800)}else if(f==='stone')noiseB(.07,.08*v,1250,'bandpass',null,.8);
 else{noiseB(.08,.07*v,520);tone(92,.06,'sine',.05*v);if(Math.random()<.1)creak(P.pos.x+rnd(-3,3),P.pos.z+rnd(-3,3))}}
function listen(){if(!AC)return;const L=AC.listener,p=camera.position;camera.getWorldDirection(_v3);
 if(L.positionX){L.positionX.value=p.x;L.positionY.value=p.y;L.positionZ.value=p.z;L.forwardX.value=_v3.x;L.forwardY.value=_v3.y;L.forwardZ.value=_v3.z;L.upX.value=0;L.upY.value=1;L.upZ.value=0}
 else{L.setPosition(p.x,p.y,p.z);L.setOrientation(_v3.x,_v3.y,_v3.z,0,1,0)}}
const music=v=>window.__music&&window.__music.set(v);
let engine=null;function engineOn(on){carEngine=on;if(!AC)return;if(on&&!engine){const o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();o.type='sawtooth';o.frequency.value=48;f.type='lowpass';f.frequency.value=380;g.gain.value=.08;o.connect(f);f.connect(g);g.connect(MASTER);o.start();engine={o,g}}
 else if(!on&&engine){engine.g.gain.setTargetAtTime(0,AC.currentTime,.4);const e=engine;setTimeout(()=>e.o.stop(),1500);engine=null}}

/* ================= Sangue ================= */
const bursts=[];
function bloodBurst(p,n=70){const geo=new THREE.BufferGeometry(),arr=new Float32Array(n*3),vel=[];for(let i=0;i<n;i++){arr.set([p.x,p.y,p.z],i*3);vel.push(new V3(rnd(-1.7,1.7),rnd(0,2.6),rnd(-1.7,1.7)))}
 geo.setAttribute('position',new THREE.BufferAttribute(arr,3));const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:0x8a0610,size:.06,transparent:true}));IN.add(pts);bursts.push({pts,vel,life:0});if(Math.random()<.6)decal(p.x+rnd(-.4,.4),p.z+rnd(-.4,.4),.6)}
function updBlood(dt){for(let i=bursts.length-1;i>=0;i--){const b=bursts[i];b.life+=dt;const a=b.pts.geometry.attributes.position.array;
 for(let j=0;j<b.vel.length;j++){b.vel[j].y-=7.5*dt;a[j*3]+=b.vel[j].x*dt;a[j*3+1]=Math.max(.03,a[j*3+1]+b.vel[j].y*dt);a[j*3+2]+=b.vel[j].z*dt}
 b.pts.geometry.attributes.position.needsUpdate=true;b.pts.material.opacity=Math.max(0,1-b.life/.9);if(b.life>.95){IN.remove(b.pts);b.pts.geometry.dispose();bursts.splice(i,1)}}}
const mflash=new THREE.Sprite(new THREE.SpriteMaterial({map:glintTex,color:0xffd090,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));mflash.scale.setScalar(.5);mflash.visible=false;scene.add(mflash);
const laser=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(),new V3(0,0,1)]),new THREE.LineBasicMaterial({color:0xff2a1a,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}));
laser.frustumCulled=false;laser.visible=false;scene.add(laser);
const dot=new THREE.Sprite(new THREE.SpriteMaterial({map:glintTex,color:0xff2010,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));dot.scale.setScalar(.09);dot.visible=false;scene.add(dot);

/* ================= UI ================= */
let msgT=0;function say(t,ms=3400){const m=$('msg');m.textContent=t;m.classList.add('show');clearTimeout(msgT);msgT=setTimeout(()=>m.classList.remove('show'),ms)}
let roomT=0;function toast(n){const r=$('room');r.textContent=n;r.classList.add('show');clearTimeout(roomT);roomT=setTimeout(()=>r.classList.remove('show'),2200)}
function objective(){const k=P.keys;let t;
 if(!k.bronze&&!state.doors.D)t='encontre a Chave de Bronze no Quarto Oeste.';else if(!state.doors.D)t='abra uma porta de bronze.';
 else if(!P.fuse&&!state.power)t='pegue o fusível na Biblioteca.';else if(!state.power)t='instale o fusível no gerador (Casa de Máquinas, leste).';
 else if(!k.silver&&!state.doors.S)t='ache a Chave de Prata na Casa de Máquinas.';else if(!state.doors.S)t='abra a porta de prata (Biblioteca → Escritório).';
 else if(!k.exitkey)t='abra o cofre do Escritório. A combinação está nos diários de Rafael.';else if(!state.doors.E)t='destranque a porta principal (Escritório → Garagem).';else t='FUJA pela garagem, a leste!';
 $('objective').textContent='Objetivo: '+t;hud()}
function hud(){const bw=$('btnWeapon');if(bw)bw.textContent=WEAPONS[P.weapon].icon;$('hpfill').style.width=Math.max(0,P.hp)+'%';$('ammo').textContent=`${WEAPONS[P.weapon].icon} ${WEAPONS[P.weapon].name} ${weaponAmmoText()}   🌿 ${P.herbs}   💊 ${P.pills}`;$('btfill').style.width=Math.round(BT.charge*100)+'%'}
function save(cp){try{localStorage.setItem(SAVE,JSON.stringify({v:2,dif:DIFF,ev:EV,cp,keys:P.keys,docs:P.docs,power:state.power,doors:state.doors,safe:state.safe,hp:P.hp,ammo:P.ammo,reserve:P.reserve,
 herbs:P.herbs,pills:P.pills,fuse:P.fuse,kills:state.kills,shots:state.shots,visited:[...state.visited],taken:items.filter(i=>i.taken).map(i=>i.i),dead:enemies.filter(e=>e.dead).map(e=>e.idx),
 pos:{x:P.pos.x,z:P.pos.z},yaw:P.yaw,ts:Date.now()}))}catch(e){}}
function checkpoint(id,after){if(state.cps[id]){if(after)after();return}state.cps[id]=true;save(id);state.mode='cutscene';
 if(window.__cutscene)window.__cutscene(id,()=>{if(state.mode==='cutscene')state.mode='play';objective();if(after)after()});else{state.mode='play';if(after)after()}}
function openUI(id){state.ui=id;$(id).classList.remove('hidden');aimHold=false;if(id==='inv')renderInv();if(id==='mapM')drawMap()}
function closeUI(){if(state.ui)$(state.ui).classList.add('hidden');state.ui=null}
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closeUI));
function readDoc(id){const d=DOCS[id];$('docT').textContent=d.t;$('docB').innerHTML=d.b.split('\n').map(l=>'<p>'+l+'</p>').join('');openUI('docM')}
function renderInv(){const rows=[],add=(n,d,btn='')=>rows.push(`<div class="item"><span><b>${n}</b><br><small>${d}</small></span>${btn}</div>`);
 add('🔫 Pistola',`${P.ammo} carregadas • ${P.reserve} na reserva`,P.ammo<6&&P.reserve?'<button class="use" data-u="reload">RECARREGAR</button>':'');
 add('🌿 Ervas medicinais',`${P.herbs} — recupera 45 de vida`,P.herbs?'<button class="use" data-u="herb">USAR</button>':'');
 add('💊 Analgésicos',`${P.pills} — recupera 25 na hora`,P.pills?'<button class="use" data-u="pills">USAR</button>':'');
 add('📻 Rádio de bolso','Chia quando algo se aproxima');
 if(P.keys.bronze)add('🗝️ Chave de Bronze','Abre portas de bronze');if(P.keys.silver)add('🔑 Chave de Prata','Abre portas de prata (com energia)');
 if(P.keys.exitkey)add('🗝️ Chave da Saída','Abre a porta principal');if(P.fuse)add('🔌 Fusível','Instale no gerador');
 Object.keys(DOCS).forEach(k=>{if(P.docs[k])add('📜 '+DOCS[k].t,'Documento',`<button class="use" data-d="${k}">LER</button>`)});
 $('invList').innerHTML=rows.join('');
 $('invList').querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{const u=b.dataset.u;
  if(u==='reload'){closeUI();reload();return}if(P.hp>=100){say('Vida cheia.');return}
  if(u==='herb'){P.herbs--;P.hp=Math.min(100,P.hp+45)}else{P.pills--;P.hp=Math.min(100,P.hp+25)}sfx.heal();hud();renderInv()});
 $('invList').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{closeUI();readDoc(b.dataset.d)})}
function drawMap(){const cv=$('mapCv'),g=cv.getContext('2d'),s=20,ox=0,oy=0;g.fillStyle='#07080a';g.fillRect(0,0,cv.width,cv.height);
 for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){const c=MAP[y][x];if(c==='#')continue;const r=roomAt(x,y);
  g.fillStyle='DSE'.includes(c)?(c==='D'?'#b8894a':c==='S'?'#aab4c0':'#c0392b'):c==='G'?'#3a6':r>=0&&state.visited.has(r)?'#4c5866':'#1f242b';
  g.globalAlpha='DSE'.includes(c)&&state.doors[c]?.45:1;g.fillRect(ox+x*s,oy+y*s,s-1,s-1)}g.globalAlpha=1;
 g.fillStyle='#ffd27a';items.forEach(it=>{if(it.taken)return;const r=roomAt(Math.floor(it.d.tx),Math.floor(it.d.ty));if(r>=0&&state.visited.has(r)){g.beginPath();g.arc(ox+it.d.tx*s+s/2,oy+it.d.ty*s+s/2,3,0,7);g.fill()}});
 g.font='11px Georgia';g.fillStyle='#e6d7b8';g.textAlign='center';const done=new Set();ROOMS.forEach((R,i)=>{if(!state.visited.has(i)||done.has(R.n))return;done.add(R.n);g.fillText(R.n,ox+((R.r[0]+R.r[2]+1)/2)*s,oy+((R.r[1]+R.r[3]+1)/2)*s+4)});
 const px=ox+(P.pos.x/TS+MW/2)*s,py=oy+(P.pos.z/TS+MH/2)*s;g.save();g.translate(px,py);g.rotate(-P.yaw);g.fillStyle='#ff3b30';g.beginPath();g.moveTo(0,9);g.lineTo(-6,-6);g.lineTo(6,-6);g.fill();g.restore()}
let code='';
function openPad(){code='';$('padD').textContent='_ _ _ _';const pad=$('pad');if(!pad.children.length){['1','2','3','4','5','6','7','8','9','⌫','0','OK'].forEach(k=>{const b=document.createElement('button');b.textContent=k;
  b.onclick=()=>{if(k==='⌫')code=code.slice(0,-1);else if(k==='OK')return tryCode();else if(code.length<4){code+=k;sfx.beep()}$('padD').textContent=(code+'____').slice(0,4).split('').join(' ')};pad.appendChild(b)})}openUI('padM')}
function tryCode(){if(code==='0315'){sfx.unlock();closeUI();state.safe=true;P.keys.exitkey=true;say('Clique. O cofre abre: a Chave da Saída.');checkpoint('exitkey')}
 else{sfx.buzz();code='';$('padD').textContent='_ _ _ _';say('Combinação errada.',1500)}}

/* ================= Controles ================= */
const input={x:0,y:0},keys={};let lookYaw=PI/2,pitch=0,aimHold=false,runHold=false,turnT=0,turnFrom=0;
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if(k==='shift')keys.shift=true;
 if(k==='escape'){closeUI();return}if(state.mode!=='play')return;if(state.ui&&k!=='i'&&k!=='m')return;
 if(k===' '){e.preventDefault();fire()}else if(k==='e')interact();else if(k==='f')toggleLight();else if(k==='i')state.ui==='inv'?closeUI():openUI('inv');
 else if(k==='m')state.ui==='mapM'?closeUI():openUI('mapM');else if(k==='r')reload();else if(k==='v')cycleCam();else if(k==='q')quickTurn();else if(k==='b')bulletTime();else if(k==='x')cycleWeapon()});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=false;if(k==='shift')keys.shift=false});
const joy=$('joy'),stick=$('stick');let joyId=null;
function joyMove(e){const r=joy.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const d=Math.hypot(dx,dy),max=44;if(d>max){dx*=max/d;dy*=max/d}
 stick.style.transform=`translate(${dx}px,${dy}px)`;input.x=dx/max;input.y=dy/max;if(Math.hypot(input.x,input.y)<.14)input.x=input.y=0}
joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);joyMove(e)});joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e)});
const joyEnd=e=>{if(e.pointerId!==joyId)return;joyId=null;input.x=input.y=0;stick.style.transform=''};joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
let lookId=null,lx=0,ly=0,downT=0,moved=0;
$('c').addEventListener('contextmenu',e=>e.preventDefault());
$('c').addEventListener('pointerdown',e=>{if(e.button===2){aimHold=true;return}lookId=e.pointerId;lx=e.clientX;ly=e.clientY;downT=performance.now();moved=0;audio()});
addEventListener('pointermove',e=>{if(e.pointerId!==lookId)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
 if(state.mode!=='play'||state.ui||camMode===2)return;const k=(MOBILE?.0055:.0042)*(window.__msSens||1);lookYaw-=dx*k;pitch=clamp(pitch-dy*k*.8,camMode===1?-1.1:-.45,camMode===1?1.1:.5)});
addEventListener('pointerup',e=>{if(e.button===2){aimHold=false;return}if(e.pointerId!==lookId)return;lookId=null;
 if(e.pointerType==='mouse'&&moved<7&&performance.now()-downT<320&&state.mode==='play')fire()});
function bind(id,fn,up){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();audio();fn()});if(up){b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up)}}
bind('btnAct',()=>interact());bind('btnShoot',()=>{aimHold=true;fire()},()=>aimHold=false);bind('btnLight',()=>toggleLight());bind('btnInv',()=>openUI('inv'));
bind('btnAim',()=>{aimHold=true;$('btnAim').classList.add('on')},()=>{aimHold=false;$('btnAim').classList.remove('on')});bind('btnRun',()=>{runHold=!runHold;$('btnRun').classList.toggle('on',runHold)});bind('btnMap',()=>openUI('mapM'));bind('btnCam',()=>cycleCam());bind('btnReload',()=>reload());bind('btnWeapon',()=>cycleWeapon());bind('btnTurn',()=>quickTurn());bind('btnBT',()=>bulletTime());
$('cineSkip').addEventListener('click',()=>stopCine(true));$('cineSkip').addEventListener('touchend',e=>{e.preventDefault();stopCine(true)},{passive:false});
function toggleLight(){if(state.mode!=='play')return;P.light=!P.light;tone(P.light?1200:700,.05,'square',.05)}
const CAMN=['3ª pessoa','1ª pessoa','câmera clássica'];
function cycleCam(){camMode=(camMode+1)%3;cls.key='';if(P.model)P.model.visible=camMode!==1;if(vgun)vgun.visible=camMode===1;$('cross').style.display=camMode===2?'none':'';
 baseFov=camMode===2?55:camMode===1?76:62;applyFov();if(camMode===1)lookYaw=P.yaw;say('Câmera: '+CAMN[camMode],1300)}
function quickTurn(){if(state.mode!=='play'||turnT>0)return;turnT=.28;turnFrom=camMode===2?P.yaw:lookYaw}
const BT={on:0,charge:1};
function bulletTime(){if(state.mode!=='play'||BT.on>0)return;if(BT.charge<1){say('Câmera lenta recarregando…',1200);return}BT.on=4.5;BT.charge=0;tone(80,1,'sine',.2,-40);if(window.__music&&window.__music.el)window.__music.el.playbackRate=.7}

/* ================= Jogador: animação, mira procedural, tiro ================= */
function pointBone(b,child,dir,w){if(!b||!child||w<=0)return;b.getWorldQuaternion(_q);_v.copy(child.position).normalize().applyQuaternion(_q);
 _q2.setFromUnitVectors(_v,dir).multiply(_q);b.parent.getWorldQuaternion(_q).invert();_q2.premultiply(_q);b.quaternion.slerp(_q2,w);b.updateMatrixWorld(true)}
const aimDir=new V3(0,0,1),muzzle=new V3(),camHit=new V3();let target=null;
function autoAim(){const base=camMode===2?P.yaw:lookYaw,lim=(camMode===1?(MOBILE?.16:.06):.55)*DF().aim;let best=null,bs=1e9;
 for(const e of enemies){if(e.dead)continue;const dx=e.obj.position.x-P.pos.x,dz=e.obj.position.z-P.pos.z,d=Math.hypot(dx,dz);if(d>18)continue;
  const da=Math.abs(angLerp(0,Math.atan2(dx,dz)-base,1));if(da>lim||!los(P.pos.x,P.pos.z,e.obj.position.x,e.obj.position.z))continue;const s=da*6+d;if(s<bs){bs=s;best=e}}return best}
function computeAim(){target=autoAim();const g=camMode===1?vgun:gun;if(g){g.updateMatrixWorld(true);muzzle.copy(g.userData.muzzle);g.localToWorld(muzzle)}else muzzle.set(P.pos.x,1.4,P.pos.z);
 if(target){aimDir.set(target.obj.position.x,target.h*(camMode===1?.78:.62),target.obj.position.z).sub(muzzle).normalize();return}
 if(camMode===2){aimDir.set(Math.sin(P.yaw),0,Math.cos(P.yaw));return}
 camera.getWorldDirection(_v3);const wd=rayWall(camera.position.x,camera.position.z,_v3.x,_v3.z,30)/Math.max(.05,Math.hypot(_v3.x,_v3.z));
 camHit.copy(camera.position).addScaledVector(_v3,Math.min(30,Math.max(2,wd)));aimDir.copy(camHit).sub(muzzle).normalize()}
function rayEnemy(o,d,max){let best=null,bt=max;for(const e of enemies){if(e.dead)continue;const p=e.obj.position,ex=p.x-o.x,ez=p.z-o.z,l2=d.x*d.x+d.z*d.z;if(l2<1e-6)continue;
 const t=(ex*d.x+ez*d.z)/l2;if(t<0||t>bt)continue;const cx=o.x+d.x*t-p.x,cz=o.z+d.z*t-p.z;if(cx*cx+cz*cz>e.rad*e.rad)continue;const y=o.y+d.y*t;if(y<0||y>e.h)continue;bt=t;best={e,t,y:y/e.h}}return best}

/* ===== Armas: faca, taco, pistola, escopeta, Winchester, lança-chamas ===== */
const WEAPONS={
 knife:{name:'Faca',icon:'🔪',melee:1,range:1.7,dmg:3,cool:.38},
 bat:{name:'Taco',icon:'🏏',melee:1,range:1.95,dmg:4,cool:.62,kb:.7},
 pistol:{name:'Pistola',icon:'🔫',mag:6,dmg:2,cool:.32},
 shotgun:{name:'Escopeta',icon:'💥',mag:5,pick:5,dmg:2,pellets:6,spread:.09,cool:.95,ammo:1},
 winchester:{name:'Winchester',icon:'🎯',mag:6,pick:6,dmg:6,cool:1.05,ammo:1},
 flame:{name:'Lança-chamas',icon:'🔥',mag:60,pick:60,dmg:1,cool:.09,ammo:1,flame:1}};
function weaponAmmoText(){const W=WEAPONS[P.weapon];if(W.melee)return'∞';
 if(P.weapon==='pistol')return P.ammo+' / '+P.reserve;const a=P.wammo[P.weapon];return a[0]+' / '+a[1]}
function makeWeaponMesh(kind){const g=new THREE.Group();
 const steel=std({color:0x9aa2ac,metalness:.9,roughness:.28}),dark=std({color:0x24262a,metalness:.8,roughness:.4}),
 wood=std({color:0x7a4a26,roughness:.75}),red=std({color:0x8f1d1d,roughness:.55});
 if(kind==='knife'){bx(0,0,.1,.012,.045,.24,steel,g,false);bx(0,0,-.06,.03,.035,.13,dark,g,false)}
 else if(kind==='bat'){const b=cy(0,0,.18,.035,.02,.62,wood,g,12);b.rotation.x=PI/2;cy(0,0,-.14,.016,.016,.06,dark,g,10).rotation.x=PI/2}
 else if(kind==='shotgun'||kind==='winchester'){const L=kind==='winchester'?.78:.66;
  cy(0,.03,L/2-.1,.02,.02,L,dark,g,12).rotation.x=PI/2;bx(0,0,.02,.04,.06,.22,steel,g,false);
  const st=bx(0,-.03,-.2,.04,.09,.3,wood,g,false);st.rotation.x=.18;
  if(kind==='shotgun')bx(0,-.015,.18,.045,.045,.2,wood,g,false);
  else{bx(0,.075,.12,.015,.03,.16,dark,g,false);const lv=mesh(new THREE.TorusGeometry(.05,.008,8,18),steel,0,-.06,.02,g,false);lv.rotation.y=PI/2}}
 else if(kind==='flame'){cy(0,0,-.02,.075,.075,.3,red,g,14).rotation.x=PI/2;
  cy(0,.02,.22,.018,.03,.34,dark,g,10).rotation.x=PI/2;bx(0,-.1,-.02,.05,.12,.07,dark,g,false);
  mesh(new THREE.SphereGeometry(.028,10,8),new THREE.MeshBasicMaterial({color:0xffa028}),0,.02,.4,g,false)}
 else return makeGun();
 g.userData.muzzle=new V3(0,.03,kind==='flame'?.42:.45);return g}
let viewArms=null;
function buildViewArms(){const g=new THREE.Group();
 const sleeve=std({color:charChoice==='soldier'?0x2e3a2a:0x24304a,roughness:.9}),
 skin=std({color:charChoice==='manequim'?0xd8d2c4:0xa8775a,roughness:.65});
 [[-.16,-.3],[.1,-.34]].forEach(([x,y],i)=>{const a=cy(x,y,-.18,.045,.055,.42,sleeve,g,12);
  a.rotation.x=PI/2.35;a.rotation.z=i?.25:-.2;
  mesh(new THREE.SphereGeometry(.045,12,10),skin,x+(i?-.03:.03),y+.09,-.36,g,false)});
 return g}
function refreshWeapon(){const kind=P.weapon;
 if(gun){IN.remove(gun)}gun=makeWeaponMesh(kind);IN.add(gun);
 if(vgun)camera.remove(vgun);vgun=new THREE.Group();
 const vm=makeWeaponMesh(kind);vm.scale.setScalar(kind==='knife'||kind==='bat'?.85:1);vgun.add(vm);
 viewArms=buildViewArms();vgun.add(viewArms);
 vgun.position.set(.17,-.19,-.45);vgun.rotation.y=PI;vgun.visible=camMode===1;camera.add(vgun);hud()}
function cycleWeapon(){const owned=Object.keys(WEAPONS).filter(k=>P.weapons[k]);
 if(owned.length<2)return;P.weapon=owned[(owned.indexOf(P.weapon)+1)%owned.length];
 P.reload=0;$('reloadTag').style.display='none';refreshWeapon();sfx.click();
 say(WEAPONS[P.weapon].icon+' '+WEAPONS[P.weapon].name+' '+weaponAmmoText(),1400)}
function damageEnemy(e,dmg,dir,part){e.hp-=dmg;e.stag=.3;e.st='chase';e.lk.set(P.pos.x,P.pos.z);
 _v.copy(e.obj.position);_v.y=e.h*.65;bloodBurst(_v,part==='flame'?30:80,dir);sfx.hit(_v.x,_v.z);
 if(dir){const kb=_v2.set(dir.x,0,dir.z).normalize().multiplyScalar(.3);
  moveCircle(e.obj.position,kb.x,kb.z,e.rad||.34)}
 if(e.hp<=0&&!e.dead){e.dead=true;state.kills++;BT.charge=Math.min(1,BT.charge+.25);
  tone(62,.9,'sawtooth',.1,-28);if(e.t==='m')say('O manequim se despedaça.',1600)}}
function fireWeapon(){const W=WEAPONS[P.weapon];computeAim();
 if(W.melee){P.swing=1;P.cool=W.cool;P.recoil=1;sfx.click();noiseB(.12,.1,900,'bandpass');
  let hitAny=false;for(const e of enemies){if(e.dead)continue;
   const dx=e.obj.position.x-P.pos.x,dz=e.obj.position.z-P.pos.z,d=Math.hypot(dx,dz);
   if(d<W.range+e.rad&&Math.cos(Math.atan2(dx,dz)-P.yaw)>.35){damageEnemy(e,W.dmg,aimDir);hitAny=true}}
  if(!hitAny)say('',1);hud();return}
 if(W.flame){const a=P.wammo.flame;if(a[0]<=0){if(a[1]>0)reload();else{sfx.empty();say('Sem combustível!')}return}
  a[0]--;P.cool=W.cool;P.recoil=.35;noiseB(.16,.16,500,'lowpass');hearNoise(14);
  _v.copy(muzzle).addScaledVector(aimDir,2.2);bloodBurst(_v,18,aimDir);
  mflash.position.copy(muzzle).addScaledVector(aimDir,.5);mflash.visible=true;
  muzzleL.position.copy(mflash.position);muzzleL.intensity=9;
  setTimeout(()=>{mflash.visible=false;muzzleL.intensity=0},70);
  for(const e of enemies){if(e.dead)continue;const dx=e.obj.position.x-P.pos.x,dz=e.obj.position.z-P.pos.z,d=Math.hypot(dx,dz);
   if(d<5.2&&Math.cos(Math.atan2(dx,dz)-P.yaw)>.72&&los(P.pos.x,P.pos.z,e.obj.position.x,e.obj.position.z)){
    e.burn=2.5;damageEnemy(e,1,aimDir,'flame')}}hud();return}
 const isP=P.weapon==='pistol',a=isP?null:P.wammo[P.weapon];
 if((isP?P.ammo:a[0])<=0){if((isP?P.reserve:a[1])>0)reload();else{sfx.empty();say('Sem munição! Troque de arma (X).')}return}
 if(isP)P.ammo--;else a[0]--;
 state.shots++;P.cool=BT.on>0?W.cool*.5:W.cool;P.aimT=1.6;P.recoil=1;
 if(target&&camMode!==1)P.yaw=Math.atan2(target.obj.position.x-P.pos.x,target.obj.position.z-P.pos.z);
 sfx.shot();mflash.position.copy(muzzle);mflash.visible=true;muzzleL.position.copy(muzzle);muzzleL.intensity=8;
 setTimeout(()=>{mflash.visible=false;muzzleL.intensity=0},55);hearNoise(24);
 const pellets=W.pellets||1;
 for(let i=0;i<pellets;i++){const d=aimDir.clone();
  if(W.spread){d.x+=rnd(-W.spread,W.spread);d.y+=rnd(-W.spread,W.spread)*.6;d.z+=rnd(-W.spread,W.spread);d.normalize()}
  const wall=rayWall(muzzle.x,muzzle.z,d.x,d.z,30)/Math.max(.05,Math.hypot(d.x,d.z)),hit=rayEnemy(muzzle,d,wall);
  if(hit){let dmg=W.dmg;if(hit.y>.8)dmg=Math.round(dmg*1.8);else if(hit.y<.38){dmg=Math.max(1,dmg-1);hit.e.slow=4}
   damageEnemy(hit.e,dmg,d,hit.y>.8?'head':'')}}
 hud()}
function fire(){if(state.mode!=='play'||state.ui||P.dead||P.reload>0||P.cool>0)return;
 if(P.weapon!=='pistol')return fireWeapon();
 if(P.ammo<=0){if(P.reserve>0)reload();else{sfx.empty();say('Sem munição! Fuja ou encontre mais.')}return}
 P.ammo--;state.shots++;P.cool=BT.on>0?.15:.32;P.aimT=1.6;P.recoil=1;computeAim();if(target&&camMode!==1)P.yaw=Math.atan2(target.obj.position.x-P.pos.x,target.obj.position.z-P.pos.z);
 sfx.shot();mflash.position.copy(muzzle);mflash.visible=true;muzzleL.position.copy(muzzle);muzzleL.intensity=7;setTimeout(()=>{mflash.visible=false;muzzleL.intensity=0},55);
 hearNoise(24);const wall=rayWall(muzzle.x,muzzle.z,aimDir.x,aimDir.z,30)/Math.max(.05,Math.hypot(aimDir.x,aimDir.z)),hit=rayEnemy(muzzle,aimDir,wall);
 if(hit){const e=hit.e;let dmg=2,part='';if(hit.y>.8){dmg=e.t==='z'?5:3;part='head'}else if(hit.y<.38){dmg=1;e.slow=4}
  e.hp-=dmg;e.stag=.3;e.st='chase';e.lk.set(P.pos.x,P.pos.z);_v.copy(muzzle).addScaledVector(aimDir,hit.t);bloodBurst(_v,95,aimDir);sfx.hit(_v.x,_v.z);
  const kb=_v2.set(aimDir.x,0,aimDir.z).normalize().multiplyScalar(.35);if(!collides(e.obj.position.x+kb.x,e.obj.position.z+kb.z,.3))e.obj.position.add(kb);
  if(part)say('Tiro na cabeça!',1100);if(e.hp<=0){e.dead=true;state.kills++;BT.charge=Math.min(1,BT.charge+.25);tone(62,.9,'sawtooth',.1,-28);if(e.t==='m')say('O manequim se despedaça.',1600)}}
 hud()}
function reload(){if(state.mode!=='play'||P.reload>0)return;const W=WEAPONS[P.weapon];if(W.melee)return;
 if(P.weapon!=='pistol'){const a=P.wammo[P.weapon];if(a[0]>=W.mag||a[1]<=0)return}
 else if(P.ammo>=6||P.reserve<=0)return;P.reload=1.3;$('reloadTag').style.display='block';sfx.click();setTimeout(()=>noiseB(.12,.12,2500,'highpass'),500);setTimeout(()=>sfx.click(),900)}
function hurt(dmg,from){if(P.dead||state.mode!=='play')return;P.hp-=dmg*DF().dmg;P.hurt=.4;sfx.hurt();bloodBurst(_v.set(P.pos.x,1.2,P.pos.z),40);$('damage').style.opacity=1;setTimeout(()=>$('damage').style.opacity=0,200);
 shake=.35;if(navigator.vibrate)navigator.vibrate(90);hud();if(P.hp<=0){P.hp=0;P.dead=.001;state.mode='dying';closeUI();tone(55,1.6,'sawtooth',.18,-25);music(.08);
  setTimeout(()=>{if(window.__loadUI)window.__loadUI.show('A mansão guardou mais um segredo…');
   fade(1).then(()=>{$('over').classList.remove('hidden');document.body.classList.remove('play');state.mode='over';state.retry=true;fade(0);
   if(window.__loadUI)setTimeout(()=>window.__loadUI.hide(),400)})},2000)}}
let shake=0;
function groundPlayer(dt){const p=P,m=p.model;if(!m||p.dead)return;const b=p.b||{};let low=1e9;
 for(const f of[b.lToe,b.rToe,b.lFoot,b.rFoot])if(f){f.getWorldPosition(_v);low=Math.min(low,_v.y)}
 if(low>1e8)return;const target=clamp(m.position.y-low+.015,-.16,.06);
 p.groundY=lerp(p.groundY||0,target,1-Math.pow(.000001,dt));m.position.y=p.groundY;m.updateMatrixWorld(true)}
function animatePlayer(dt,moving,aiming){const p=P;if(!p.model)return;const s=p.realSpeed!=null?p.realSpeed:p.speed,A=p.anims,cal=CHARACTERS[charChoice]||{};
 const tg={idle:clamp(1-s/.9,0,1),walk:clamp(s/1.1,0,1)*(1-clamp((s-2.7)/1.3,0,1)),run:clamp((s-2.7)/1.3,0,1)};
 for(const k in A){const a=A[k];if(!a)continue;a.w=lerp(a.w,tg[k],1-Math.pow(.0015,dt));a.a.setEffectiveWeight(a.w)}
 if(A.walk)A.walk.a.timeScale=clamp(s/(cal.walkG||1.35),.45,2.2);if(A.run)A.run.a.timeScale=clamp(s/(cal.runG||2.6),.6,2.3);if(A.idle)A.idle.a.timeScale=1;
 p.mixer.update(p.dead?0:dt);p.model.position.copy(p.pos);p.model.position.y=0;p.model.rotation.y=p.yaw;p.model.rotation.x=p.dead?-PI/2*ease(Math.min(1,p.dead/1.1)):clamp((s-2.2)*.045,0,.13);p.model.rotation.z=p.dead?.35*ease(Math.min(1,p.dead/1.1)):clamp((p.turnLean||0),-.16,.16);p.model.updateMatrixWorld(true);groundPlayer(dt);blobShadow.position.set(p.pos.x,.015,p.pos.z);blobShadow.visible=IN.visible&&camMode!==1;blobShadow.material.opacity=.5-clamp(s/4.3,0,1)*.12;
 p.aimW=lerp(p.aimW,aiming&&p.reload<=0&&!p.dead?1:0,1-Math.pow(.0002,dt));const b=p.b;
 if(p.aimW>.02&&b.rA){computeAim();_v2.copy(aimDir);_v2.y+=p.recoil*.25;_v2.normalize();pointBone(b.rA,b.rF,_v2,p.aimW);pointBone(b.rF,b.rH,_v2,p.aimW);
  b.rH.getWorldPosition(_v3);b.lF.getWorldPosition(_v);pointBone(b.lA,b.lF,_v2.clone().add(_v.set(Math.cos(p.yaw),0,-Math.sin(p.yaw)).multiplyScalar(-.55)).normalize(),p.aimW*.9);
  b.lF.getWorldPosition(_v);pointBone(b.lF,b.lH,_v3.clone().sub(_v).normalize(),p.aimW*.9)}
 if(b.sp){b.sp.rotation.x+=Math.sin(TT*1.7)*.012*(p.speed<.2?1:.3);if(p.hurt>0)b.sp.rotation.x-=p.hurt*.9;b.sp.updateMatrixWorld(true)}
 if(b.head&&!p.dead){b.head.rotation.x+=clamp(pitch,-.5,.5)*.45*(p.aimW>.02?1:.35);b.head.updateMatrixWorld(true)}
 if(gun&&b.rH){b.rH.getWorldPosition(_v);gun.position.copy(_v);if(p.aimW>.5){computeAim();gun.lookAt(_v.x+aimDir.x,_v.y+aimDir.y,_v.z+aimDir.z)}
  else{b.rF.getWorldPosition(_v2);gun.lookAt(_v.x*2-_v2.x,_v.y*2-_v2.y,_v.z*2-_v2.z)}gun.translateZ(.04);gun.visible=camMode!==1}}
function updatePlayer(dt){const p=P;p.cool=Math.max(0,p.cool-dt);p.hurt=Math.max(0,p.hurt-dt);p.aimT=Math.max(0,p.aimT-dt);p.recoil=Math.max(0,p.recoil-dt*6);
 if(p.reload>0&&(p.reload-=dt)<=0){const W=WEAPONS[p.weapon];
  if(p.weapon==='pistol'){const n=Math.min(6-p.ammo,p.reserve);p.ammo+=n;p.reserve-=n}
  else{const a=p.wammo[p.weapon],n=Math.min(W.mag-a[0],a[1]);a[0]+=n;a[1]-=n}$('reloadTag').style.display='none';hud()}
 if(turnT>0){turnT=Math.max(0,turnT-dt);const k=1-turnT/.28;if(camMode===2)p.yaw=turnFrom+PI*ease(k);else lookYaw=turnFrom+PI*ease(k)}
 let mx=input.x,my=input.y;if(keys.w||keys.arrowup)my-=1;if(keys.s||keys.arrowdown)my+=1;if(keys.a||keys.arrowleft)mx-=1;if(keys.d||keys.arrowright)mx+=1;
 const len=Math.hypot(mx,my),aiming=p.aimT>0||aimHold,run=(keys.shift||runHold||Math.hypot(input.x,input.y)>.96)&&!aiming&&p.reload<=0&&!p.sneak;let moving=false;
 if(len>.12&&!p.dead){mx/=Math.max(1,len);my/=Math.max(1,len);const ry=camMode===2?cls.ref:lookYaw,s=Math.sin(ry),c=Math.cos(ry);
  const vx=s*-my-c*mx,vz=c*-my+s*mx,sp=(run?4.3:aiming?1.5:P.sneak?1.15:2.2)*(p.hp<30?.85:1)*Math.min(1,len);
  p.vel=p.vel||new V3();const ka=1-Math.pow(1e-10,dt);p.vel.x=lerp(p.vel.x,vx*sp,ka);p.vel.z=lerp(p.vel.z,vz*sp,ka);
  const ox0=p.pos.x,oz0=p.pos.z;moveCircle(p.pos,p.vel.x*dt,p.vel.z*dt,.36);moving=true;
  p.speed=Math.hypot(p.vel.x,p.vel.z);p.realSpeed=dt>0?Math.hypot(p.pos.x-ox0,p.pos.z-oz0)/dt:0;
  if(p.realSpeed<p.speed*.35){p.vel.x*=.55;p.vel.z*=.55} /* encostou: não acumula velocidade contra a mesa/parede */
  if(!aiming&&camMode!==1){const oy=p.yaw;p.yaw=angLerp(p.yaw,Math.atan2(vx,vz),1-Math.pow(.00002,dt));p.turnLean=lerp(p.turnLean||0,clamp((((p.yaw-oy+PI)%(2*PI))+2*PI)%(2*PI)-PI,-.5,.5)*clamp(s/2.2,0,1)*1.4,1-Math.pow(.001,dt))}else p.turnLean=lerp(p.turnLean||0,0,1-Math.pow(.001,dt));
  p.stepT-=dt*sp/2.2;if(p.stepT<=0){p.stepT=.5;if(p.sneak)noiseB(.04,.012,380);else{footstep(run);hearNoise(run?8:3)}}}else{p.vel=p.vel||new V3();const kd=1-Math.pow(1e-13,dt),ox0=p.pos.x,oz0=p.pos.z;
  if(Math.hypot(p.vel.x,p.vel.z)>.05)moveCircle(p.pos,p.vel.x*dt,p.vel.z*dt,.36);
  p.vel.x=lerp(p.vel.x,0,kd);p.vel.z=lerp(p.vel.z,0,kd);p.speed=Math.hypot(p.vel.x,p.vel.z);
  p.realSpeed=dt>0?Math.hypot(p.pos.x-ox0,p.pos.z-oz0)/dt:0}
 if(camMode===1)p.yaw=lookYaw;else if(aiming){const t=autoAim();p.yaw=angLerp(p.yaw,t?Math.atan2(t.obj.position.x-p.pos.x,t.obj.position.z-p.pos.z):camMode===0?lookYaw:p.yaw,1-Math.pow(.00001,dt))}
 animatePlayer(dt,moving,aiming);
 const ri=roomAt(tileX(p.pos.x),tileY(p.pos.z));if(ri>=0&&ROOMS[ri].n!==(ROOMS[state.room]||{}).n){toast(ROOMS[ri].n);ROOMS.forEach((R,i)=>{if(R.n===ROOMS[ri].n)state.visited.add(i)})}if(ri>=0)state.room=ri}

/* ================= Interação ================= */
const near=(v,r)=>Math.hypot(v.x-P.pos.x,v.z-P.pos.z)<r;
function nearItem(){let b=null,bd=1.7;for(const it of items){if(it.taken)continue;const d=Math.hypot(it.g.position.x-P.pos.x,it.g.position.z-P.pos.z);if(d<bd){bd=d;b=it}}return b}
function nearDoor(){for(const c of'DSE')for(const d of doors[c])if(!d.open&&Math.hypot(wx(d.x)-P.pos.x,wz(d.y)-P.pos.z)<1.9)return c;return null}
function hintText(){const it=nearItem();if(it)return'Pegar: '+it.d.name;const c=nearDoor();if(c)return c==='D'?'Porta de bronze':c==='S'?'Porta de prata':'Porta principal';
 if(near(GEN,2.4))return state.power?'Gerador ligado':'Gerador';if(near(SAFE,1.6)&&!state.safe)return'Cofre (combinação)';if(near(CLOCK,1.7))return'Relógio de pêndulo';if(near(FRONT,1.8))return'Porta da frente';return''}
function openDoors(c){state.doors[c]=true;doors[c].forEach(d=>d.open=true);sfx.door(wx(doors[c][0].x),wz(doors[c][0].y))}
function interact(){if(state.mode!=='play'||state.ui||P.dead)return;const it=nearItem();
 if(it){it.taken=true;it.g.visible=false;sfx.pick();const d=it.d;
  if(d.k==='weapon'){P.weapons[d.w]=true;const W=WEAPONS[d.w];if(W.ammo)P.wammo[d.w][1]+=W.pick;P.weapon=d.w;refreshWeapon();say(W.name+' equipada. Tecla X / botão troca de arma.',2600)}
  else if(d.k==='wammo'){P.wammo[d.w][1]+=d.n;say(d.name+' guardado.')}
  else if(d.k==='ammo'){P.reserve+=Math.max(1,Math.round(d.n*DF().ammo));say(`${d.name} guardada.`);if(P.ammo===0)reload()}else if(d.k==='herb'){P.herbs++;say('Erva medicinal guardada. Use pela MOCHILA.')}
  else if(d.k==='pills'){P.pills++;say('Analgésicos guardados. Use pela MOCHILA.')}else if(d.k==='fuse'){P.fuse=true;say('Fusível pego. Leve-o ao gerador no leste.');checkpoint('fuse')}
  else if(d.k==='doc'){P.docs[d.id]=true;readDoc(d.id)}else{P.keys[d.id]=true;say(`Você pegou: ${d.name}.`);checkpoint(d.id)}objective();return}
 const c=nearDoor();if(c){
  if(c==='D'){if(P.keys.bronze){openDoors('D');say('A chave de bronze gira. Portas de bronze abertas.')}else{sfx.locked();say('Trancada. Precisa da Chave de Bronze.')}}
  else if(c==='S'){if(!state.power){sfx.locked();say('Fechadura eletrônica sem energia. Ligue o gerador.')}else if(P.keys.silver){openDoors('S');say('A chave de prata abre as portas de prata.')}else{sfx.locked();say('Trancada. Precisa da Chave de Prata.')}}
  else{if(P.keys.exitkey){openDoors('E');say('Porta principal destrancada. FUJA pela garagem!',4200);checkpoint('door')}else{sfx.locked();say('Porta principal trancada. A chave está no cofre do escritório.')}}
  objective();return}
 if(near(GEN,2.4)){if(state.power)say('O gerador ronca. A mansão tem energia.');else if(P.fuse){P.fuse=false;setPower(true);sfx.power();say('Você instala o fusível. As luzes acendem — e algo acorda nos corredores...',4800);hearNoise(60);checkpoint('generator')}
  else{sfx.locked();say('Gerador desligado. Falta um fusível.')}objective();return}
 if(near(SAFE,1.6)){if(state.safe)say('O cofre está vazio.');else openPad();return}
 if(near(CLOCK,1.7)){say('O relógio do corredor parou às 3h15. O pêndulo não se move.',4200);return}
 if(near(FRONT,1.8)){sfx.locked();say('A porta da frente não abre. Algo a trancou por fora.');return}
 say('Nada para usar aqui.',1400)}
function setPower(on){state.power=on;genLamp.material.emissive.setHex(on?0x22ff66:0xff1111);chand.forEach(c=>c.bulbs.forEach(b=>b.material.color.setHex(on?0xffd9a0:0x2a2418)))}

/* ================= Câmeras: 3ª pessoa (ombro), 1ª pessoa, clássica fixa ================= */
const cls={key:'',pos:new V3(),look:new V3(),ref:0},camT=new V3();let glide=0;
function camClip(hx,hz,cx,cz){const dx=cx-hx,dz=cz-hz,L=Math.hypot(dx,dz);for(let t=.05;t<L;t+=.05){const x=hx+dx*t/L,z=hz+dz*t/L;
 if(collides(x,z,.3))return Math.max(.08,t-.38)/L}return 1}
function updCamera(dt){const p=P.pos;let sx=0,sz=0;if(shake>0){shake=Math.max(0,shake-dt);sx=rnd(-1,1)*shake*.12;sz=rnd(-1,1)*shake*.12}
 if(camMode===1){const bob=P.speed>0?Math.sin(TT*P.speed*3.3)*.035:0;camera.position.set(p.x+sx,1.62+bob-(P.dead?Math.min(1.3,P.dead*1.4):0),p.z+sz);
  camera.rotation.set(pitch+P.recoil*.06,lookYaw+PI,P.dead?Math.min(.6,P.dead*.5):0,'YXZ');
  if(vgun){const ads=aimHold&&!WEAPONS[P.weapon].melee?1:0;P.ads=lerp(P.ads||0,ads,1-Math.pow(.00001,dt));
   const sway=Math.sin(TT*P.speed*1.65)*.01*(1-P.ads),bobY=Math.abs(Math.sin(TT*P.speed*1.65))*.01*(1-P.ads);
   P.swing=Math.max(0,(P.swing||0)-dt*3.2);const sw=Math.sin(P.swing*PI);
   vgun.position.set(lerp(.17,0,P.ads)+sway-sw*.22,lerp(-.19,-.145,P.ads)+bobY+sw*.1,-.45+P.recoil*.06);
   vgun.rotation.set(P.recoil*.22-sw*.7,PI+sw*.9,sw*.5);
   const fovT=76-P.ads*16;if(Math.abs(baseFov-fovT)>.1){baseFov=fovT;applyFov()}}}
 else if(camMode===0){const fx=Math.sin(lookYaw),fz=Math.cos(lookYaw),rx=-fz,rz=fx,aim=P.aimT>0||aimHold,dist=(aim?1.85:2.9)*(camera.aspect>1.4?1.12:1),side=aim?.6:.48;
  const hx=p.x+rx*.2,hz=p.z+rz*.2;let cx=p.x-fx*dist+rx*side,cz=p.z-fz*dist+rz*side;const k=camClip(hx,hz,cx,cz);cx=hx+(cx-hx)*k;cz=hz+(cz-hz)*k;
  camT.set(cx+sx,1.68-pitch*.8,cz+sz);camera.position.lerp(camT,1-Math.pow(glide>0?.05:.00002,dt));
  if(collides(camera.position.x,camera.position.z,.34)){let placed=false;
   for(const f of[1,.72,.5,.32,.16]){const tx2=hx+(cx-hx)*f,tz2=hz+(cz-hz)*f;
    if(!collides(tx2,tz2,.3)){camera.position.set(tx2,camT.y,tz2);placed=true;break}}
   if(!placed)camera.position.set(hx,1.68,hz)}
  depenetrate(camera.position,.3);
  camera.lookAt(p.x+fx*6+rx*side*.5,1.42+pitch*5,p.z+fz*6+rz*side*.5)}
 else{const tx=tileX(p.x),ty=tileY(p.z),ri=roomAt(tx,ty);if(ri>=0){let[x0,y0,x1,y1]=ROOMS[ri].r;if(x1-x0>11){x0+=Math.floor((tx-x0)/10)*10;x1=Math.min(x1,x0+9)}
   const key=ri+':'+x0;if(key!==cls.key){cls.key=key;let best=-1;[[x0,y0],[x1,y0],[x0,y1],[x1,y1]].forEach(([a,b])=>{const X=wx(a)+(a===x0?-.4:.4),Z=wz(b)+(b===y0?-.4:.4),d=Math.hypot(X-p.x,Z-p.z);
    if(d>best){best=d;cls.pos.set(X,WALL_H-.3,Z)}});cls.look.set(p.x,1.1,p.z);if(Math.hypot(input.x,input.y)<.12&&!keys.w&&!keys.s&&!keys.a&&!keys.d)cls.ref=Math.atan2(p.x-cls.pos.x,p.z-cls.pos.z)}}
  camera.position.set(cls.pos.x+sx,cls.pos.y,cls.pos.z+sz);cls.look.lerp(_v.set(p.x,1.1,p.z),1-Math.pow(.01,dt));camera.lookAt(cls.look);
  if(Math.hypot(input.x,input.y)<.12&&!keys.w&&!keys.s&&!keys.a&&!keys.d)cls.ref=Math.atan2(p.x-cls.pos.x,p.z-cls.pos.z)}
 if(glide>0)glide-=dt;
 /* lanterna + feixe volumétrico + laser */
 const aiming=(P.aimT>0||aimHold)&&P.reload<=0&&!P.dead;
 if(camMode===1){camera.getWorldDirection(_v3);flash.position.copy(camera.position).add(_v.set(-_v3.z,0,_v3.x).multiplyScalar(.12));flash.position.y-=.12;flash.target.position.copy(camera.position).addScaledVector(_v3,10)}
 else if(aiming&&gun){computeAim();flash.position.copy(muzzle);flash.target.position.copy(muzzle).addScaledVector(aimDir,10)}
 else{flash.position.set(p.x+Math.sin(P.yaw)*.3,1.35,p.z+Math.cos(P.yaw)*.3);flash.target.position.set(p.x+Math.sin(P.yaw)*9,.5,p.z+Math.cos(P.yaw)*9)}
 flash.intensity=P.light?(Math.random()<.008?rnd(45,75):(MOBILE?135:112)):0;fill.position.copy(flash.position);fill.intensity=P.light?(MOBILE?3.2:2.4):0;
 cone.visible=P.light&&Q.cone&&IN.visible;if(cone.visible){cone.position.copy(flash.position);cone.lookAt(flash.target.position);coneMat.uniforms.k.value=MOBILE?.028:.035}
 laser.visible=dot.visible=aiming&&state.mode==='play';if(laser.visible){computeAim();const wd=rayWall(muzzle.x,muzzle.z,aimDir.x,aimDir.z,25)/Math.max(.05,Math.hypot(aimDir.x,aimDir.z)),h=rayEnemy(muzzle,aimDir,wd),L=h?h.t:wd;
  const a=laser.geometry.attributes.position.array;a[0]=muzzle.x;a[1]=muzzle.y;a[2]=muzzle.z;_v.copy(muzzle).addScaledVector(aimDir,L);a[3]=_v.x;a[4]=_v.y;a[5]=_v.z;laser.geometry.attributes.position.needsUpdate=true;dot.position.copy(_v)}}

/* ================= Cinemáticas (chegada, fuga) e fluxo ================= */
const cine={on:false,t:0,dur:0,fn:null,end:null,ev:{}};
function playCine(dur,fn,end){cine.on=true;cine.t=0;cine.dur=dur;cine.fn=fn;cine.end=end;cine.ev={};cine.start=performance.now();document.body.classList.add('cine');clearTimeout(cine.wd);cine.wd=setTimeout(()=>{if(cine.on)stopCine(true)},(dur+4)*1000)}
function stopCine(skip){if(!cine.on)return;clearTimeout(cine.wd);cine.on=false;$('fade').style.opacity=0;document.body.classList.remove('cine');$('cineTitle').style.opacity=0;const e=cine.end;cine.end=null;try{if(e)e(skip)}catch(err){try{enterInside(true)}catch(_){$('fade').style.opacity=0;document.body.classList.add('play');state.mode='play'}}}
function fade(to,ms=450){const f=$('fade');f.style.transition=`opacity ${ms}ms`;f.style.opacity=to;if(to===0)setTimeout(()=>{f.style.opacity=0},ms+400);else setTimeout(()=>{if(parseFloat(f.style.opacity||0)>0.9)f.style.opacity=0},4000);return new Promise(r=>setTimeout(r,ms+30))}
const WALK=new THREE.CatmullRomCurve3([new V3(7.6,1.7,-136.5),new V3(3.4,1.72,-146),new V3(.5,1.78,-152.5),new V3(0,2.6,-158),new V3(0,3.7,-160.8)]);
function arrival(cb){state.mode='cine';if(window.__loadUI)setTimeout(()=>window.__loadUI.hide(),350);setWorld('out');document.body.classList.remove('play');$('start').classList.add('hidden');setCar(EX.car.x,-36,0,0,0);engineOn(true);
 playCine(14.4,(t,dt)=>{const u=clamp(t/7.6,0,1),cz=lerp(-36,EX.car.z,1-Math.pow(1-u,2.2)),v=u<1?(EX.car.z+36)*-2.2*Math.pow(1-u,1.2)/7.6:0;setCar(EX.car.x,cz,0,v,dt);
  if(t<5.6){_v.set(EX.car.x-3.8,1.3+Math.sin(t*.7)*.12,cz+7.6);camera.position.lerp(_v,t<.05?1:1-Math.pow(.02,dt));camera.lookAt(EX.car.x+.4,1,cz-11)}
  else if(t<9.4){const k=ease((t-5.6)/3.8);camera.position.set(lerp(-3,-9,k),lerp(1.6,9,k),lerp(-128,-114,k));camera.lookAt(0,lerp(3,7.5,k),-166)}
  else{const k=clamp((t-9.4)/4.6,0,1),pp=WALK.getPoint(ease(k));camera.position.copy(pp);camera.position.y+=Math.sin(t*9)*.025;camera.lookAt(pp.x*.3,pp.y+.05,-176);
   if(!cine.ev[Math.floor(t*2)]){cine.ev[Math.floor(t*2)]=1;noiseB(.07,.06,1200,'bandpass',null,.8)}}
  if(t>1&&!cine.ev.n){cine.ev.n=1;if(window.__narrate)window.__narrate('intro5')}if(t>1.4&&!cine.ev.ti){cine.ev.ti=1;$('cineTitle').style.opacity=1}
  if(t>5&&!cine.ev.to){cine.ev.to=1;$('cineTitle').style.opacity=0}if(t>6.2&&!cine.ev.l){cine.ev.l=1;lightning()}if(t>7.8&&!cine.ev.e){cine.ev.e=1;engineOn(false)}
 },skip=>{engineOn(false);setCar(EX.car.x,EX.car.z,0,0,0);if(cb)cb(skip);else toTitle()})}
window.__playArrival=cb=>{if(window.__loadUI&&!window.__gameReady)window.__loadUI.show('Carregando a mansão…');
 READY0.then(()=>{audio();arrival(cb)})};
function toTitle(){if(window.__loadUI)window.__loadUI.show('Voltando ao menu…');
 state.mode='title';setWorld('out');document.body.classList.remove('play');$('start').classList.remove('hidden');fade(0);
 if(window.__loadUI)setTimeout(()=>window.__loadUI.hide(),500)}
function resetWorld(sv){P.hp=sv?sv.hp||100:100;P.ammo=sv?sv.ammo??6:6;P.reserve=sv?sv.reserve||0:0;P.herbs=sv?sv.herbs||0:0;P.pills=sv?sv.pills||0:0;P.keys=sv?sv.keys||{}:{};
 P.docs=sv?sv.docs||{}:{};P.fuse=!!(sv&&sv.fuse);P.light=true;P.dead=0;P.cool=P.reload=P.aimT=P.hurt=0;P.yaw=sv&&sv.yaw!=null?sv.yaw:PI/2;lookYaw=P.yaw;pitch=0;
 P.pos.set(sv&&sv.pos?sv.pos.x:wx(2.4),0,sv&&sv.pos?sv.pos.z:wz(3));state.doors=Object.assign({D:false,S:false,E:false},sv&&sv.doors);state.safe=!!(sv&&sv.safe);
 state.kills=sv?sv.kills||0:0;state.shots=sv?sv.shots||0:0;state.visited=new Set(sv&&sv.visited||[]);state.cps={};state.room=-1;state.ui=null;
 if(sv&&sv.cp)['bronze','fuse','generator','silver','exitkey','door'].slice(0,['bronze','fuse','generator','silver','exitkey','door'].indexOf(sv.cp)+1).forEach(k=>state.cps[k]=true);
 for(const c of'DSE')doors[c].forEach(d=>{d.open=state.doors[c];d.a=d.open?1.7:0;d.g.rotation.y=d.a});setPower(!!(sv&&sv.power));safeDoor.rotation.y=state.safe?-1.6:0;
 buildItems(sv&&sv.taken);spawnAll(sv&&sv.dead||[]);BT.on=0;BT.charge=1;$('reloadTag').style.display='none';
 ['over','win','start'].forEach(id=>$(id).classList.add('hidden'));closeUI()}
function startGame(sv){if(window.__loadUI)window.__loadUI.show(sv?'Carregando o checkpoint…':'Preparando a mansão…');
 audio();if(!sv&&state.retry){try{sv=JSON.parse(localStorage.getItem(SAVE))}catch(e){}}state.retry=false;resetWorld(sv);
 if(sv||state.introDone)enterInside(false);else arrival(()=>enterInside(true))}
function enterInside(fromDoor){state.introDone=true;
 if(window.__loadUI)window.__loadUI.show(fromDoor?'Entrando na mansão…':'Carregando o checkpoint…');
 fade(1,fromDoor?500:300).then(()=>{try{setWorld('in');try{renderer.compile(scene,camera)}catch(e){}state.mode='play';P.light=true;document.body.classList.add('play');$('start').classList.add('hidden');cls.key='';
 if(fromDoor){camera.position.set(FRONT.x+.5,1.7,FRONT.z);glide=1.3;try{sfx.door(FRONT.x,FRONT.z)}catch(_){}}else{camera.position.set(P.pos.x-Math.sin(lookYaw)*2.9,1.7,P.pos.z-Math.cos(lookYaw)*2.9)}
 objective();try{music(.16);if(window.__music)window.__music.play()}catch(_){}say(fromDoor?'A porta se fechou atrás de você. Encontre uma saída.':'Checkpoint carregado.',4200);setTimeout(()=>{try{sfx.thunder()}catch(_){}},800);
 }catch(err){state.mode='play';document.body.classList.add('play')}finally{applyViewport();fade(0,700);
 if(window.__loadUI)setTimeout(()=>window.__loadUI.hide(),250);
 setTimeout(()=>{$('fade').style.opacity=0},1200)}})}
window.__startGame=sv=>{if(window.__loadUI)window.__loadUI.show(window.__gameReady?(sv?'Carregando o checkpoint…':'Preparando a mansão…'):'Carregando a mansão…');
 return READY.then(()=>startGame(sv||null)).catch(()=>{if(window.__loadUI)window.__loadUI.hide();const l=$('loading');$('start').classList.remove('hidden');if(l)l.innerHTML='Falha ao baixar os modelos 3D. Verifique a conexão e toque em ENTRAR de novo, ou jogue a <a href="/2d.html" style="color:#ffd98a">versão leve 2D</a>.'})};
window.__continueGame=()=>{let s=null;try{s=JSON.parse(localStorage.getItem(SAVE))}catch(e){}window.__startGame(s)};
function escape(){state.mode='cine';const end=endingId(),E=ENDINGS[end];try{localStorage.removeItem(SAVE)}catch(e){}
 if(window.__loadUI)window.__loadUI.show('Fugindo da mansão…');
 fade(1,600).then(()=>{setWorld('out');document.body.classList.remove('play');setCar(EX.car.x,EX.car.z,PI,0,0);engineOn(true);
  if(window.__loadUI)setTimeout(()=>window.__loadUI.hide(),600);let cz=EX.car.z,v=0;winLit.visible=sil.visible=false;
  playCine(999,(t,dt)=>{if(t>1.2){v=Math.min(v+dt*5,20);cz+=v*dt}setCar(EX.car.x,cz,PI,v,dt);if(engine)engine.o.frequency.value=48+v*4;
   if(t<4.8){camera.position.set(-4.6,1.5,-143.5);camera.lookAt(EX.car.x,1,cz)}else{const k=clamp((t-4.8)/14,0,1);camera.position.set(lerp(7,5,k),lerp(2.2,5,k),lerp(-112,-140,k));camera.lookAt(WIN.p.x*k,lerp(4,WIN.p.y,k),-165)}
   if(t>5.6&&!cine.ev.w){cine.ev.w=1;winLit.visible=sil.visible=true;whisper(WIN.p.x,WIN.p.z+20)}if(t>8&&!cine.ev.l){cine.ev.l=1;lightning()}},()=>{});
  fade(0,900);const win=()=>{stopCine(false);engineOn(false);showWin(end)};
  if(window.__cutscene)window.__cutscene('escape',win,end==='A'?{live:true}:{live:true,audio:null,text:E.text,tag:'🏁 '+E.tag,dur:16000});else setTimeout(win,12000)})}
function showWin(end){const E=ENDINGS[end],secs=Math.round((performance.now()-state.started)/1000);state.mode='win';$('winTitle').textContent=E.title;$('endTag').textContent=E.tag;
 $('winText').textContent=`Você escapou em ${Math.floor(secs/60)}min ${secs%60}s, derrotou ${state.kills} criatura(s), disparou ${state.shots} vez(es) e leu ${Object.keys(P.docs).length} de 6 documentos.`+(end==='A'?' Leia todos os diários de Rafael para descobrir o final verdadeiro.':'');
 $('win').classList.remove('hidden');sfx.power()}

/* ================= Ambiente: relâmpagos, chama, vulto, tensão ================= */
let LT=-1,thunderT=9,creakT=8,ghostT=0,TT=0;
function lightning(){LT=0;setTimeout(()=>sfx.thunder(),rnd(250,1100));if(IN.visible&&ghost&&Math.random()<.4&&state.mode==='play')showGhost()}
function showGhost(){const a=lookYaw+rnd(-.35,.35);for(let r=13;r>7;r-=1.5){const x=P.pos.x+Math.sin(a)*r,z=P.pos.z+Math.cos(a)*r;
 if(!collides(x,z,.4)&&los(P.pos.x,P.pos.z,x,z)){ghost.position.set(x,0,z);ghost.rotation.y=Math.atan2(P.pos.x-x,P.pos.z-z);ghost.visible=true;ghostT=1.3;whisper(x,z);return}}}
function ambient(dt){if(LT>=0){LT+=dt;const f=LT<.07?1:LT<.15?.15:LT<.3?.8:LT<.6?.3*(1-(LT-.3)/.3):0;moon.intensity=(moon.userData.base||.34)+f*(OUT.visible?6:2.2);
  sky.material.uniforms.f.value=f;winMat.color.setRGB(.53+f*1.6,.63+f*1.6,.8+f*1.6);clouds.forEach(c=>c.material.color.setRGB(.11+f*.5,.13+f*.5,.19+f*.55));if(LT>.7)LT=-1}
 else moon.intensity=moon.userData.base||.34;
 if((thunderT-=dt)<=0){lightning();thunderT=rnd(14,30)}
 rainWinTex.offset.y+=dt*.35;fireUniforms.t.value=TT;
 if(IN.visible){const pa=emberGeo.attributes.position.array;
  for(let i=0;i<EMBER_N;i++){pa[i*3+1]+=emberVel[i]*dt;pa[i*3]+=Math.sin(TT*3+i)*.12*dt;
   if(pa[i*3+1]>1.75){pa[i*3]=FX+(Math.random()-.5)*1.1;pa[i*3+1]=.18;pa[i*3+2]=FZ+.05+(Math.random()-.5)*.2}}
  emberGeo.attributes.position.needsUpdate=true;
  fireSmoke.forEach((sp,i)=>{sp.userData.ph=(sp.userData.ph+dt*.14)%1;const k=sp.userData.ph;
   sp.position.y=.95+k*1.7;sp.position.x=FX+Math.sin(TT*.7+i*2.1)*.14*k;sp.scale.setScalar(.45+k*1.15);sp.material.opacity=.13*(1-k)});
  coalMat.emissiveIntensity=1.45+Math.sin(TT*2.7)*.45+Math.sin(TT*7.3)*.2}
 fireLight.intensity=IN.visible?7+Math.sin(TT*9.1)*1.1+Math.sin(TT*23.7)*.9+Math.sin(TT*4.3)*1.1:0;fireLight.position.x=FX+Math.sin(TT*5.9)*.07;fireLight.position.y=.75+Math.sin(TT*8.3)*.05;candleLights.forEach((l,i)=>l.intensity=3.4+Math.sin(TT*13+i*2.4)*.35+Math.sin(TT*29+i)*.15);candleFlames.forEach((f,i)=>{const k=1+Math.sin(TT*15+i*3.1)*.18+Math.sin(TT*31+i)*.07;f.scale.set(.16*k,.3*(2-k)*.9,1);f.material.opacity=.82+Math.sin(TT*17+i)*.12});
 chand.forEach((c,i)=>{if(c.l)c.l.intensity=state.power?(Math.random()<.004?0:(MOBILE?21:24)+Math.sin(TT*30+i)*.6):0});lampLights.forEach((l,i)=>l.intensity=5.5+Math.sin(TT*17+i*2.7)*.35);gateLamps.forEach((l,i)=>{if(l.intensity)l.intensity=(i?30:34)*(Math.random()<.01?.35:1)+Math.sin(TT*23+i*4)*1.2});
 garageSpot.intensity=G.car&&IN.visible?(Math.random()<.06?0:22):0;
 for(const c of'DSE')doors[c].forEach(d=>{if(d.open&&d.a<1.7){d.a=Math.min(1.7,d.a+dt*2.2);d.g.rotation.y=d.a}});
 if(state.safe&&safeDoor.rotation.y>-1.6)safeDoor.rotation.y=Math.max(-1.6,safeDoor.rotation.y-dt*2);
 if(!MOBILE||Q.fc%3===0)items.forEach((it,i)=>{if(!it.taken)it.g.userData.s.material.opacity=.45+Math.sin(TT*3+i)*.35});
 if(ghostT>0){ghostT-=dt;ghost.traverse(m=>{if(m.isMesh)m.material.opacity=Math.min(.7,ghostT)});if(ghostT<=0||near(ghost.position,4))ghost.visible=false,ghostT=0}
 dust.rotation.y+=dt*.004}
function tension(dt){let nd=99;for(const e of enemies)if(!e.dead)nd=Math.min(nd,e.obj.position.distanceTo(P.pos));
 const lv=clamp(1-(nd-2)/12,0,1);music(nd<4?.4:nd<8?.3:nd<13?.22:.15);
 if(AC){radioG.gain.setTargetAtTime(lv*.2*(Math.random()<.15?1.7:1),AC.currentTime,.05);droneG.gain.setTargetAtTime(.02+lv*.08,AC.currentTime,.3)}
 if(!MOBILE||Q.fc%6===0)$('radio').style.opacity=lv>.05?(.4+lv*.6)*(Math.random()<.2?.5:1):0;
 if(P.hp<35&&P.hp>0){heart-=dt;if(heart<=0){tone(58,.14,'sine',.22);setTimeout(()=>tone(52,.12,'sine',.16),170);heart=.95}}
 if((creakT-=dt)<=0){creakT=rnd(9,20);const a=rnd(0,PI*2);(P.light?creak:whisper)(P.pos.x+Math.sin(a)*6,P.pos.z+Math.cos(a)*6)}
 if(grade){grade.uniforms.sat.value=BT.on>0?.4:lerp(.48,.85,P.hp/100);grade.uniforms.warm.value=BT.on>0?.9:0;grade.uniforms.vig.value=lerp(1.9,1.2,P.hp/100)}
 if(BT.on>0&&(BT.on-=dt)<=0&&window.__music&&window.__music.el)window.__music.el.playbackRate=1;if(BT.on<=0)BT.charge=Math.min(1,BT.charge+dt/30);
 if(!MOBILE||Q.fc%6===0){const h=hintText(),he=$('hint');he.textContent=h?(MOBILE?'':'E — ')+h:'';he.classList.toggle('show',!!h)}
 if(state.doors.E&&P.pos.x>wx(36.6)&&state.mode==='play'&&!(BOSS&&!BOSS.dead))escape()}
let heart=0;

/* ================= Sobrevivência: dificuldade, capítulos, furtividade, cães, chefe, sustos, corvos, trilha ================= */
const DIFFS={facil:{n:'Fácil',dmg:.6,hp:.75,sp:.9,ammo:1.5,aim:1.3,scare:.7},normal:{n:'Normal',dmg:1,hp:1,sp:1,ammo:1,aim:1,scare:1},
 dificil:{n:'Difícil',dmg:1.35,hp:1.3,sp:1.1,ammo:.75,aim:.8,scare:1.25},pesadelo:{n:'Pesadelo',dmg:1.7,hp:1.6,sp:1.2,ammo:.5,aim:.6,scare:1.5}};
let DIFF='normal';try{DIFF=localStorage.getItem('ms-dif')||'normal'}catch(e){}
const DF=()=>DIFFS[DIFF]||DIFFS.normal,SLEEP=new Set([0,2,4,6]);let EV={},BOSS=null,MINI=null,BO=0,crow=null,DOGP=null,SM=null,REV=null;
const CAPS=[['inicio','Cap. 1 — A Chegada'],['bronze','Cap. 2 — A Chave de Bronze'],['generator','Cap. 3 — A Casa Acorda'],['silver','Cap. 4 — A Ala de Prata'],['exitkey','Cap. 5 — O Cofre'],['door','Cap. 6 — O Patriarca']];
/* ---- UI: dificuldade + capítulos no menu, botão de silêncio, barra do chefe ---- */
{const css=document.createElement('style');css.textContent=`#difRow{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:8px}#difRow button{padding:8px 11px;border:1px solid #8a744e;background:rgba(14,10,8,.78);color:#cbb98f;font:700 12px Georgia,serif;letter-spacing:.06em;border-radius:4px}
#difRow button.on{background:#5a1014;color:#fff3dc;border-color:#d8b47a}#capList button{display:block;width:100%;margin:6px 0;padding:12px;text-align:left;border:1px solid #8a744e;background:#1a1214;color:#f3e5c3;font:700 14px Georgia,serif;border-radius:6px}#capList button:disabled{opacity:.35}
#btnSneak.on{background:rgba(40,90,60,.85)!important}#bossBar{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 112px);transform:translateX(-50%);width:min(70vw,420px);z-index:6;display:none;text-align:center;font:700 12px Georgia,serif;letter-spacing:.3em;color:#e6d7b8;text-shadow:0 2px 6px #000;pointer-events:none}
#bossBar .bt{height:8px;background:#2a0e10;border:1px solid #7a2b2b;margin-top:4px;border-radius:4px;overflow:hidden}#bossFill{height:100%;width:100%;background:linear-gradient(90deg,#6d0f14,#d43)}`;document.head.appendChild(css);
 const row=document.createElement('div');row.id='difRow';const mark=()=>row.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.k===DIFF));
 Object.keys(DIFFS).forEach(k=>{const b=document.createElement('button');b.textContent=DIFFS[k].n;b.dataset.k=k;b.onclick=e=>{e.preventDefault();DIFF=k;try{localStorage.setItem('ms-dif',k)}catch(_){}mark()};row.appendChild(b)});
 const bs=$('btnStart');if(bs){bs.before(row);mark()}
 const m=document.createElement('div');m.id='capM';m.className='modal hidden';m.innerHTML='<div class="card"><h3>CAPÍTULOS</h3><div class="small">Desbloqueados ao chegar em cada checkpoint • usa a dificuldade escolhida</div><div id="capList"></div><button class="play" id="capClose" style="width:100%">FECHAR</button></div>';document.body.appendChild(m);
 $('capClose').onclick=()=>m.classList.add('hidden');
 const cb=document.createElement('button');cb.className='play';cb.id='btnCaps';cb.textContent='▤ CAPÍTULOS';cb.style.background='rgba(20,13,20,.88)';const bi=$('btnIntro');if(bi)bi.before(cb);
 cb.onclick=e=>{e.preventDefault();const L=$('capList');L.innerHTML='';CAPS.forEach(([id,n])=>{let s=null;try{s=localStorage.getItem('ms-cap-'+id)}catch(_){}const b=document.createElement('button');
  b.textContent=(id==='inicio'||s?'▶ ':'🔒 ')+n;b.disabled=!(id==='inicio'||s);b.onclick=()=>{m.classList.add('hidden');let sv=null;if(s){sv=JSON.parse(s);sv.dif=DIFF}window.__startGame&&window.__startGame(sv)};L.appendChild(b)});m.classList.remove('hidden')};
 const sb=document.createElement('button');sb.className='sb';sb.id='btnSneak';sb.title='Andar em silêncio (C)';sb.textContent='🤫';const row2=$('sbtn');if(row2)row2.appendChild(sb);
 sb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();audio();toggleSneak()});
 const bb=document.createElement('div');bb.id='bossBar';bb.innerHTML='<div id="bossName">O PATRIARCA</div><div class="bt"><div id="bossFill"></div></div>';document.body.appendChild(bb)}
function bossBar(on){const b=$('bossBar');if(!b)return;const e=BOSS&&!BOSS.dead?BOSS:(MINI&&!MINI.dead?MINI:null);
 b.style.display=on&&e&&state.mode==='play'?'block':'none';if(e){$('bossName').textContent=e.mini?'O AÇOUGUEIRO':'O PATRIARCA';
 $('bossFill').style.width=Math.max(0,e.hp/e.max*100)+'%'}}
function toggleSneak(){if(state.mode!=='play')return;P.sneak=!P.sneak;say(P.sneak?'Em silêncio: passos mudos, zumbis adormecidos não acordam.':'Andando normal.',1600);const b=$('btnSneak');if(b)b.classList.toggle('on',P.sneak)}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(state.mode==='play'&&!state.ui&&(k==='c'||k==='control'))toggleSneak()});
/* ---- áudio: reverb, ferrões, corvo, cão, chefe, caixinha de música, trilha de suspense em camadas ---- */
function rev(){if(REV||!AC)return REV||MASTER;REV=AC.createConvolver();const len=AC.sampleRate*2.6|0,b=AC.createBuffer(2,len,AC.sampleRate);
 for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}REV.buffer=b;const g=AC.createGain();g.gain.value=.4;REV.connect(g);g.connect(MASTER);return REV}
function sting(k=1){if(!AC)return;tone(1180,1.2,'sawtooth',.045*k,-140,rev());tone(1247,1.2,'sawtooth',.045*k,-190,rev());noiseB(.7,.05*k,3200,'highpass');tone(46,1.4,'sine',.28*k,-12)}
function caw(x,z){if(!AC)return;const d=pan(x,z,1.9);[0,.3].forEach(o=>setTimeout(()=>{tone(rnd(760,880),.24,'sawtooth',.07,-280,d);noiseB(.2,.05,1500,'bandpass',d,3)},o*1000))}
function glass(x,z){if(!AC)return;const d=pan(x,z,1.6);noiseB(.35,.35,4200,'highpass',d);for(let i=0;i<5;i++)setTimeout(()=>tone(rnd(2200,3800),.12,'triangle',.04,0,d),rnd(30,420))}
function growl(x,z,bark){if(!AC)return;const d=pan(x,z,.6);if(bark){tone(430,.12,'square',.08,-210,d);noiseB(.1,.1,1200,'bandpass',d,2)}else{tone(rnd(85,120),.7,'sawtooth',.07,-25,d);noiseB(.6,.05,520,'bandpass',d,4)}}
function roar(){if(!AC)return;tone(68,1.5,'sawtooth',.22,-34,rev());noiseB(1.3,.28,360);tone(140,1.1,'sawtooth',.08,-60)}
function musicBox(){if(!AC)return;[659,880,1047,988,880,659,698,659].forEach((f,i)=>setTimeout(()=>{const q=f*(1+rnd(-.006,.006));tone(q,1.3,'sine',.045,0,rev());tone(q*2,.5,'triangle',.012,0,rev())},i*430))}
function suspense(){if(SM||!AC)return;const out=AC.createGain();out.gain.value=0;out.connect(MASTER);const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;lp.connect(out);
 const lite=Q.tier===0;
 (lite?[73.4,110]:[73.4,77.8,110,155.6]).forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=i<2?'sawtooth':'triangle';o.frequency.value=f;o.detune.value=rnd(-9,9);g.gain.value=i<2?.33:.24;o.connect(g);g.connect(lp);o.start()});
 if(!lite){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=.07;lg.gain.value=260;l.connect(lg);lg.connect(lp.frequency);l.start()}
 const tr=AC.createGain();tr.gain.value=0;tr.connect(MASTER);const ns=AC.createBufferSource();ns.buffer=NB;ns.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=950;bp.Q.value=2.5;
 const am=AC.createGain();am.gain.value=lite?.75:.5;ns.connect(bp);bp.connect(am);am.connect(tr);ns.start();
 if(!lite){const ao=AC.createOscillator(),ag=AC.createGain();ao.frequency.value=11;ag.gain.value=.5;ao.connect(ag);ag.connect(am.gain);ao.start()}
 SM={out,tr,beat:0,n:0,calm:0,osc:lite?2:6}}
function music2(dt){suspense();if(!SM)return;let nd=99,ch=false;for(const e of enemies){if(e.dead||e.sleep)continue;const d=e.obj.position.distanceTo(P.pos);nd=Math.min(nd,d);if(d<12&&(e.st==='chase'||e.t==='d'||e.boss))ch=true}
 const lv=clamp(1-(nd-2)/14,0,1),t=AC.currentTime,boss=(BOSS&&!BOSS.dead||MINI&&!MINI.dead)&&nd<24;SM.out.gain.setTargetAtTime(.02+lv*.08+(boss?.05:0),t,.8);SM.tr.gain.setTargetAtTime(ch||boss?.045:0,t,.4);
 if(ch||boss){if((SM.beat-=dt)<=0){SM.beat=60/(boss?150:95+lv*45);tone(52,.22,'sine',boss?.32:.2,-22);if(boss&&++SM.n%2===0)noiseB(.12,.13,1800,'bandpass')}}
 if(nd>16&&!ch){if((SM.calm+=dt)>45){SM.calm=0;if(Math.random()<.6)musicBox()}}else SM.calm=0}
/* ---- sangue ao atirar: spray direcional, névoa, respingo na parede, gotas de feridos ---- */
const mistTex=canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(120,6,10,.95)');r.addColorStop(1,'rgba(80,0,6,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const splatMat=new THREE.MeshBasicMaterial({map:bloodTex,transparent:true,depthWrite:false,color:0x8a8a8a,polygonOffset:true,polygonOffsetFactor:-2});
const mists=[],decals=[];const _decal=decal;decal=function(...a){const m=_decal(...a);decals.push(m);if(decals.length>90){const o=decals.shift();if(o.parent)o.parent.remove(o)}return m};
const _blood=bloodBurst;bloodBurst=function(p,n=70,dir){_blood(p,n);const b=bursts[bursts.length-1];if(dir&&b)b.vel.forEach(v=>v.addScaledVector(dir,rnd(1.2,4.2)));
 if(Q.tier>0||mists.length<3){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:mistTex,transparent:true,depthWrite:false}));s.position.copy(p);s.scale.setScalar(.3);IN.add(s);mists.push({s,t:0})}
 if(!dir)return;const h=Math.hypot(dir.x,dir.z)||1,dx=dir.x/h,dz=dir.z/h,wd=rayWall(p.x,p.z,dx,dz,3.2);if(wd>=3.1)return;let x=p.x+dx*wd,z=p.z+dz*wd,ry;
 if(Math.abs(dx)>Math.abs(dz)){x=(tileX(x)+(dx>0?1:0)-MW/2)*TS-Math.sign(dx)*.012;ry=dx>0?-PI/2:PI/2}else{z=(tileY(z)+(dz>0?1:0)-MH/2)*TS-Math.sign(dz)*.012;ry=dz>0?PI:0}
 const w=plane(rnd(.7,1.2),rnd(.7,1.2),splatMat,x,clamp(p.y+rnd(-.3,.2),.4,2.6),z,0);w.rotation.y=ry;w.rotation.z=rnd(0,7);decals.push(w)};
/* ---- articulação: agachar ao andar em silêncio + cabeça segue a ameaça ---- */
const CROUCH={up:-.85,low:1.35,sp:.32};
const _anim=animatePlayer;animatePlayer=function(dt,moving,aiming){_anim(dt,moving,aiming);const m=P.model;if(!m)return;
 if(!P.b2||P.b2.m!==m){const B=n=>m.getObjectByName('mixamorig'+n);P.b2={m,lu:B('LeftUpLeg'),ru:B('RightUpLeg'),ll:B('LeftLeg'),rl:B('RightLeg'),hd:B('Head'),nk:B('Neck'),sp:B('Spine')}}
 const b=P.b2;P.cw=lerp(P.cw||0,P.sneak&&!P.dead?1:0,1-Math.pow(.003,dt));
 const snk=P.anims&&P.anims.sneak;
 if(snk){snk.a.setEffectiveWeight(P.cw);if(P.anims.idle)P.anims.idle.a.setEffectiveWeight(P.anims.idle.w*(1-P.cw));
  if(P.anims.walk)P.anims.walk.a.setEffectiveWeight(P.anims.walk.w*(1-P.cw))}
 else if(P.cw>.01){m.position.y-=.26*P.cw;[b.lu,b.ru].forEach(x=>x&&(x.rotation.x+=CROUCH.up*P.cw));[b.ll,b.rl].forEach(x=>x&&(x.rotation.x+=CROUCH.low*P.cw));if(b.sp)b.sp.rotation.x+=CROUCH.sp*P.cw}
 let best=null,bd=9;for(const e of enemies){if(e.dead||e.sleep)continue;const d=e.obj.position.distanceTo(P.pos);if(d<bd){bd=d;best=e}}
 P.hy=lerp(P.hy||0,best?clamp(angLerp(0,Math.atan2(best.obj.position.x-P.pos.x,best.obj.position.z-P.pos.z)-P.yaw,1),-1.1,1.1):0,1-Math.pow(.02,dt));
 if(P.cw>.01&&!snk)groundPlayer(dt);if(b.hd)b.hd.rotation.y+=P.hy*.55;if(b.nk)b.nk.rotation.y+=P.hy*.35;m.updateMatrixWorld(true);
 if(gun&&P.b&&P.b.rH&&P.cw>.01){P.b.rH.getWorldPosition(_v);gun.position.copy(_v);gun.translateZ(.04)}};
const _upd=updEnemy;updEnemy=function(e,dt){if(e.t==='d')return updDog(e,dt);if(e.boss)return updBoss(e,dt);const o=e.obj.position;
 if(e.sleep&&!e.dead){const d=Math.hypot(P.pos.x-o.x,P.pos.z-o.z);if(d<(P.sneak?.85:2.3)||e.hp<e.max)wake(e);
  else if((e.breath=(e.breath||0)-dt)<=0&&d<9&&AC){e.breath=rnd(3,6);noiseB(.9,.035,300,'lowpass',pan(o.x,o.z,.3))}return}
 if(e.wk>0){e.wk=Math.max(0,e.wk-dt);if(e.gu){if(e.wk<=0){e.gu=0;if(e.guAct)e.guAct.setEffectiveWeight(0)}}
  else{const k=1-e.wk/1.2;e.obj.rotation.x=-PI/2*(1-ease(k));o.y=.1*(1-k)}e.mixer.update(dt);return}_upd(e,dt)};
function wake(e){if(!e.sleep)return;e.sleep=false;e.st='chase';e.lk.set(P.pos.x,P.pos.z);groan(e.obj.position.x,e.obj.position.z);sting(.6);
 if(e.guAct){e.guAct.reset();e.guAct.setEffectiveWeight(1);e.guAct.play();e.wk=clamp(e.guAct.getClip().duration,.8,2.2);e.gu=1}else e.wk=1.2}
const _hear=hearNoise;hearNoise=function(r){_hear(r);for(const e of enemies)if(e.sleep&&!e.dead&&e.obj.position.distanceTo(P.pos)<r*.6)wake(e)};
const _spawn=spawnAll;spawnAll=function(dead){_spawn(dead);BOSS=null;MINI=null;for(const e of enemies)if(e.sleep){e.obj.rotation.x=-PI/2;e.obj.position.y=.1;e.wk=0;e.mixer.update(0)}};
/* ---- janelas: corvos que batem no vidro e cães zumbis que entram quebrando ---- */
const WINS=[];IN.traverse(o=>{if(o.isMesh&&o.material===winMat)WINS.push(o)});
const crowTex=canvasTex(256,128,g=>{g.fillStyle='#040404';g.beginPath();g.ellipse(128,70,30,17,0,0,7);g.fill();g.beginPath();g.arc(160,58,13,0,7);g.fill();g.beginPath();g.moveTo(170,55);g.lineTo(196,62);g.lineTo(170,65);g.fill();
 g.beginPath();g.moveTo(112,64);g.quadraticCurveTo(60,8,4,30);g.quadraticCurveTo(50,42,40,58);g.quadraticCurveTo(80,62,112,78);g.fill();
 g.beginPath();g.moveTo(140,62);g.quadraticCurveTo(190,4,252,24);g.quadraticCurveTo(210,42,214,56);g.quadraticCurveTo(170,64,142,80);g.fill();g.beginPath();g.moveTo(100,74);g.lineTo(68,94);g.lineTo(106,86);g.fill()});
const crackTex=canvasTex(256,256,g=>{g.strokeStyle='rgba(235,240,255,.85)';g.lineWidth=2;for(let i=0;i<14;i++){let x=128,y=118,a=i/14*PI*2+Math.random()*.3;g.beginPath();g.moveTo(x,y);
 for(let k=0;k<5;k++){x+=Math.cos(a)*rnd(14,30);y+=Math.sin(a)*rnd(14,30);a+=rnd(-.5,.5);g.lineTo(x,y)}g.stroke()}g.lineWidth=1;for(let r=20;r<90;r+=22){g.beginPath();g.arc(128,118,r+rnd(-4,4),0,7);g.stroke()}
 g.fillStyle='rgba(110,8,10,.8)';g.beginPath();g.ellipse(128,124,15,22,0,0,7);g.fill();for(let i=0;i<6;i++)g.fillRect(121+i*3,130,2,40+Math.random()*50)});
const brokenTex=canvasTex(128,256,g=>{g.fillStyle='#03050a';g.fillRect(0,0,128,256);g.fillStyle='rgba(160,185,220,.55)';
 [[0,0,128,0,40,60],[0,256,50,256,0,170],[128,256,128,150,80,256],[128,0,128,90,90,0],[0,90,30,120,0,150]].forEach(p=>{g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.lineTo(p[4],p[5]);g.fill()})});
[crackTex,brokenTex].forEach(t=>t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping);const brokenMat=new THREE.MeshBasicMaterial({map:brokenTex,color:0xaabbd8});
function nearWindow(max,visible=true){let best=null,bd=max;for(const w of WINS){w.getWorldPosition(_v3);const d=Math.hypot(_v3.x-P.pos.x,_v3.z-P.pos.z);if(d>bd||d<2)continue;
 if(visible){ndc.copy(_v3).project(camera);if(ndc.z>1||Math.abs(ndc.x)>1||Math.abs(ndc.y)>1)continue}bd=d;best=w}return best}
let CROWP=null;load('crow').then(gl=>{CROWP={gl,proto:rig(gl,.55)}}).catch(()=>{});
function crowStrike(w){if(crow||!w||w.material!==winMat)return false;
 if(CROWP){const obj=SkeletonUtils.clone(CROWP.proto),mixer=new THREE.AnimationMixer(obj),
  clip=CROWP.gl.animations.find(c=>/flap|fly|wing|takeoff/i.test(c.name))||CROWP.gl.animations[0],
  act=clip?mixer.clipAction(clip):null;if(act)act.play();
  w.getWorldPosition(obj.position);w.getWorldQuaternion(obj.quaternion);
  obj.position.add(_v.set(0,.15,.05).applyQuaternion(obj.quaternion));const bs=obj.scale.x;obj.scale.setScalar(bs*.1);IN.add(obj);
  crow={m:obj,w,t:0,hit:false,mixer,anim:true,bs};caw(obj.position.x,obj.position.z);return true}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,.5),new THREE.MeshBasicMaterial({map:crowTex,transparent:true,depthWrite:false}));
 w.getWorldPosition(m.position);w.getWorldQuaternion(m.quaternion);m.position.add(_v.set(0,.15,.012).applyQuaternion(m.quaternion));m.scale.setScalar(.1);IN.add(m);crow={m,w,t:0,hit:false};caw(m.position.x,m.position.z);return true}
function shards(p,n){const geo=new THREE.BufferGeometry(),a=new Float32Array(60*3),vel=[];for(let i=0;i<60;i++){a.set([p.x,p.y,p.z],i*3);vel.push(new V3(rnd(-1.2,1.2),rnd(0,2.2),rnd(-1.2,1.2)).addScaledVector(n,rnd(1.5,4.5)))}
 geo.setAttribute('position',new THREE.BufferAttribute(a,3));const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:0xcfe0ff,size:.05,transparent:true}));IN.add(pts);bursts.push({pts,vel,life:0})}
load('dog-zombie').catch(()=>load('dog')).then(gl=>{const pr=rig(gl,.95); /* cao zumbi (clip run); fallback Fox CC0. Procedencia: ver CREDITS.md (3Drt) */pr.updateMatrixWorld(true);const bb=new THREE.Box3();pr.traverse(m=>{if(m.isSkinnedMesh){m.computeBoundingBox();bb.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld))}});
 if(!bb.isEmpty()){const k=.9/Math.max(.01,bb.max.y-bb.min.y),inn=pr.children[0];pr.scale.multiplyScalar(k);inn.position.y-=bb.min.y/pr.scale.y}DOGP={gl,proto:pr};DOGP.proto.traverse(m=>{if(m.isMesh)[].concat(m.material).forEach(x=>{x.color&&x.color.setRGB(.34,.27,.25);x.roughness=.95})})}).catch(()=>{});
function dogFrom(tx,ty){let best=null,bd=1e9;for(const w of WINS){w.getWorldPosition(_v3);const d=Math.hypot(_v3.x-wx(tx),_v3.z-wz(ty));if(d<bd){bd=d;best=w}}if(best)spawnDog(best)}
function spawnDog(w){if(!DOGP)return;const p=w.getWorldPosition(new V3()),n=new V3(0,0,1).applyQuaternion(w.getWorldQuaternion(new THREE.Quaternion()));n.y=0;n.normalize();
 const obj=SkeletonUtils.clone(DOGP.proto);obj.rotation.order='YXZ';obj.position.set(p.x,1.2,p.z);IN.add(obj);const mixer=new THREE.AnimationMixer(obj),clips=DOGP.gl.animations,
 act=mixer.clipAction(clips.find(c=>/run/i.test(c.name))||clips[0]);act.play();
 const atkClip=clips.find(c=>/attack/i.test(c.name)),atkAct=atkClip?mixer.clipAction(atkClip):null;
 if(atkAct){atkAct.play();atkAct.setEffectiveWeight(0)}
 const hp=Math.max(2,Math.round(3*DF().hp));
 enemies.push({t:'d',obj,mixer,act,atkAct,aw:0,hp,max:hp,h:.95,rad:.34,yaw:Math.atan2(n.x,n.z),st:'chase',lk:new THREE.Vector2(),home:-1,wp:null,wait:0,think:0,next:null,cool:.8,atk:0,hit:false,stag:0,slow:0,
  groan:1,dead:false,fall:0,side:1,dmg:8,lost:0,creak:0,idx:900+enemies.length,seen:false,jump:{t:0,from:new V3(p.x,1.2,p.z),to:p.clone().addScaledVector(n,3).setY(0)}});
 if(w.material!==brokenMat){w.material=brokenMat;glass(p.x,p.z);shards(p,n)}sting(1);growl(p.x,p.z,true);shake=.3}
function updDog(e,dt){const o=e.obj.position;
 if(e.dead){if(e.fall<1){e.fall=Math.min(1,e.fall+dt*2);e.obj.rotation.z=PI/2*ease(e.fall);o.y=.05;if(e.fall>=1)decal(o.x,o.z,.9)}return}
 if(e.jump){const j=e.jump,k=Math.min(1,j.t+=dt/.65);o.lerpVectors(j.from,j.to,k);o.y=lerp(1.2,0,k)+Math.sin(k*PI)*.7;e.obj.rotation.set(-.4+k*.4,e.yaw,0);e.mixer.update(dt);if(k>=1){e.jump=null;o.y=0}return}
 const dx=P.pos.x-o.x,dz=P.pos.z-o.z,d=Math.hypot(dx,dz);e.cool-=dt;e.stag=Math.max(0,e.stag-dt);e.think-=dt;e.groan-=dt;let sp=e.stag>0?0:4.4*DF().sp;
 if(d<1.5&&e.cool<=0&&!P.dead){e.cool=1.35;e.atk=.4;e.hit=false;growl(o.x,o.z,true)}
 if(e.atk>0){e.atk-=dt;sp=2;const k=1-e.atk/.4;o.y=Math.sin(k*PI)*.35;if(!e.hit&&k>.5){e.hit=true;if(d<1.6)hurt(e.dmg,o)}}else o.y=0;
 if(sp>0&&!P.dead)moveTo(e,P.pos.x,P.pos.z,sp,dt);e.yaw=angLerp(e.yaw,Math.atan2(dx,dz),1-Math.pow(.001,dt));e.obj.rotation.set(0,e.yaw,0);
 e.act.timeScale=.6+sp*.25;
 if(e.atkAct){e.aw=lerp(e.aw||0,e.atk>0?1:0,1-Math.pow(.0001,dt));e.atkAct.setEffectiveWeight(e.aw);e.act.setEffectiveWeight(1-e.aw*.85)}
 e.mixer.update(dt);if(e.groan<=0&&d<14){e.groan=rnd(1.5,3.5);growl(o.x,o.z)}}
/* ---- chefe final: O Patriarca (investida, atordoamento, fase 2) ---- */
let BOSSP=null,bossSpawning=false;
function spawnBoss(){if(BOSS||bossSpawning)return Promise.resolve(BOSS);
 if(BOSSP)return Promise.resolve(buildBoss(BOSSP));
 bossSpawning=true;
 return load('boss').then(gl=>{BOSSP={gl,proto:rig(gl,2.68)};return buildBoss(BOSSP)})
  .catch(()=>buildBoss(null)).finally(()=>{bossSpawning=false})}
function buildBoss(src){if(BOSS)return BOSS;const base=src||ZP;if(!base)return null;
 const obj=SkeletonUtils.clone(base.proto);obj.rotation.order='YXZ';if(!src)obj.scale.multiplyScalar(1.45);
 obj.traverse(m=>{if(m.isMesh){const ms=[].concat(m.material).map(x=>{const c=x.clone();if(c.color)c.color.multiply(new THREE.Color(.8,.42,.36));return c});m.material=Array.isArray(m.material)?ms:ms[0]}});
 obj.position.set(wx(37),0,wz(3));IN.add(obj);const mixer=new THREE.AnimationMixer(obj),cl=base.gl.animations;
 /* Troll vem com 1 clip concatenado de 81,25s: fatia por faixa (30fps, holds medidos no binario) */
 const TROLL={idle:[.7,4.7],walk:[18,24],run:[12,14.5],attack:[41.7,42.93],hit:[58.37,58.77],death:[66.7,68.7]};
 const sliced=src&&cl[0]&&cl[0].duration>20;
 const sub=(name)=>{const[a,b]=TROLL[name];
  return mixer.clipAction(THREE.AnimationUtils.subclip(cl[0],name,Math.round(a*30),Math.round(b*30),30))};
 let act,runAct=null,atkAct=null,hitAct=null,deathAct=null;
 if(sliced){act=sub('walk');runAct=sub('run');atkAct=sub('attack');hitAct=sub('hit');deathAct=sub('death');
  deathAct.setLoop(THREE.LoopOnce);deathAct.clampWhenFinished=true;
  [act,runAct,atkAct,hitAct,deathAct].forEach(a=>{a.play();a.setEffectiveWeight(0)});act.setEffectiveWeight(1)}
 else{const clip=cl.find(c=>/walk|run/i.test(c.name))||cl[0];act=clip?mixer.clipAction(clip):null;if(act)act.play()}
 const hp=Math.round(36*DF().hp);
 BOSS={t:'z',boss:true,obj,mixer,act,hp,max:hp,h:2.68,rad:.6,yaw:-PI/2,st:'chase',lk:new THREE.Vector2(),home:3,wp:null,wait:0,think:0,next:null,cool:2,atk:0,hit:false,stag:0,slow:0,groan:0,dead:false,fall:0,side:1,
  dmg:24,lost:0,creak:0,idx:950,seen:false,charge:0,cd:4,stun:0,dir:new THREE.Vector2(),runAct,atkAct,hitAct,deathAct,sliced};enemies.push(BOSS);roar();sting(1.2);shake=.4;say('O PATRIARCA desperta e bloqueia a garagem!',4000);return BOSS}
function updBoss(e,dt){const o=e.obj.position;
 if(e.dead){if(e.deathAct){if(!e.deathOn){e.deathOn=1;[e.act,e.runAct,e.atkAct,e.hitAct].forEach(a=>a&&a.setEffectiveWeight(0));
   e.deathAct.reset();e.deathAct.setEffectiveWeight(1);e.deathAct.play()}
   e.mixer.update(dt);if(e.fall<1&&(e.fall+=dt/2)>=1)decal(o.x,o.z,2.2);return}
  if(e.fall<1){e.fall=Math.min(1,e.fall+dt*1.1);e.obj.rotation.x=-PI/2*ease(e.fall);o.y=.25*e.fall;if(e.fall>=1)decal(o.x,o.z,2.2)}return}
 const dx=P.pos.x-o.x,dz=P.pos.z-o.z,d=Math.hypot(dx,dz),ph2=e.hp<e.max/2;e.cool-=dt;e.cd-=dt;e.groan-=dt;let sp=0;
 if(e.stun>0){e.stun-=dt;if(e.hitAct){e.hitAct.setEffectiveWeight(1);if(e.act)e.act.setEffectiveWeight(0)}
  else e.obj.rotation.x=-.28;e.mixer.update(dt*(e.hitAct?1:.3));
  if(e.stun<=0){e.obj.rotation.x=0;if(e.hitAct)e.hitAct.setEffectiveWeight(0)}return}
 if(e.charge>0){e.charge-=dt;const v=(ph2?8.5:7)*DF().sp*dt,nx=o.x+e.dir.x*v,nz=o.z+e.dir.y*v;
  if(collides(nx,nz,.55)){e.charge=0;e.stun=2.4;shake=.5;noiseB(.4,.5,140);say('Ele bateu e ficou ATORDOADO — mire na cabeça!',2400)}else{o.x=nx;o.z=nz}
  if(d<1.7&&!e.hit){e.hit=true;hurt(e.dmg*1.25,o);_v.set(dx,0,dz).normalize().multiplyScalar(1.3);if(!collides(P.pos.x+_v.x,P.pos.z+_v.z,.42))P.pos.add(_v)}
  if(e.runAct){e.runAct.setEffectiveWeight(1);e.runAct.timeScale=1.6;if(e.act)e.act.setEffectiveWeight(0)}
  else if(e.act)e.act.timeScale=2.2;e.mixer.update(dt);e.obj.rotation.set(0,Math.atan2(e.dir.x,e.dir.y),0);return}
 if(e.cd<=0&&d>3.5&&d<14&&los(o.x,o.z,P.pos.x,P.pos.z)){e.cd=(ph2?4:6.5)+rnd(0,2);e.charge=1.5;e.hit=false;e.dir.set(dx/d,dz/d);roar();return}
 if(d<2.2&&e.cool<=0){e.cool=ph2?1.4:1.9;e.atk=.75;e.hit=false}let lean=0;
 if(e.atk>0){e.atk-=dt;const k=1-e.atk/.75;lean=Math.sin(k*PI)*.45;if(!e.hit&&k>.6){e.hit=true;shake=.4;if(d<2.5)hurt(e.dmg,o)}}else if(!P.dead){sp=(ph2?1.9:1.5)*DF().sp;moveTo(e,P.pos.x,P.pos.z,sp,dt)}
 e.yaw=angLerp(e.yaw,Math.atan2(dx,dz),1-Math.pow(.01,dt));e.obj.rotation.set(lean,e.yaw,0);
 if(e.atkAct){e.atkAct.setEffectiveWeight(e.atk>0?1:0);if(e.act)e.act.setEffectiveWeight(e.atk>0?0:1);
  if(e.runAct)e.runAct.setEffectiveWeight(0)}
 if(e.act)e.act.timeScale=(e.sliced?1.4:.5)+sp*.4;e.mixer.update(dt);
 if(e.groan<=0){e.groan=rnd(2.5,5);if(AC)tone(52,1,'sawtooth',.12,-18,pan(o.x,o.z,2.4))}}
const _fire=fire;fire=function(){const h0=BOSS&&!BOSS.dead?BOSS.hp:0;_fire();if(BOSS&&!BOSS.dead&&BOSS.stun>0&&BOSS.hp<h0)BOSS.hp-=h0-BOSS.hp;if(BOSS&&BOSS.hp<=0&&!BOSS.dead){BOSS.dead=true;state.kills++}};
/* ---- mini-chefe: O Açougueiro (Diário 2, Sala de Jantar; cutelo, agarrão, atordoamento, recompensa) ----
   Kalaban descartado no check (só clip Walking, sem ataque): usa clone do zumbi
   atual maior + avental sujo + cutelo procedural. */
let miniSpawning=false;
function makeCutelo(){const g=new THREE.Group();
 const blade=bx(0,.16,0,.36,.3,.025,std({color:0x9aa2ac,metalness:.85,roughness:.3,envMapIntensity:.8}),g,false);
 bx(0,.02,.004,.36,.05,.028,std({color:0x6d0f14,roughness:.45}),g,false); /* fio ensanguentado */
 const grip=cy(0,-.14,0,.028,.032,.24,std({color:0x4a2c18,roughness:.85}),g,8);
 g.position.set(.58,1.22,.22);g.rotation.z=-.35;return g}
function buildMini(src){if(MINI||EV.miniDown)return MINI;
 const base=src||ZP;if(!base)return null;
 const obj=SkeletonUtils.clone(base.proto);obj.rotation.order='YXZ';
 if(!src)obj.scale.multiplyScalar(1.16); /* 1,85m -> ~2,15m */
 obj.traverse(m=>{if(m.isMesh){const ms=[].concat(m.material).map(x=>{const c=x.clone();
  if(c.color)c.color.multiply(new THREE.Color(.72,.5,.42));return c});
  m.material=Array.isArray(m.material)?ms:ms[0]}});
 const apron=bx(0,1.0,.40,.64,.92,.04,std({color:0x8a7a63,roughness:.95}),obj,false);
 bx(0,.82,.425,.5,.4,.012,std({color:0x5e0d12,roughness:.6}),obj,false); /* mancha no avental */
 const cutelo=makeCutelo();obj.add(cutelo);
 obj.position.set(wx(12.6),0,wz(12));IN.add(obj);
 const mixer=new THREE.AnimationMixer(obj),cl=base.gl.animations,
  clip=cl.find(c=>/^(walk|Walk1|mixamo\.com)$/i.test(c.name))||cl[0],
  act=clip?mixer.clipAction(clip):null;if(act)act.play();
 const atkClip=cl.find(c=>/attack|grab|bite/i.test(c.name)),
  atkAct=atkClip&&atkClip!==clip?mixer.clipAction(atkClip):null;
 if(atkAct){atkAct.play();atkAct.setEffectiveWeight(0)}
 const hp=Math.round(24*DF().hp);
 MINI={t:'z',boss:true,mini:true,obj,mixer,act,atkAct,cutelo,hp,max:hp,h:2.15,rad:.52,
  yaw:Math.atan2(P.pos.x-obj.position.x,P.pos.z-obj.position.z),st:'chase',lk:new THREE.Vector2(),
  home:6,wp:null,wait:0,think:0,next:null,cool:1.2,atk:0,hit:false,stag:0,slow:0,groan:0,
  dead:false,fall:0,side:1,dmg:18,lost:0,creak:0,idx:960,seen:true,stun:0,aw:0,rewarded:false};
 enemies.push(MINI);EV.mini=1;return MINI}
function spawnMini(){if(MINI||EV.miniDown)return Promise.resolve(MINI);
 return Promise.resolve(buildMini(null))}
function miniReward(){if(!MINI||EV.miniDown)return;EV.miniDown=1;BT.charge=1;
 const o=MINI.obj.position;
 [['ammo',12,'Munição (+12)',.7],['herb',0,'Erva medicinal',-.7]].forEach(([k,n,name,off])=>{
  const d={id:'mini-'+k,k,n,name,tx:0,ty:0};
  const g=itemMesh(Object.assign({},d,{tx:tileX(o.x+off),ty:tileY(o.z)}));
  g.position.set(o.x+off,.01,o.z+.4);
  items.push({d,i:items.length,g,taken:false})});
 sting(1);say('O Açougueiro caiu! Ele largou munição e uma erva.',4200)}
function updMini(e,dt){const o=e.obj.position;
 if(e.dead){if(e.fall<1){e.fall=Math.min(1,e.fall+dt*1.2);e.obj.rotation.x=-PI/2*ease(e.fall);o.y=.2*e.fall;
   if(e.fall>=1)decal(o.x,o.z,1.8)}miniReward();return}
 const dx=P.pos.x-o.x,dz=P.pos.z-o.z,d=Math.hypot(dx,dz),ph2=e.hp<e.max/2;
 e.cool-=dt;e.think-=dt;e.groan-=dt;e.slow=Math.max(0,e.slow-dt);let sp=0,lean=0;
 if(e.stun>0){e.stun-=dt;e.obj.rotation.set(-.3,e.yaw,0);
  e.cutelo.rotation.x=lerp(e.cutelo.rotation.x,.9,1-Math.pow(.001,dt));
  if(e.atkAct)e.atkAct.setEffectiveWeight(0);
  e.mixer.update(dt*.3);if(e.stun<=0)e.obj.rotation.x=0;return}
 if(d<2.05&&e.cool<=0&&!P.dead){e.cool=ph2?1.9:2.4;e.atk=.9;e.hit=false;
  if(AC)noiseB(.35,.12,2600,'bandpass',pan(o.x,o.z,1.4),6)} /* cutelo raspando: aviso do agarrão */
 if(e.atk>0){e.atk-=dt;const k=1-e.atk/.9;
  e.cutelo.rotation.x=k<.55?-2.4*ease(k/.55):lerp(-2.4,.7,(k-.55)/.45);
  lean=k<.55?-.18*k/.55:.34*Math.sin((k-.55)/.45*PI);
  if(!e.hit&&k>=.55){e.hit=true;
   if(d<2.35&&!P.dead){ /* agarrão: puxa o jogador e crava o cutelo */
    const fx=o.x+dx/(d||1)*1.05,fz=o.z+dz/(d||1)*1.05;
    if(!collides(fx,fz,.42)){P.pos.x=lerp(P.pos.x,fx,.7);P.pos.z=lerp(P.pos.z,fz,.7)}
    P.sneak=false;hurt(e.dmg,o);shake=.5;say('Ele te agarrou! Afaste-se e mire na cabeça!',2200)}
   else{e.stun=2;shake=.35;noiseB(.3,.4,150);
    say('O cutelo cravou no chão — ele está ATORDOADO, dano dobrado!',2600)}}}
 else if(!P.dead){sp=(ph2?2.0:1.65)*DF().sp*(e.slow>0?.5:1);moveTo(e,P.pos.x,P.pos.z,sp,dt);
  e.cutelo.rotation.x=Math.sin(TT*2.2)*.25}
 e.yaw=angLerp(e.yaw,Math.atan2(dx,dz),1-Math.pow(.01,dt));
 e.obj.rotation.set(lean,e.yaw,sp>0?Math.sin(TT*3.4)*.04:0);
 if(e.act)e.act.timeScale=.55+sp*.4;
 if(e.atkAct){e.aw=lerp(e.aw,e.atk>0?1:0,1-Math.pow(.0001,dt));
  e.atkAct.setEffectiveWeight(e.aw);if(e.act)e.act.setEffectiveWeight(1-e.aw*.85)}
 e.mixer.update(dt);
 if(e.groan<=0){e.groan=rnd(2.5,5);if(AC)tone(58,1,'sawtooth',.12,-20,pan(o.x,o.z,1.9))}}
const _updMini=updEnemy;updEnemy=function(e,dt){if(e.mini)return updMini(e,dt);return _updMini(e,dt)};
const _fireMini=fire;fire=function(){const h0=MINI&&!MINI.dead?MINI.hp:0;_fireMini();
 if(!MINI||MINI.dead||h0<=0)return;const delta=h0-MINI.hp;if(delta<=0)return;
 if(MINI.stun>0)MINI.hp-=delta; /* atordoado: dano dobrado, igual ao Patriarca */
 else if(delta>=5){MINI.stun=1.6;say('Tiro na cabeça! O Açougueiro ficou ATORDOADO — dano dobrado!',2400)}};
const _interactMini=interact;interact=function(){const had=!!P.docs.d2;_interactMini();
 if(!had&&P.docs.d2&&!EV.mini&&!EV.miniDown)spawnMini()};
const _resetMini=resetWorld;resetWorld=function(sv){_resetMini(sv);
 if(EV.mini&&!EV.miniDown&&P.docs.d2&&!MINI)spawnMini()};
const _survMini=survival;survival=function(dt){_survMini(dt);
 if(MINI&&!MINI.dead&&!EV.miniAnn&&!state.ui){EV.miniAnn=1;roar();sting(1.1);shake=.4;
  say('O AÇOUGUEIRO entrou na Sala de Jantar! Desvie do agarrão ou mire na cabeça!',4400)}
 if(MINI&&MINI.dead)miniReward()};
/* ---- cozinha mais rica (procedural, leve) ---- */
let FLIES=null;const SINK=new V3(wx(9.25),1,edge.s(22)-.31);
{const S=edge.s(22),X=wx(8.4);bx(X,2.25,S-.2,4.3,.85,.38,MAT.wood);for(let i=0;i<4;i++)bx(X-1.6+i*1.07,2.25,S-.005,.02,.55,.02,MAT.brass,IN,false);
 bx(SINK.x,.935,SINK.z,.72,.03,.5,MAT.steel,IN,false);plane(.58,.36,std({color:0x0d0f11,roughness:.15,metalness:.7}),SINK.x,.952,SINK.z);cy(SINK.x,1.1,S-.52,.018,.018,.32,MAT.steel,IN,8);
 cy(wx(8.6),2.45,wz(20.2),.025,.025,2.2,MAT.iron,IN,6).rotation.z=PI/2;[-.8,-.3,.25,.75].forEach((o,i)=>{cy(wx(8.6)+o,2.22,wz(20.2),.01,.01,.42,MAT.iron,IN,4);cy(wx(8.6)+o,1.96,wz(20.2),.13+i*.02,.11+i*.02,.13,i%2?MAT.iron:std({color:0x7a4a2a,metalness:.8,roughness:.35}))});
 bx(wx(9.9),1.42,S-.03,.9,.04,.04,MAT.iron,IN,false);[0,1,2,3].forEach(i=>bx(wx(9.55)+i*.22,1.3,S-.06,.035,.24,.01,MAT.steel,IN,false));
 bx(wx(8.15),.82,wz(20.3),.5,.04,.32,std({color:0x6b4a2c,roughness:.8}));bx(wx(8.2),.9,wz(20.3),.2,.12,.02,MAT.steel).rotation.z=.25;decal(wx(8.15),wz(20.3),.22,bloodTex,.845);
 const HX=wx(10.9),HZ=wz(19.5);cy(HX,2.9,HZ,.01,.01,1,MAT.iron,IN,4);const cc=mesh(new THREE.CapsuleGeometry(.22,.7,6,10),std({color:0x5a1414,roughness:.5}),HX,1.85,HZ);cc.scale.set(1,1,.7);decal(HX,HZ,.7);
 const N=edge.n(19);bx(wx(8.5),1.7,N+.14,2.6,.04,.28,MAT.wood);for(let i=0;i<8;i++)cy(wx(7.4)+i*.32,1.83,N+.14,.06,.06,.2+Math.random()*.08,std({color:new THREE.Color().setHSL(.08+Math.random()*.15,.4,.25),roughness:.3}),IN,10);
 [-.4,.4].forEach(o=>{cy(wx(8.6)+o,.81,wz(20.3),.13,.11,.02,MAT.white,IN,16);mesh(new THREE.SphereGeometry(.06,8,6),std({color:0x3c3a1a,roughness:1}),wx(8.6)+o,.84,wz(20.3))});
 const fa=new Float32Array(30*3),fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(fa,3));FLIES={p:new THREE.Points(fg,new THREE.PointsMaterial({color:0x111111,size:.025})),c:[[HX,1.7,HZ],[wx(8.6),1,wz(20.3)]]};IN.add(FLIES.p)}
/* ---- sustos aleatórios (diretor de tensão) ---- */
let scareT=rnd(30,50),lastScare='',dripT=0,cawT=10;
function scares(dt){if((scareT-=dt*DF().scare)>0)return;scareT=rnd(26,56);if(enemies.some(e=>!e.dead&&!e.sleep&&(e.st==='chase'||e.boss)&&e.obj.position.distanceTo(P.pos)<10))return;
 const opts=['crow','blackout','slam','steps','phone','box','ghost'].filter(k=>k!==lastScare),k=opts[Math.random()*opts.length|0];lastScare=k;
 if(k==='crow'&&crowStrike(nearWindow(14)))return;
 if(k==='blackout'){BO=1.8;whisper(P.pos.x+rnd(-3,3),P.pos.z+rnd(-3,3));sting(.5)}
 else if(k==='slam'){const a=rnd(0,PI*2),x=P.pos.x+Math.sin(a)*7,z=P.pos.z+Math.cos(a)*7;if(AC){noiseB(.35,.55,160,'lowpass',pan(x,z));creak(x,z)}shake=.22}
 else if(k==='steps'){for(let i=0;i<7;i++)setTimeout(()=>AC&&noiseB(.09,.16,220,'lowpass',pan(P.pos.x+lerp(-6,6,i/6),P.pos.z+rnd(-2,2),4.3)),i*330)}
 else if(k==='phone'&&AC){const d=pan(wx(21),wz(3),1);for(let r=0;r<3;r++)for(let b=0;b<2;b++)setTimeout(()=>{tone(440,.4,'square',.03,0,d);tone(480,.4,'square',.03,0,d)},r*2600+b*500)}
 else if(k==='box')musicBox();else showGhost()}
/* ---- loop extra (roda depois do loop principal) ---- */
function survival(dt){const rn=ROOMS[state.room]?ROOMS[state.room].n:'';
 if(!EV.dog1&&state.power&&rn==='Corredor Norte'&&P.pos.x>wx(21)){EV.dog1=1;dogFrom(39,7.5)}
 if(!EV.dog2&&P.keys.silver&&rn==='Corredor Sul'&&P.pos.x<wx(14)){EV.dog2=1;dogFrom(0,16.5);if(DF().hp>1.2)setTimeout(()=>dogFrom(0,16.5),900)}
 if(!EV.boss&&state.doors.E&&rn==='Garagem'){EV.boss=1;spawnBoss()}
 if(BOSS&&BOSS.dead&&!EV.bossDown){EV.bossDown=1;sting(1);say('O Patriarca caiu. A saída está livre — FUJA para o leste!',4200)}
 if(BOSS&&!BOSS.dead&&P.pos.x>wx(36)&&!EV.bossHint){EV.bossHint=1;say('Ele bloqueia a saída. Derrube o Patriarca!',2500)}
 if(!EV.sleepHint&&enemies.some(e=>e.sleep&&e.obj.position.distanceTo(P.pos)<6)){EV.sleepHint=1;say('Um corpo se mexe no chão... Ande em silêncio (🤫 ou C) para não acordá-lo.',4200)}
 for(const e of enemies)if(!e.dead&&!e.sleep&&e.hp<e.max&&(e.drip=(e.drip||1)-dt)<=0){e.drip=rnd(.9,1.6);decal(e.obj.position.x+rnd(-.2,.2),e.obj.position.z+rnd(-.2,.2),.22)}
 scares(dt);music2(dt);if(BOSS||MINI)bossBar(true);if((dripT-=dt)<=0){dripT=1.6;if(AC&&near(SINK,7))tone(1900,.05,'sine',.03,-900,pan(SINK.x,SINK.z,1))}}
function post(dt){for(let i=mists.length-1;i>=0;i--){const m=mists[i];m.t+=dt;m.s.scale.setScalar(.3+m.t*1.6);m.s.material.opacity=Math.max(0,1-m.t/.5);if(m.t>.5){IN.remove(m.s);mists.splice(i,1)}}
  if(crow){const c=crow,m=c.m;c.t+=dt;if(c.mixer)c.mixer.update(dt);
   if(c.t<.4){const s=.1+c.t/.4*.85;if(c.anim)m.scale.setScalar(c.bs*s);else m.scale.set(s,s*(.55+.45*Math.abs(Math.sin(c.t*38))),1)}
  else if(!c.hit){c.hit=true;if(c.anim)m.scale.setScalar(c.bs);else m.scale.set(1,1,1);const cm=new THREE.Mesh(new THREE.PlaneGeometry(1.05,1.05),new THREE.MeshBasicMaterial({map:crackTex,transparent:true,depthWrite:false}));
   c.w.getWorldPosition(cm.position);c.w.getWorldQuaternion(cm.quaternion);cm.position.add(_v.set(0,.12,.008).applyQuaternion(cm.quaternion));IN.add(cm);
   if(AC){const d=pan(m.position.x,m.position.z,1.8);noiseB(.18,.5,240,'lowpass',d);glass(m.position.x,m.position.z)}sting(.8);shake=.25}
    else{m.position.y-=dt*.7;if(!c.anim)m.material.opacity=Math.max(0,1-(c.t-.4)/.9);if(c.t>1.3){IN.remove(m);crow=null}}}
 if(FLIES&&IN.visible&&near(SINK,9)&&(Q.tier>0||Q.fc%3===0)){const nf=Q.tier===0?12:30,a=FLIES.p.geometry.attributes.position.array;
  FLIES.p.geometry.setDrawRange(0,nf);
  for(let i=0;i<nf;i++){const c=FLIES.c[i%2],t=TT*(3+i%5)+i;a[i*3]=c[0]+Math.sin(t)*.25;a[i*3+1]=c[1]+Math.sin(t*1.7)*.15;a[i*3+2]=c[2]+Math.cos(t*1.3)*.25}FLIES.p.geometry.attributes.position.needsUpdate=true}
 if(Q.fc%30===0)clouds.forEach((c,i)=>c.visible=Q.tier>0||i<3)
 if(OUT.visible&&(cawT-=dt)<=0){cawT=rnd(12,25);caw(rnd(-40,40),rnd(-200,-120))}
 renderer.toneMappingExposure=IN.visible?(P.light?1.56:1.36):1.4;hemi.intensity=IN.visible?(P.light?(MOBILE?.88:.56):(MOBILE?.72:.46)):(MOBILE?.42:.34);
 if(BO>0){BO-=dt;chand.forEach(c=>c.l&&(c.l.intensity=0));fireLight.intensity*=.05;candleLights.forEach(l=>l.intensity=0);flash.intensity*=Math.random()<.45?0:1}}
const _reset=resetWorld;resetWorld=function(sv){if(sv&&sv.dif)DIFF=sv.dif;EV=Object.assign({},sv&&sv.ev||{});crow=null;BO=0;P.sneak=false;WINS.forEach(w=>w.material=winMat);_reset(sv);bossBar(false);
 const b=$('btnSneak');if(b)b.classList.remove('on');setTimeout(()=>state.mode==='play'&&say('Dificuldade: '+DF().n,1800),1500)};
const _save=save;save=function(cp){_save(cp);try{const s=localStorage.getItem(SAVE);if(s&&cp)localStorage.setItem('ms-cap-'+cp,s)}catch(e){}};
const _step=step;step=function(dt){_step(dt);if(state.mode==='play'&&!state.ui)survival(dt);post(dt)};

/* ================= Visual noir (inspiração Max Payne) ================= */
const NR={shots:state.shots,cas:[],tr:[],man:null,mix:null,hp:-1,bt:-1,cls:''};
{const css=document.createElement('style');css.textContent=`
#start{background:radial-gradient(ellipse at 78% 46%,rgba(0,0,0,0) 30%,rgba(0,0,0,.55) 100%),linear-gradient(90deg,rgba(0,0,0,.95) 0%,rgba(0,0,0,.84) 32%,rgba(0,0,0,.3) 60%,rgba(0,0,0,0) 78%)!important;align-items:flex-start;text-align:left}
#start>div:first-child{align-self:flex-start}
#start h1{font-family:Impact,Haettenschweiler,'Oswald','Arial Narrow Bold','Arial Narrow',sans-serif-condensed,sans-serif;font-weight:900;color:#c4161c;letter-spacing:.015em;line-height:.88;font-size:clamp(40px,min(14vw,16vh),104px);margin-top:6px;text-shadow:0 3px 0 #000,0 0 30px rgba(0,0,0,.8);animation:none}
#start #btnChar{font-size:14px;color:#8d8d8d;letter-spacing:.08em}
#start .small{color:#9a9a9a;letter-spacing:.32em;text-transform:uppercase;font:600 11px 'Arial Narrow',sans-serif-condensed,Arial,sans-serif}
#start .mpSub{color:#f2f2f2!important;letter-spacing:.62em!important;font-size:13px!important;margin-top:12px!important}
#start .menu{align-items:flex-start!important;min-width:0}
#start .play{background:none!important;border:0;border-radius:0;margin:1px 0;padding:5px 0;color:#cfcfcf;font:400 21px/1.12 'Arial Narrow','Roboto Condensed',sans-serif-condensed,Arial,sans-serif;letter-spacing:.015em;text-align:left;text-shadow:0 2px 8px #000;transition:color .15s,padding .15s}
#start #btnContinue,#start #btnStart{font-size:31px;color:#fff}
#start .play:hover,#start .play:focus-visible,#start .play.mpOn{color:#e3262e;padding-left:12px;outline:none}
#difRow{justify-content:flex-start!important;margin:0 0 4px!important;gap:2px!important}
#difRow button{background:none!important;border:0!important;color:#7d7d7d!important;font:700 12px 'Arial Narrow',sans-serif-condensed,Arial,sans-serif!important;letter-spacing:.14em!important;text-transform:uppercase;padding:5px 9px 5px 0!important}
#difRow button.on{color:#e3262e!important}
#start .keys{display:none}#loading{color:#888;font:italic 13px Georgia,serif;margin-top:6px}
#mpDesc{position:absolute;left:calc(env(safe-area-inset-left) + 22px);right:22px;bottom:calc(env(safe-area-inset-bottom) + 12px);color:#b9b9b9;font:italic 14px Georgia,serif;letter-spacing:.02em;pointer-events:none;text-shadow:0 1px 4px #000}
@media (orientation:portrait){#start{background:linear-gradient(180deg,rgba(0,0,0,.88) 0%,rgba(0,0,0,.2) 34%,rgba(0,0,0,.25) 52%,rgba(0,0,0,.92) 82%)!important}#start .menu{margin-bottom:34px}}
#introImg{filter:grayscale(.85) sepia(.16) contrast(1.55) brightness(.9)}
#introShade{background:radial-gradient(rgba(0,0,0,.32) 30%,transparent 34%) 0 0/5px 5px,radial-gradient(ellipse at center,transparent 42%,rgba(0,0,0,.82))!important}
#introSub{left:calc(env(safe-area-inset-left) + 16px)!important;transform:none!important;width:auto!important;max-width:min(80vw,580px);text-align:left!important;background:#eee6cb;color:#121212!important;border:2px solid #111;box-shadow:6px 6px 0 rgba(0,0,0,.88);padding:10px 14px;font:700 clamp(14px,3.9vw,18px)/1.42 'Courier New',Courier,monospace!important;text-shadow:none!important}
#introSub:empty{visibility:hidden}
#cpTag{color:#e3262e!important}
#hpbar,#btbar,#top .panel>.small:first-child{display:none!important}
#mpHud{display:flex;align-items:flex-end;gap:7px;margin:2px 0 3px}
#mpHud svg{width:30px;height:66px;filter:drop-shadow(0 1px 2px #000)}
#mpGlass{position:relative;width:9px;height:58px;border:1.5px solid rgba(225,228,235,.6);border-radius:5px;background:rgba(0,0,0,.45);overflow:hidden}
#mpSand{position:absolute;left:0;right:0;bottom:0;height:100%;background:linear-gradient(#ffe2a0,#d4902e);transition:height .2s}
#mpGlass.on #mpSand{background:linear-gradient(#ffd08a,#ff7a2e)}
#mpGlassI{font-size:11px;color:#ddd;text-align:center;line-height:1}
.btn,.sb{background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.3),rgba(130,136,146,.2) 36%,rgba(16,18,22,.55) 74%);border:2px solid rgba(214,218,226,.55);box-shadow:inset 0 0 0 3px rgba(0,0,0,.28),inset 0 -7px 12px rgba(0,0,0,.4),0 3px 10px rgba(0,0,0,.5)}
#btnShoot{background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.32),rgba(150,46,46,.32) 40%,rgba(42,8,8,.6) 76%)}
canvas.mpNoir{filter:grayscale(1) contrast(1.32) brightness(.96)}canvas.mpBT{filter:sepia(.55) contrast(1.16) saturate(1.25)}`;document.head.appendChild(css)}
/* Menu estilo noir: texto puro, item principal maior, linha de descrição */
{const st=$('start'),m=st&&st.querySelector('.menu');
 if(m){const T={btnContinue:['Continuar','Retome a noite a partir do último checkpoint salvo.'],btnStart:['Novo Jogo','Comece uma nova noite na mansão.'],
  btnCaps:['Capítulos','Volte a um capítulo que você já alcançou.'],btnIntro:['Abertura','Reveja a abertura em quadrinhos noir.'],btnFullMenu:['Tela Cheia','Alterne a tela cheia para mais imersão.']};
  const def=MOBILE?'Joystick anda • arraste para olhar • botões na tela':'WASD anda • mouse olha • clique atira • E usa • R recarrega';
  const d=document.createElement('div');d.id='mpDesc';d.textContent=def;st.appendChild(d);
  const bs=$('btnStart'),bc=$('btnContinue'),dr=$('difRow');if(bc&&bs)m.insertBefore(bc,bs);if(dr&&bs)bs.after(dr);
  const sub=st.querySelector('h1+.small');if(sub){sub.textContent='Survival Horror';sub.classList.add('mpSub')}
  for(const id in T){const b=$(id);if(!b)continue;b.textContent=T[id][0];
   const on=()=>{d.textContent=T[id][1];m.querySelectorAll('.mpOn').forEach(x=>x.classList.remove('mpOn'));b.classList.add('mpOn')};
   b.addEventListener('pointerenter',on);b.addEventListener('focus',on);b.addEventListener('touchstart',on,{passive:true})}
  if(dr){const on=()=>{d.textContent='Dificuldade: muda dano, munição e agressividade dos inimigos.'};dr.addEventListener('pointerenter',on);dr.addEventListener('touchstart',on,{passive:true})}}}
/* HUD: silhueta do corpo (dano em vermelho) + ampulheta da câmera lenta */
{const pan=document.querySelector('#top .panel');if(pan){const BODY='M20 1.5a7 7 0 1 1 0 14a7 7 0 1 1 0-14zM11 19h18l5 4l3 22l-4 1l-5-16v18l3 38h-7l-3-30h-2l-3 30h-7l3-38V30l-5 16l-4-1l3-22z';
 const h=document.createElement('div');h.id='mpHud';h.innerHTML=`<svg viewBox="0 0 40 88" aria-label="Vida"><defs><clipPath id="mpClip"><rect id="mpRect" x="0" y="88" width="40" height="0"/></clipPath></defs><path d="${BODY}" fill="#a3a8b0" fill-opacity=".5" stroke="#d9dce2" stroke-opacity=".7" stroke-width="1"/><path d="${BODY}" fill="#c3121c" clip-path="url(#mpClip)"/></svg><div><div id="mpGlassI">⌛</div><div id="mpGlass"><div id="mpSand"></div></div></div>`;pan.prepend(h)}
 const bsh=$('btnShoot');if(bsh)bsh.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path style="fill:currentColor;stroke:none" d="M3 8h15l1-2h2v4h-2v1h-5l-1 2h-2l-1 5H6l1-5H3z"/></svg>'}
function mpHud(){const hp=Math.round(clamp(P.hp,0,100)),bt=BT.on>0?Math.round(BT.on/4.5*100):Math.round(BT.charge*100);
 if(hp!==NR.hp){NR.hp=hp;const r=$('mpRect');if(r){const d=(100-hp)/100*88;r.setAttribute('y',88-d);r.setAttribute('height',d)}}
 if(bt!==NR.bt){NR.bt=bt;const s=$('mpSand');if(s)s.style.height=bt+'%';const g=$('mpGlass');if(g)g.classList.toggle('on',BT.on>0)}}
/* Interior: lambri com chair rail, vigas de madeira no teto, luminárias cônicas penduradas */
const panelTex=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#4a2c16';g.fillRect(0,0,w,h);
 for(let i=0;i<60;i++){g.strokeStyle=`rgba(${20+Math.random()*30|0},10,4,${.12+Math.random()*.2})`;g.lineWidth=1+Math.random()*2;const y=Math.random()*h;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+rnd(-6,6),w*.7,y+rnd(-6,6),w,y);g.stroke()}
 for(const x0 of[12,134]){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x0,14,110,h-28);g.fillStyle='rgba(255,214,150,.07)';g.fillRect(x0+6,20,98,h-40);
  g.strokeStyle='rgba(255,220,160,.18)';g.lineWidth=2;g.strokeRect(x0+1,15,108,h-30);g.strokeStyle='rgba(0,0,0,.5)';g.strokeRect(x0+6,20,98,h-40)}},1,1);
{const PAN=std({map:panelTex,roughness:.55,envMapIntensity:.45}),RAIL=std({map:tex('wood_d.webp',2,.1),color:0x6a4426,roughness:.45,envMapIntensity:.5}),faces=[];
 for(const[x,y]of wallT)for(const[dx,dy]of[[0,-1],[0,1],[-1,0],[1,0]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=MW||ny>=MH||MAP[ny][nx]==='#')continue;
  faces.push([wx(x)+dx*(TS/2+.012),wz(y)+dy*(TS/2+.012),dx?PI/2:0])}
 const put=(geo,mat,y)=>{const m=new THREE.InstancedMesh(geo,mat,faces.length),o=new THREE.Object3D();faces.forEach(([x,z,r],i)=>{o.position.set(x,y,z);o.rotation.set(0,r,0);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.receiveShadow=true;IN.add(m)};
 put(new THREE.BoxGeometry(TS,.78,.024),PAN,.63);put(new THREE.BoxGeometry(TS,.065,.07),RAIL,1.04);
 const BEAM=std({map:tex('wood_d.webp',10,1),color:0x3b2414,roughness:.8,envMapIntensity:.25}),n=Math.floor(MH*TS/2.4),bm=new THREE.InstancedMesh(new THREE.BoxGeometry(MW*TS,.22,.26),BEAM,n),o=new THREE.Object3D();
 for(let i=0;i<n;i++){o.position.set(0,WALL_H-.11,-MH*TS/2+1.2+i*2.4);o.updateMatrix();bm.setMatrixAt(i,o.matrix)}IN.add(bm)}
const LAMPS=[];[5,11,17,23,29,35].forEach(x=>{LAMPS.push([x,7.5],[x,16.5])});
[[11.5,3],[21.5,3],[33,3],[5.5,12],[26.5,12],[35.5,12],[8.5,20.5],[20.5,20.5],[32.5,20],[2.5,20],[14.5,20],[26.5,20],[37.5,20]].forEach(p=>LAMPS.push(p));
const poolTex=canvasTex(128,128,(g,w,h)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,214,150,1)');r.addColorStop(.45,'rgba(255,180,100,.35)');r.addColorStop(1,'rgba(255,160,80,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});
const lampM={shade:std({color:0x1f2a24,metalness:.65,roughness:.42,side:THREE.DoubleSide,envMapIntensity:.8}),bulb:new THREE.MeshBasicMaterial({color:0xffe0b0}),
 pool:new THREE.MeshBasicMaterial({map:poolTex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false})};
{const L=LAMPS.length,o=new THREE.Object3D(),mk=(geo,mat,y)=>{const m=new THREE.InstancedMesh(geo,mat,L);LAMPS.forEach(([x,z],i)=>{o.position.set(wx(x),y,wz(z));o.rotation.set(0,0,0);if(y<.1)o.rotation.x=-PI/2;o.updateMatrix();m.setMatrixAt(i,o.matrix)});IN.add(m);return m};
 mk(new THREE.CylinderGeometry(.008,.008,.72,5),MAT.iron,WALL_H-.36);mk(new THREE.ConeGeometry(.34,.3,20,1,true),lampM.shade,WALL_H-.87);
 mk(new THREE.SphereGeometry(.075,10,8),lampM.bulb,WALL_H-1.0);mk(new THREE.PlaneGeometry(3.4,3.4),lampM.pool,.018).renderOrder=2}
/* Corredores e quartos: aparadores com vaso de planta e quadros, cabideiro com jaqueta de couro, guarda-roupa veneziana */
{const POT=std({color:0x8a4a2a,roughness:.85}),LEAF=std({color:0x2f4a22,roughness:.7}),LEATHER=std({color:0x3a2418,roughness:.38,metalness:.05,envMapIntensity:.6});
 const louvre=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#8a4a1c';g.fillRect(0,0,w,h);for(let y=10;y<h-10;y+=7){g.fillStyle='rgba(40,16,4,.6)';g.fillRect(8,y,w-16,2);g.fillStyle='rgba(255,190,120,.16)';g.fillRect(8,y+2,w-16,2)}
  g.strokeStyle='rgba(30,12,2,.8)';g.lineWidth=5;g.strokeRect(4,4,w-8,h-8);g.fillStyle='rgba(30,12,2,.8)';g.fillRect(w/2-2,0,4,h)});
 const plant=(x,y,z,p)=>{cy(x,y+.13,z,.13,.1,.26,POT,p);for(let i=0;i<7;i++){const a=i/7*PI*2,l=mesh(new THREE.ConeGeometry(.06,.5,6),LEAF,x+Math.sin(a)*.09,y+.45,z+Math.cos(a)*.09,p);l.rotation.set(Math.cos(a)*.5,0,-Math.sin(a)*.5)}};
 const sideboard=(tx,ty,hue,title)=>{const x=wx(tx),z=edge.n(ty)+.25,g=grp(x,z,0);bx(0,.42,0,1.7,.84,.46,MAT.wood,g);bx(0,.86,0,1.78,.04,.5,MAT.dark,g);
  for(const s of[-.42,.42])bx(s,.5,.235,.74,.5,.02,MAT.dark,g,false);plant(-.55,.88,0,g);painting(x,1.95,edge.n(ty)+.05,0,hue,title);addCol(x,z,1.78,.52)};
 sideboard(14.5,7,28,'Retrato');sideboard(25,7,205,'Paisagem');sideboard(11,16,350,'Patriarca');sideboard(31,16,120,'Cais');
 {const x=edge.w(1)+.32,z=wz(1.4),g=grp(x,z,PI/2);cy(0,.92,0,.025,.03,1.84,MAT.dark,g);cy(0,.03,0,.24,.26,.05,MAT.dark,g);
  for(let i=0;i<4;i++){const hk=bx(Math.sin(i*PI/2)*.1,1.78,Math.cos(i*PI/2)*.1,.02,.02,.2,MAT.brass,g,false);hk.rotation.y=i*PI/2}
  const j=grp(0,.16,0,g);j.position.y=1.12;bx(0,0,0,.46,.62,.16,LEATHER,j);bx(0,.33,0,.2,.06,.14,LEATHER,j);for(const s of[-.26,.26])bx(s,-.04,0,.1,.56,.13,LEATHER,j).rotation.z=s*.08;addCol(x,z,.5,.5)}
 {const x=wx(2.2),z=edge.n(10)+.32,g=grp(x,z,0);bx(0,1.06,0,1.32,2.12,.62,MAT.wood,g);bx(0,2.16,0,1.42,.08,.68,MAT.dark,g);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(1.24,1.98),std({map:louvre,roughness:.6,envMapIntensity:.4}));f.position.set(0,1.06,.312);g.add(f);
  for(const s of[-.06,.06])bx(s,1.06,.33,.03,.12,.03,MAT.brass,g,false);addCol(x,z,1.36,.66)}}
mflash.scale.setScalar(.78);
/* Cápsulas ejetadas e traçantes (lentas na câmera lenta) */
const casGeo=new THREE.CylinderGeometry(.011,.011,.034,6),trGeo=new THREE.CylinderGeometry(.007,.007,1.5,4);trGeo.rotateX(PI/2);
const trMat=new THREE.MeshBasicMaterial({color:0xffd890,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false});
function shotFx(){const W=WEAPONS[P.weapon]||{};if(W.melee||P.weapon==='flame')return;const rt=new V3(aimDir.z,0,-aimDir.x).normalize();
 if(NR.cas.length>30){const c=NR.cas.shift();scene.remove(c.m)}const c=new THREE.Mesh(casGeo,P.weapon==='shotgun'?std({color:0x9a1a14,roughness:.5}):MAT.brass);
 c.position.copy(muzzle).addScaledVector(aimDir,-.18);scene.add(c);NR.cas.push({m:c,v:rt.clone().multiplyScalar(rnd(1.4,2.2)).add(new V3(0,rnd(2,2.8),0)).addScaledVector(aimDir,-.4),s:new V3(rnd(-20,20),rnd(-20,20),rnd(-20,20)),t:0,b:0});
 const n=P.weapon==='shotgun'?5:1;for(let i=0;i<n;i++){const t=new THREE.Mesh(trGeo,trMat),d=aimDir.clone();if(n>1)d.add(new V3(rnd(-.06,.06),rnd(-.04,.04),rnd(-.06,.06))).normalize();
  t.position.copy(muzzle).addScaledVector(d,.9);t.lookAt(t.position.clone().add(d));scene.add(t);NR.tr.push({m:t,d,t:0})}}
function fxStep(dt){if(state.shots!==NR.shots){if(state.shots>NR.shots)shotFx();NR.shots=state.shots}
 for(let i=NR.tr.length-1;i>=0;i--){const r=NR.tr[i];r.t+=dt;r.m.position.addScaledVector(r.d,95*dt);if(r.t>.32){scene.remove(r.m);NR.tr.splice(i,1)}}
 for(let i=NR.cas.length-1;i>=0;i--){const c=NR.cas[i];c.t+=dt;if(c.b<4){c.v.y-=9.8*dt;c.m.position.addScaledVector(c.v,dt);c.m.rotation.x+=c.s.x*dt;c.m.rotation.z+=c.s.z*dt;
  if(c.m.position.y<.012){c.m.position.y=.012;c.v.y*=-.38;c.v.x*=.55;c.v.z*=.55;c.s.multiplyScalar(.5);c.b++;if(c.b<3)tone(2600+rnd(-300,500),.05,'triangle',.035);if(c.b>=3)c.m.rotation.set(0,rnd(0,6),PI/2)}}
  if(c.t>14){scene.remove(c.m);NR.cas.splice(i,1)}}}
/* Protagonista na chuva diante da mansão (tela de título) */
function titleMan(dt){if(NR.man===null&&P.model){NR.man=false;try{const m=SkeletonUtils.clone(P.model);m.visible=true;m.traverse(o=>{if(o.isMesh)o.frustumCulled=false});OUT.add(m);
  NR.mix=new THREE.AnimationMixer(m);const c=P.anims&&P.anims.idle&&P.anims.idle.a.getClip();if(c)NR.mix.clipAction(c).play();NR.man=m}catch(e){NR.man=false}}
 const m=NR.man;if(!m)return;m.visible=state.mode==='title';if(!m.visible)return;NR.mix.update(dt);
 const f=new V3();camera.getWorldDirection(f);f.y=0;f.normalize();const r=new V3(-f.z,0,f.x),side=camera.aspect>1?2.1:.85;
 m.position.copy(camera.position).addScaledVector(f,6.4).addScaledVector(r,side);m.position.y=0;m.rotation.set(0,Math.atan2(f.x,f.z)+.25,0)}
/* Gradação noir: título P&B com vermelho seletivo; jogo âmbar/frio com contraste; câmera lenta sépia com blur radial */
const NLL=[];for(let i=0;i<(MOBILE?1:3);i++){const l=new THREE.PointLight(0xffb070,0,7.5,1.5);IN.add(l);NLL.push(l)}
function noirLamps(on){const p=P.pos,L=LAMPS.map(([x,z])=>[wx(x),wz(z)]).sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z));
 NLL.forEach((l,i)=>{const q=L[i];l.position.set(q[0],WALL_H-1.08,q[1]);l.intensity=on?(MOBILE?5:6.5)*(Math.random()<.01?.3:1):0})}
function noir(dt){const t=state.mode==='title',bt=BT.on>0&&state.mode==='play';fxStep(dt*(BT.on>0?.35:1));titleMan(dt);mpHud();
 if(grade){const u=grade.uniforms;if(t){u.sat.value=0;u.red.value=1;u.con.value=1.38;u.split.value=0;u.grain.value=.09;u.vig.value=1.6;u.rb.value=0}
  else{u.red.value=bt?.6:0;u.con.value=bt?1.22:1.13;u.split.value=bt?0:.6;u.rb.value=lerp(u.rb.value,bt?1:0,Math.min(1,dt*6));u.ca.value=bt?2.4:1;u.grain.value=.06}}
 else{const c=t?'mpNoir':bt?'mpBT':'';if(c!==NR.cls){NR.cls=c;renderer.domElement.classList.remove('mpNoir','mpBT');if(c)renderer.domElement.classList.add(c)}}
 if(IN.visible&&flash.intensity>0)flash.intensity*=.68;
 if(IN.visible){const on=state.power&&!(BO>0);lampM.pool.opacity=on?.3*(Math.random()<.015?.4:1):0;lampM.bulb.color.setHex(on?0xffe0b0:0x2a2622);noirLamps(on)}}
const _step3=step;step=function(dt){_step3(dt);noir(dt)};

/* ================= Loop ================= */
function step(dt){TT+=dt;if(grade)grade.uniforms.t.value=TT;const w=dt*(BT.on>0?.35:1);ambient(w);updCar(w);
 if(state.mode==='preview'){const a=TT*.45,pd=camera.aspect<1?4.3:3.1;camera.position.set(FX+Math.sin(a)*pd,1.55,FZ+2.6+Math.cos(a)*pd);camera.lookAt(FX,1.05,FZ+2.6);previewLight.position.set(camera.position.x,2.1,camera.position.z);
  if(P.mixer)P.mixer.update(dt);if(P.model){P.model.position.copy(P.pos);P.model.rotation.y=PI+Math.sin(TT*.45)*.35;P.model.updateMatrixWorld(true);groundPlayer(dt);blobShadow.position.set(P.pos.x,.015,P.pos.z);blobShadow.visible=true}}
 if(state.mode==='title'){const a=Math.sin(TT*.045)*.45,d=14+9/Math.max(.45,camera.aspect);camera.position.set(Math.sin(a)*d+1,2.6+Math.sin(TT*.13)*.5,-147+Math.cos(a)*d);camera.lookAt(0,7.2,-166)}
 if(cine.on){cine.t=Math.max(cine.t+dt,(performance.now()-(cine.start||performance.now()))/1000);try{cine.fn(cine.t,dt)}catch(_){stopCine(true)}if(cine.on&&cine.t>=cine.dur)stopCine(false)}
 if(state.mode==='play'&&!state.ui){updatePlayer(dt*(BT.on>0?.85:1));for(const e of enemies)updEnemy(e,w);separate();tension(dt)}
 else if(state.mode==='dying'){P.dead+=dt;animatePlayer(dt,false,false)}
 if(state.mode==='play'||state.mode==='dying'||state.mode==='cutscene')updCamera(dt);else{laser.visible=dot.visible=cone.visible=false;flash.intensity=0}
 updBlood(w);if(OUT.visible){rain.position.set(camera.position.x,0,camera.position.z);if(!MOBILE||Q.fc%2===0){const a=rainPos,rd=MOBILE?dt*2:dt;for(let i=0;i<RN;i++){const j=i*6;let y=a[j+1]-rd*24;if(y<0)y+=24;a[j+1]=y;a[j+4]=y+.6}rainGeo.attributes.position.needsUpdate=true}sky.position.copy(camera.position)}
 listen()}
function render(){if(composer&&Q.tier>0)composer.render();else renderer.render(scene,camera)}
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;step(dt);render();
 Q.acc+=dt;Q.n++;Q.fc++;if((Q.t+=dt)>2){const avg=Q.acc/Q.n;Q.acc=Q.n=Q.t=0;if(Q.manual){}else if(MOBILE){if(avg>.038&&Q.pr>.95){Q.pr=Math.max(.95,Q.pr-.07);applyTier()}else if(avg<.02&&Q.pr<1.4&&++Q.good>2){Q.pr=Math.min(1.4,Q.pr+.08);applyTier();Q.good=0}}else if(avg>.04&&Q.tier>0){Q.tier--;applyTier();Q.good=0}else if(avg<.019&&Q.tier<2&&++Q.good>2){Q.tier++;applyTier();Q.good=0}}
 requestAnimationFrame(frame)}
$('c').addEventListener('webglcontextlost',e=>{e.preventDefault();Q.tier=0;if(MOBILE)Q.pr=Math.max(.95,Q.pr-.15);let m=$('glmsg');if(!m){m=document.createElement('div');m.id='glmsg';m.style.cssText='position:fixed;inset:auto 16px 90px 16px;z-index:40;background:rgba(10,6,6,.92);border:1px solid #c9a86a;color:#f3e5c3;padding:14px;text-align:center;font:700 14px Georgia,serif;border-radius:6px';document.body.appendChild(m)}m.textContent='O gráfico reiniciou no seu aparelho. Aguarde um instante…';m.style.display='block'});
$('c').addEventListener('webglcontextrestored',()=>{const m=$('glmsg');if(m)m.style.display='none';applyTier();render()});
setWorld('out');camera.position.set(1,2.6,-128);camera.lookAt(0,6.4,-166);buildItems([]);
addEventListener('pointerdown',()=>{audio();if(state.mode==='title'&&window.__music&&!window.__introPlaying)window.__music.play(.22)},{once:true});
state.started=performance.now();
window.__loadDbg=()=>({pct:window.__loadPct,ready:!!window.__gameReady,on:!!($('loadScr')&&$('loadScr').classList.contains('on')),tip:($('loadTip')||{}).textContent||''});
if(window.__startQueued){window.__startQueued=false;window.__startGame(window.__pendingSave||null)}
if(!TEST)requestAnimationFrame(frame);
window.__dbg={P,state,get enemies(){return enemies},get items(){return items},wx,wz,camera,scene,READY,READY0,G,
 step:(s,dt=1/30)=>{for(let i=0;i<s/dt;i++)step(dt)},render,tp:(tx,ty,yaw)=>{P.pos.set(wx(tx),0,wz(ty));if(yaw!=null){P.yaw=lookYaw=yaw}},
 cam:m=>{while(camMode!==m)cycleCam()},look:(y,p=0)=>{lookYaw=y;pitch=p},aim:v=>{aimHold=v},fire,interact,setPower,openDoors,escape,arrival,lightning,showGhost,tier:t=>{Q.tier=t;applyTier()},
 play:()=>{resetWorld(null);state.introDone=true;setWorld('in');state.mode='play';document.body.classList.add('play');$('start').classList.add('hidden');objective()},
 win:WIN,winLit,sil,fitFov,applyViewport,get baseFov(){return baseFov},chooseCharacter,setPreview,get charChoice(){return charChoice},code:c=>{code=c;tryCode()},endingId};

Object.assign(window.__dbg,{noir:()=>NR,bt:()=>BT});Object.assign(window.__dbg,{dif:k=>{DIFF=k},DF,sneak:toggleSneak,dog:dogFrom,boss:spawnBoss,crow:()=>crowStrike(nearWindow(30,false)),bossObj:()=>BOSS,ev:()=>EV,musicBox,CROUCH,mini:spawnMini,miniObj:()=>MINI,models:()=>({boss:!!BOSSP,crow:!!CROWP,dog:!!DOGP}),ground:()=>({y:P.model?P.model.position.y:null,gy:P.groundY||0,speed:P.speed,real:P.realSpeed||0}),loco:{collides,moveCircle,depenetrate},weapons:()=>({cur:P.weapon,owned:P.weapons,wammo:P.wammo}),giveWeapon:k=>{P.weapons[k]=true;if(WEAPONS[k].ammo)P.wammo[k]=[WEAPONS[k].mag,60];P.weapon=k;refreshWeapon()},cycleWeapon,tierInfo:()=>({tier:Q.tier,fogIn:FOG_IN.density,fogOut:FOG_OUT.density,flies:Q.tier===0?12:30,osc:SM?SM.osc:null,mists:mists.length,smoke:fireSmoke.filter(x=>x.visible).length})});

/* ================= Resident Evil survival: slots, ervas, máquina de escrever, baú, porta, agarrão ================= */
P.ink=1;P.redHerbs=0;P.mixedHerbs=0;P.medallion=false;P.grab=null;
const RE={slots:8,box:{herbs:0,pills:0,redHerbs:0,mixedHerbs:0,ink:0,ammo:0},doorCd:0,lastTile:'',heart2:0,statueDone:false};
DOCS.ordem={t:'Ordem de serviço — Companhia Vela Negra',b:'ORDEM Nº 13 — CONFIDENCIAL\nAos zeladores da Mansão Vale:\n1. Nunca acender todas as luzes ao mesmo tempo.\n2. Os espécimes dormem no escuro. Não os acorde.\n3. Em caso de fuga, tranque as portas de bronze e de prata e destrua este documento.\n— Direção, Companhia Vela Negra'};
DOCS.placa={t:'Placa da estátua',b:'“Ao patriarca, que trocou a luz da família pela escuridão eterna.\nQuem devolver o medalhão ao meu peito herdará o que guardo.”'};
ITEMS.push(
 {id:'redherb',k:'redherb',tx:14.6,ty:4.5,y:.83,name:'Erva vermelha'},
 {id:'redherb2',k:'redherb',tx:33.4,ty:20.6,name:'Erva vermelha'},
 {id:'ink',k:'ink',tx:10.4,ty:4.5,y:.83,name:'Fita de tinta'},
 {id:'ink2',k:'ink',tx:24.4,ty:13.4,y:.83,name:'Fita de tinta'},
 {id:'ink3',k:'ink',tx:7.8,ty:20.6,y:.95,name:'Fita de tinta'},
 {id:'medallion',k:'medallion',tx:21.5,ty:21.5,name:'Medalhão do Patriarca'},
 {id:'ordem',k:'doc',tx:36.8,ty:12.2,y:.83,name:'Ordem de serviço'});
const _itemMesh=itemMesh;itemMesh=function(d){if(d.k==='redherb'||d.k==='ink'||d.k==='medallion'){
 const g=new THREE.Group(),m=new THREE.Group();
 if(d.k==='redherb'){cy(0,.1,0,.1,.08,.2,std({color:0x6b3b22}),m);for(let i=0;i<7;i++){const l=mesh(new THREE.ConeGeometry(.05,.3,6),std({color:0xa01818,roughness:.9}),(Math.random()-.5)*.12,.3,(Math.random()-.5)*.12,m,false);l.rotation.z=(Math.random()-.5)*.8}}
 else if(d.k==='ink'){bx(0,.04,0,.2,.07,.14,std({color:0x14161c,roughness:.5}),m);cy(-.05,.09,0,.035,.035,.03,MAT.white,m,12);cy(.05,.09,0,.035,.035,.03,MAT.white,m,12)}
 else{const c=mesh(new THREE.CylinderGeometry(.11,.11,.025,24),MAT.brass,0,.05,0,m,false);c.rotation.x=PI/2.4;mesh(new THREE.TorusGeometry(.045,.012,8,18),MAT.brass,0,.16,0,m,false)}
 g.add(m);const s=new THREE.Sprite(glintMat);s.scale.setScalar(.32);s.position.y=.3;g.add(s);g.userData.s=s;
 g.position.set(wx(d.tx),d.y||.01,wz(d.ty));IN.add(g);return g}return _itemMesh(d)};
/* pontos fixos: máquinas de escrever + baús (Biblioteca e Sala de Estar), estátua (Saguão) */
const TW=[new V3(wx(12.2),0,wz(2.2)),new V3(wx(26.2),0,wz(11.2))],BOX=[new V3(wx(14.6),0,wz(2.2)),new V3(wx(28.6),0,wz(11.2))],STATUE=new V3(wx(3),0,wz(1.6));
TW.forEach(p=>{const g=grp(p.x,p.z);bx(0,.45,0,1.1,.08,.6,MAT.dark,g);[[-.5,-.25],[.5,-.25],[-.5,.25],[.5,.25]].forEach(([x,z])=>bx(x,.22,z,.06,.45,.06,MAT.dark,g));
 bx(0,.58,0,.52,.16,.4,std({color:0x1c1e24,metalness:.6,roughness:.4}),g);const pp=plane(.34,.42,std({map:paperTex,roughness:1}),0,.78,-.16,0,g);pp.rotation.x=-.35;
 for(let r=0;r<3;r++)for(let i=0;i<8;i++)cy(-.18+i*.05,.67,-.08+r*.07,.016,.016,.015,MAT.white,g,8);addCol(p.x,p.z,1.15,.65)});
BOX.forEach(p=>{const g=grp(p.x,p.z);bx(0,.32,0,.95,.64,.6,MAT.wood,g);bx(0,.68,0,1,.09,.65,MAT.dark,g);bx(0,.5,.31,.16,.2,.03,MAT.brass,g,false);addCol(p.x,p.z,1,.68)});
{const g=grp(STATUE.x,STATUE.z),stone=std({color:0x4c463e,roughness:.98,envMapIntensity:.15});
 bx(0,.5,0,.8,1,.8,stone,g);bx(0,1.03,0,.9,.07,.9,stone,g);
 const robe=cy(0,1.62,0,.21,.4,1.18,stone,g,14);robe.scale.z=.72;
 const torso=mesh(new THREE.CapsuleGeometry(.24,.42,6,12),stone,0,2.32,0,g);torso.scale.set(1.15,1,.68);
 [-1,1].forEach(sg=>{const arm=cy(sg*.3,1.95,.05,.07,.09,.78,stone,g,10);arm.rotation.z=sg*.22;arm.rotation.x=-.35});
 const head=mesh(new THREE.SphereGeometry(.165,18,14),stone,0,2.86,0,g);head.scale.set(.88,1.12,.95);
 const hole=mesh(new THREE.TorusGeometry(.11,.022,10,26),MAT.brass,0,2.42,.19,g,false);
 const dark=mesh(new THREE.CylinderGeometry(.105,.105,.02,24),std({color:0x0a0a0c,roughness:1}),0,2.42,.185,g,false);dark.rotation.x=PI/2;
 addCol(STATUE.x,STATUE.z,.95,.95)}
function slotsUsed(){let n=Object.keys(P.weapons).filter(k=>P.weapons[k]).length;
 if(P.herbs)n++;if(P.redHerbs)n++;if(P.mixedHerbs)n++;if(P.pills)n++;if(P.ink)n++;if(P.reserve)n++;if(P.fuse)n++;if(P.medallion)n++;
 n+=Object.keys(P.keys).filter(k=>P.keys[k]).length;
 for(const w of['shotgun','winchester','flame'])if(P.wammo[w][1]>0)n++;return n}
const condOf=()=>P.hp>55?['FINE','#37d67a']:P.hp>25?['CAUTION','#f5c542']:['DANGER','#ff3b30'];
/* CSS + overlays RE */
{const css=document.createElement('style');css.textContent=`
#cond{font:700 15px Georgia,serif;letter-spacing:.28em;margin:2px 0}
#cond.danger{animation:condPulse .55s infinite alternate}@keyframes condPulse{from{opacity:1}to{opacity:.35}}
#reVig{position:fixed;inset:0;pointer-events:none;z-index:3;background:radial-gradient(ellipse at center,transparent 52%,rgba(0,0,0,.55) 100%)}
#reGrain{position:fixed;inset:-40px;pointer-events:none;z-index:3;opacity:.05;background-image:repeating-conic-gradient(#fff 0 .0001%,transparent 0 .0002%);animation:grainShift .45s steps(3) infinite}
@keyframes grainShift{0%{transform:translate(0,0)}33%{transform:translate(-14px,9px)}66%{transform:translate(11px,-13px)}100%{transform:translate(0,0)}}
#doorFx{position:fixed;inset:0;z-index:30;background:#000;display:none;align-items:center;justify-content:center;perspective:700px}
#doorFx .door{width:min(46vw,300px);height:min(82vh,560px);background:linear-gradient(90deg,#2a1a10,#4a2e18 45%,#33200f);border:6px solid #17100a;box-shadow:inset 0 0 60px #000,0 0 90px #000;transform-origin:left center;position:relative}
#doorFx .door:before{content:'';position:absolute;inset:8% 12%;border:3px solid rgba(0,0,0,.55);box-shadow:inset 0 0 30px rgba(0,0,0,.8)}
#doorFx .knob{position:absolute;right:9%;top:52%;width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#e8c87a,#8a6a2a)}
#doorFx.open .door{animation:doorOpen 1.45s ease-in forwards}@keyframes doorOpen{0%{transform:rotateY(0)}35%{transform:rotateY(-14deg)}100%{transform:rotateY(-82deg)}}
#grabFx{position:fixed;inset:0;z-index:28;display:none;align-items:flex-end;justify-content:center;padding-bottom:16vh;background:radial-gradient(ellipse at center,transparent 30%,rgba(120,0,0,.5) 100%)}
#grabFx button{font:700 20px Georgia,serif;letter-spacing:.12em;color:#fff;background:rgba(140,10,10,.88);border:2px solid #ffb3ab;border-radius:12px;padding:18px 26px;animation:condPulse .3s infinite alternate}
.slotGrid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}
.slot{border:1px solid #8a744e;background:rgba(20,16,12,.85);border-radius:6px;min-height:44px;display:flex;align-items:center;justify-content:center;font-size:20px}
.slot.empty{opacity:.28}`;document.head.appendChild(css);
 const vig=document.createElement('div');vig.id='reVig';document.body.appendChild(vig);
 const gr=document.createElement('div');gr.id='reGrain';document.body.appendChild(gr);
 const df=document.createElement('div');df.id='doorFx';df.innerHTML='<div class="door"><div class="knob"></div></div><div id="doorTip" style="position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 26px);width:min(88vw,520px);text-align:center;font:italic 14px/1.5 Georgia,serif;color:#f3e9d2;text-shadow:0 2px 10px #000"></div>';document.body.appendChild(df);
 const gf=document.createElement('div');gf.id='grabFx';gf.innerHTML='<button id="grabBtn">⚠ ELE TE AGARROU!<br>TOQUE RÁPIDO PARA ESCAPAR</button>';document.body.appendChild(gf);
 $('grabBtn').addEventListener('pointerdown',e=>{e.preventDefault();grabTap()});
 const hp=$('hpbar');if(hp){hp.style.display='none';const lb=hp.parentNode.querySelector('.small');if(lb)lb.textContent='CONDIÇÃO';const c=document.createElement('div');c.id='cond';c.textContent='FINE';hp.parentNode.insertBefore(c,hp.nextSibling)}
 const tw=document.createElement('div');tw.id='twM';tw.className='modal hidden';
 tw.innerHTML='<div class="card"><h3>MÁQUINA DE ESCREVER</h3><div class="small" id="twInfo"></div><button class="play" id="twSave" style="width:100%">SALVAR (usa 1 fita de tinta)</button><button class="play" data-close style="width:100%">SAIR</button></div>';
 document.body.appendChild(tw);tw.querySelector('[data-close]').addEventListener('click',closeUI);
 $('twSave').addEventListener('click',()=>{if(P.ink<=0){say('Sem fita de tinta. Encontre outra para salvar.');return}
  P.ink--;closeUI();save(null);sfx.pick();[0,180,360,560].forEach(t=>setTimeout(()=>noiseB(.05,.14,2600,'bandpass'),t));
  say('Progresso salvo na máquina de escrever. Fitas restantes: '+P.ink,3600);hud()});
 const bxm=document.createElement('div');bxm.id='boxM';bxm.className='modal hidden';
 bxm.innerHTML='<div class="card"><h3>BAÚ DE ITENS</h3><div class="small">Guarde o que não couber na mochila. O conteúdo é o mesmo em todos os baús.</div><div id="boxList"></div><button class="play" data-close style="width:100%">FECHAR</button></div>';
 document.body.appendChild(bxm);bxm.querySelector('[data-close]').addEventListener('click',closeUI)}
function renderBox(){const rows=[],B=RE.box;
 const row=(k,label,have,stored)=>rows.push(`<div class="item"><span><b>${label}</b><br><small>mochila: ${have} • baú: ${stored}</small></span><span>${have?`<button class="use" data-b="put:${k}">GUARDAR</button>`:''} ${stored?`<button class="use" data-b="get:${k}">PEGAR</button>`:''}</span></div>`);
 row('herbs','🌿 Ervas verdes',P.herbs,B.herbs);row('redHerbs','🌺 Ervas vermelhas',P.redHerbs,B.redHerbs);
 row('mixedHerbs','🌿🌺 Ervas mistas',P.mixedHerbs,B.mixedHerbs);row('pills','💊 Analgésicos',P.pills,B.pills);
 row('ink','🎞️ Fitas de tinta',P.ink,B.ink);row('ammo','🔫 Munição de pistola',P.reserve,B.ammo);
 $('boxList').innerHTML=rows.join('');
 $('boxList').querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const[op,k]=b.dataset.b.split(':');
  if(op==='put'){const n=k==='ammo'?Math.min(6,P.reserve):1;if(k==='ammo'){P.reserve-=n;B.ammo+=n}else{P[k]--;B[k]++}}
  else{if(k==='ammo'){const n=Math.min(6,B.ammo);B.ammo-=n;P.reserve+=n}else{B[k]--;P[k]++}}
  sfx.click();hud();renderBox()})}
function doorTransition(ms=1500){const df=$('doorFx');if(!df||df.style.display==='flex')return;
 df.style.display='flex';df.classList.remove('open');void df.offsetWidth;df.classList.add('open');
 const dt=$('doorTip');if(dt&&window.__loadUI)dt.innerHTML='<b style="color:#ffd98a;font-style:normal;letter-spacing:.12em">DICA</b> · '+window.__loadUI.tip();
 if(AC)creak(P.pos.x,P.pos.z);const prevUi=state.ui;state.ui='__door';
 setTimeout(()=>{df.style.display='none';df.classList.remove('open');if(state.ui==='__door')state.ui=prevUi},ms)}
const _openDoors=openDoors;openDoors=function(c){_openDoors(c);doorTransition(1550)};
function grabTap(){if(!P.grab)return;P.grab.taps++;shake=Math.max(shake,.12);if(navigator.vibrate)navigator.vibrate(25);
 if(P.grab.taps>=P.grab.need){const e=P.grab.e;P.grab=null;$('grabFx').style.display='none';
  e.stag=1.6;e.cool=2.2;const dx=e.obj.position.x-P.pos.x,dz=e.obj.position.z-P.pos.z,d=Math.hypot(dx,dz)||1;
  moveCircle(e.obj.position,dx/d*.9,dz/d*.9,e.rad||.34);say('Você se soltou! CORRA!',1800);sfx.hit(e.obj.position.x,e.obj.position.z)}}
addEventListener('keydown',e=>{if(P.grab&&['e',' ','a','d','arrowleft','arrowright'].includes(e.key.toLowerCase())){e.preventDefault();grabTap()}});
const _updEnemyRE=updEnemy;updEnemy=function(e,dt){_updEnemyRE(e,dt);
 if(state.mode==='play'&&!P.dead&&!P.grab&&e.t==='z'&&!e.boss&&!e.mini&&!e.dead&&!e.sleep&&e.cool<=0){
  const d=e.obj.position.distanceTo(P.pos);
  if(d<1.12&&Math.random()<dt*.85){P.grab={e,t:2.3,need:6,taps:0};e.cool=3;e.atk=0;
   $('grabFx').style.display='flex';groan(e.obj.position.x,e.obj.position.z);shake=.4;
   if(navigator.vibrate)navigator.vibrate([70,40,70])}}};
const _hud=hud;hud=function(){_hud();const c=$('cond');if(c){const[t,col]=condOf();c.textContent=t;c.style.color=col;c.classList.toggle('danger',t==='DANGER')}
 const a=$('ammo');if(a)a.textContent+=`   🎞️ ${P.ink}   🎒 ${slotsUsed()}/${RE.slots}`};
const _renderInv=renderInv;renderInv=function(){_renderInv();
 const[t,col]=condOf();let head=`<div class="item"><span><b style="color:${col};letter-spacing:.25em">${t}</b><br><small>Estado de saúde • mochila ${slotsUsed()}/${RE.slots} espaços</small></span></div><div class="slotGrid">`;
 const icons=[];Object.keys(P.weapons).filter(k=>P.weapons[k]).forEach(k=>icons.push(WEAPONS[k].icon));
 if(P.herbs)icons.push('🌿');if(P.redHerbs)icons.push('🌺');if(P.mixedHerbs)icons.push('💚');if(P.pills)icons.push('💊');
 if(P.ink)icons.push('🎞️');if(P.reserve)icons.push('🔫');if(P.fuse)icons.push('🔌');if(P.medallion)icons.push('🏅');
 Object.keys(P.keys).filter(k=>P.keys[k]).forEach(()=>icons.push('🗝️'));
 for(let i=0;i<RE.slots;i++)head+=`<div class="slot${icons[i]?'':' empty'}">${icons[i]||'·'}</div>`;
 head+='</div>';const extra=[];
 if(P.redHerbs)extra.push(`<div class="item"><span><b>🌺 Ervas vermelhas</b><br><small>${P.redHerbs} — combine com uma verde para curar tudo</small></span>${P.herbs?'<button class="use" data-re="mix">COMBINAR</button>':''}</div>`);
 if(P.mixedHerbs)extra.push(`<div class="item"><span><b>💚 Ervas mistas</b><br><small>${P.mixedHerbs} — restaura toda a vida</small></span><button class="use" data-re="mixed">USAR</button></div>`);
 extra.push(`<div class="item"><span><b>🎞️ Fitas de tinta</b><br><small>${P.ink} — salve nas máquinas de escrever</small></span></div>`);
 if(P.medallion)extra.push('<div class="item"><span><b>🏅 Medalhão do Patriarca</b><br><small>Encaixa em algum lugar do Saguão...</small></span></div>');
 $('invList').innerHTML=head+$('invList').innerHTML+extra.join('');
 $('invList').querySelectorAll('[data-re]').forEach(b=>b.onclick=()=>{const u=b.dataset.re;
  if(u==='mix'){if(P.herbs&&P.redHerbs){P.herbs--;P.redHerbs--;P.mixedHerbs++;say('Erva verde + vermelha = erva mista. Cura total.')}} 
  else{if(P.hp>=100){say('Vida cheia.');return}P.mixedHerbs--;P.hp=100;sfx.heal()}
  hud();renderInv()})};
const _hint=hintText;hintText=function(){if(TW.some(p=>near(p,1.65)))return'Máquina de escrever (salvar)';
 if(BOX.some(p=>near(p,1.65)))return'Baú de itens';if(near(STATUE,1.9))return P.medallion?'Encaixar o medalhão':'Estátua do patriarca';
 return _hint()};
const _interact=interact;interact=function(){if(state.mode!=='play'||state.ui||P.dead||P.grab)return;
 if(TW.some(p=>near(p,1.65))){$('twInfo').textContent='Fitas de tinta: '+P.ink+' • Salvar consome 1 fita. Sem fita, sem save manual.';
  openUI('twM');return}
 if(BOX.some(p=>near(p,1.65))){renderBox();openUI('boxM');return}
 if(near(STATUE,1.9)){if(RE.statueDone){say('A estátua guarda silêncio.');return}
  if(!P.medallion){readDoc('placa');return}
  P.medallion=false;RE.statueDone=true;P.ink+=2;P.mixedHerbs++;sfx.unlock();shake=.25;
  say('O medalhão encaixa. Um compartimento se abre: 2 fitas de tinta e uma erva mista!',4600);hud();return}
 const it=nearItem();
 if(it&&(it.d.k==='redherb'||it.d.k==='ink'||it.d.k==='medallion')){
  const stack=(it.d.k==='redherb'&&P.redHerbs)||(it.d.k==='ink'&&P.ink);
  if(!stack&&slotsUsed()>=RE.slots){say('Mochila cheia ('+RE.slots+' espaços). Guarde algo no baú.');sfx.locked();return}
  it.taken=true;it.g.visible=false;sfx.pick();
  if(it.d.k==='redherb'){P.redHerbs++;say('Erva vermelha guardada. Combine com uma verde na mochila.')}
  else if(it.d.k==='ink'){P.ink++;say('Fita de tinta guardada. Salve nas máquinas de escrever.')}
  else{P.medallion=true;say('Você pegou: Medalhão do Patriarca. A placa da estátua no Saguão falava dele...',4200)}
  hud();return}
 if(it&&['herb','pills','ammo','weapon','wammo'].includes(it.d.k)){
  const stack=(it.d.k==='herb'&&P.herbs)||(it.d.k==='pills'&&P.pills)||(it.d.k==='ammo'&&P.reserve)||
   (it.d.k==='wammo'&&P.wammo[it.d.w][1]>0)||(it.d.k==='weapon'&&P.weapons[it.d.w]);
  if(!stack&&slotsUsed()>=RE.slots){say('Mochila cheia ('+RE.slots+' espaços). Guarde algo no baú ou use um item.');sfx.locked();return}}
 _interact()};
const _resetRE=resetWorld;resetWorld=function(sv){_resetRE(sv);
 P.ink=sv&&sv.ink!=null?sv.ink:1;P.redHerbs=sv?sv.redHerbs||0:0;P.mixedHerbs=sv?sv.mixedHerbs||0:0;
 P.medallion=!!(sv&&sv.medallion);RE.statueDone=!!(sv&&sv.statueDone);
 RE.box=Object.assign({herbs:0,pills:0,redHerbs:0,mixedHerbs:0,ink:0,ammo:0},sv&&sv.box||{});
 P.grab=null;$('grabFx').style.display='none';hud()};
const _saveRE=save;save=function(cp){_saveRE(cp);try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');
 if(s){Object.assign(s,{ink:P.ink,redHerbs:P.redHerbs,mixedHerbs:P.mixedHerbs,medallion:P.medallion,statueDone:RE.statueDone,box:RE.box});
  localStorage.setItem(SAVE,JSON.stringify(s));if(cp)localStorage.setItem('ms-cap-'+cp,JSON.stringify(s))}}catch(e){}};
let _lastHp=-1;const _stepRE=step;step=function(dt){if(P.hp!==_lastHp){_lastHp=P.hp;hud()}
 if(P.grab&&state.mode==='play'){input.x=input.y=0;keys.w=keys.a=keys.s=keys.d=false;
  P.grab.t-=dt;const e=P.grab.e,dx=P.pos.x-e.obj.position.x,dz=P.pos.z-e.obj.position.z,d=Math.hypot(dx,dz)||1;
  P.yaw=lookYaw=Math.atan2(-dx,-dz);e.yaw=Math.atan2(dx,dz);
  if(P.grab.t<=0){P.grab=null;$('grabFx').style.display='none';e.cool=2;hurt(e.dmg+6,e.obj.position);
   say('A mordida pegou! Use uma erva.',2600)}}
 _stepRE(dt);
 if(state.mode==='play'&&!state.ui){RE.doorCd=Math.max(0,RE.doorCd-dt);
  const tx=tileX(P.pos.x),ty=tileY(P.pos.z),key=tx+','+ty;
  if(key!==RE.lastTile){const c=MAP[ty]&&MAP[ty][tx];RE.lastTile=key;
   if(c&&'DSE'.includes(c)&&state.doors[c]&&RE.doorCd<=0){RE.doorCd=5;doorTransition(1050)}}
  if(P.hp<55&&P.hp>0&&AC){RE.heart2-=dt;if(RE.heart2<=0){tone(56,.13,'sine',P.hp<25?.26:.15);
   setTimeout(()=>tone(50,.11,'sine',.12),165);RE.heart2=P.hp<25?.62:1.05}}}};
Object.assign(window.__dbg,{re:{slotsUsed,condOf,doorTransition,grabTap,renderBox,box:()=>RE.box,
 typewriter:()=>{openUI('twM')},statue:()=>RE.statueDone}});

/* ================= Locomoção/poses/clipping: corpos no chão, virar sem skating, arma sem clipar ================= */
function groundBody(obj,pad=.015){obj.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(obj);
 if(!isFinite(bb.min.y))return;obj.position.y+=(pad-bb.min.y);obj.updateMatrixWorld(true)}
const _spawnLoco=spawnAll;spawnAll=function(dead){_spawnLoco(dead);
 for(const e of enemies){
  if(e.sleep||e.dead){ /* deitado: pose idle congelada, corpo assentado no chão pela bbox real */
   if(e.idleAct){e.idleAct.setEffectiveWeight(1);if(e.act)e.act.setEffectiveWeight(0)}
   else if(e.act){e.act.time=0;e.act.timeScale=0}
   e.mixer.update(0);e.obj.rotation.order='YXZ';e.obj.rotation.x=-PI/2;e.obj.rotation.z=0;
   groundBody(e.obj);e.grounded=true}
  else{e.obj.position.y=0;e.grounded=false}}};
const _updLoco=updEnemy;updEnemy=function(e,dt){
 if(state.mode==='play'&&!P.dead&&!P.grab&&e.t==='z'&&!e.boss&&!e.mini&&!e.dead&&!e.sleep&&e.cool<=0&&e.obj.position.distanceTo(P.pos)<1.12){
  P.grab={e,t:2.3,need:6,taps:0};e.cool=3;e.atk=0;$('grabFx').style.display='flex';
  groan(e.obj.position.x,e.obj.position.z);shake=.4;if(navigator.vibrate)navigator.vibrate([70,40,70]);return}
 _updLoco(e,dt);
 if(e.dead&&e.fall>=1&&!e.grounded){groundBody(e.obj);e.grounded=true}
 if(e.sleep&&!e.dead&&!e.grounded){groundBody(e.obj);e.grounded=true}
 if(!e.dead&&!e.sleep&&e.wk<=0&&e.obj.position.y!==0)e.obj.position.y=0};
const _wakeLoco=wake;wake=function(e){_wakeLoco(e);e.grounded=false;
 if(e.act)e.act.timeScale=1;if(e.idleAct)e.idleAct.setEffectiveWeight(0)};
/* cadeiras com colisão (ninguém atravessa cadeira/sofá/mesa de jantar) */
[[1.3,4.6],[2.7,4.6],[21,2.1],[14.7,11.2],[16,11.2],[17.3,11.2],[14.7,12.8],[16,12.8],[17.3,12.8]]
 .forEach(([tx,ty])=>addCol(wx(tx),wz(ty),.62,.62));
camera.near=.05;camera.updateProjectionMatrix();
const _stepLoco=step;step=function(dt){
 /* virar sem skating: se o destino está atrás, reduz o passo enquanto gira (tank turn suave) */
 if(state.mode==='play'&&!state.ui&&camMode!==1&&!P.dead){
  const mx=input.x+(keys.d?1:0)-(keys.a?1:0),my=input.y+(keys.s?1:0)-(keys.w?1:0);
  if(Math.hypot(mx,my)>.12){const ry=camMode===2?cls.ref:lookYaw;
   const want=Math.atan2(Math.sin(ry)*-my-Math.cos(ry)*mx,Math.cos(ry)*-my+Math.sin(ry)*mx);
   let diff=Math.abs(((want-P.yaw+PI)%(2*PI)+2*PI)%(2*PI)-PI);
   if(diff>1.9){input.x*=.25;input.y*=.25}}}
 _stepLoco(dt);
 /* arma em 1ª pessoa recua/esconde perto de parede (sem clipar porta/parede no ADS) */
 if(camMode===1&&vgun&&state.mode==='play'){
  const fx=Math.sin(lookYaw),fz=Math.cos(lookYaw);
  const d=rayWall(camera.position.x,camera.position.z,fx,fz,1.2);
  vgun.visible=d>.22;if(vgun.visible)vgun.position.z=-.45+clamp(.62-d,0,.3)}};
Object.assign(window.__dbg,{interact,fire,hud,renderInv,loco2:{groundBody,
 bodyBox:e=>{const bb=new THREE.Box3().setFromObject(e.obj);return{minY:bb.min.y,maxY:bb.max.y}},
 sleepers:()=>enemies.filter(e=>e.sleep).map(e=>({idx:e.idx,y:e.obj.position.y,grounded:!!e.grounded}))}});

/* ================= Pacote 26/12 (mp2): pausa, configurações, qualidade, feedback, bússola, tutorial ================= */
const SET={quality:'auto',sens:1,vol:.9,vib:true,fps:false};
try{Object.assign(SET,JSON.parse(localStorage.getItem('ms-settings')||'{}'))}catch(e){}
const saveSet=()=>{try{localStorage.setItem('ms-settings',JSON.stringify(SET))}catch(e){}};
function applyQuality(){
 Q.manual=SET.quality!=='auto';
 if(SET.quality==='baixa'){Q.tier=0;Q.pr=.9}
 else if(SET.quality==='media'){Q.tier=MOBILE?0:1;Q.pr=1.25}
 else if(SET.quality==='alta'){Q.tier=MOBILE?1:2;Q.pr=1.6}
 applyTier();if(MOBILE)renderer.setPixelRatio(Math.min(devicePixelRatio||1,Q.pr));
 window.__msSens=SET.sens;
 if(MASTER)MASTER.gain.value=SET.vol;
 const f=$('fpsBox');if(f)f.style.display=SET.fps?'block':'none';
}
{const css=document.createElement('style');css.textContent=`
#btnPause{position:fixed;top:calc(env(safe-area-inset-top) + 118px);right:calc(env(safe-area-inset-right) + 10px);z-index:7;width:44px;height:44px;border-radius:50%;display:none;align-items:center;justify-content:center;font-size:17px;color:#f3e5c3;cursor:pointer}
body.play #btnPause{display:flex}
#fpsBox{position:fixed;left:calc(env(safe-area-inset-left) + 10px);bottom:calc(env(safe-area-inset-bottom) + 118px);z-index:7;display:none;background:rgba(8,6,8,.72);border:1px solid rgba(201,168,106,.5);color:#b7f0c2;border-radius:6px;padding:3px 8px;font:700 12px 'Courier New',monospace;pointer-events:none}
#hitMark{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) rotate(45deg);z-index:6;width:20px;height:20px;opacity:0;pointer-events:none}
#hitMark:before,#hitMark:after{content:'';position:absolute;background:#ffd27a;box-shadow:0 0 6px #000}
#hitMark:before{left:9px;top:0;width:2px;height:20px}#hitMark:after{top:9px;left:0;height:2px;width:20px}
#hitMark.kill:before,#hitMark.kill:after{background:#ff3b30}
#dmgDir{position:fixed;left:50%;top:50%;width:170px;height:170px;margin:-85px;z-index:6;opacity:0;pointer-events:none;transition:opacity .5s}
#dmgDir i{position:absolute;left:50%;top:-6px;transform:translateX(-50%);border:13px solid transparent;border-bottom:26px solid rgba(255,40,30,.9);filter:drop-shadow(0 0 8px rgba(255,0,0,.8))}
#compass{position:fixed;bottom:calc(env(safe-area-inset-bottom) + 196px);left:50%;transform:translateX(-50%);z-index:6;display:none;align-items:center;gap:6px;background:rgba(8,6,8,.62);border:1px solid rgba(201,168,106,.45);color:#f3e5c3;border-radius:999px;padding:4px 12px;font:700 12px Georgia,serif;pointer-events:none}
#compass b{display:inline-block;color:#ffd27a;font-size:15px}
#pauseM .row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0;font:600 14px Georgia,serif;color:#e6d7b8;text-align:left}
#pauseM .seg{display:flex;gap:4px}#pauseM .seg button{background:rgba(30,24,18,.9);color:#cfc4a8;border:1px solid #8a744e;border-radius:6px;padding:7px 9px;font:700 12px Georgia,serif;cursor:pointer}
#pauseM .seg button.on{background:#7a1010;color:#fff;border-color:#ffb3ab}
#pauseM input[type=range]{width:130px;accent-color:#c4161c}
#pauseM .tog{background:rgba(30,24,18,.9);color:#cfc4a8;border:1px solid #8a744e;border-radius:999px;padding:6px 14px;font:700 12px Georgia,serif;cursor:pointer}
#pauseM .tog.on{background:#1d4d2e;color:#d8ffe2}`;
document.head.appendChild(css);
 const bp=document.createElement('button');bp.id='btnPause';bp.className='sb';bp.textContent='⏸';bp.setAttribute('aria-label','Pausar');
 bp.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();openPause()});document.body.appendChild(bp);
 const fb=document.createElement('div');fb.id='fpsBox';fb.textContent='-- FPS';document.body.appendChild(fb);
 const hm=document.createElement('div');hm.id='hitMark';document.body.appendChild(hm);
 const dd=document.createElement('div');dd.id='dmgDir';dd.innerHTML='<i></i>';document.body.appendChild(dd);
 const cp=document.createElement('div');cp.id='compass';cp.innerHTML='<b id="compArrow">➤</b><span id="compTxt"></span>';document.body.appendChild(cp);
 const pm=document.createElement('div');pm.id='pauseM';pm.className='modal hidden';
 pm.innerHTML=`<div class="card" style="width:min(94vw,430px)"><h3>⏸ PAUSA</h3>
 <div class="small" id="pauseInfo"></div>
 <div class="row"><span>Qualidade gráfica</span><span class="seg" id="qSeg">
  <button data-q="auto">AUTO</button><button data-q="baixa">BAIXA</button><button data-q="media">MÉDIA</button><button data-q="alta">ALTA</button></span></div>
 <div class="row"><span>Sensibilidade da mira</span><input type="range" id="sensR" min="0.5" max="2" step="0.1"></div>
 <div class="row"><span>Volume</span><input type="range" id="volR" min="0" max="1" step="0.05"></div>
 <div class="row"><span>Vibração</span><button class="tog" id="vibT">LIGADA</button></div>
 <div class="row"><span>Mostrar FPS</span><button class="tog" id="fpsT">DESLIGADO</button></div>
 <button class="play" id="pauseResume" style="width:100%">▶ CONTINUAR</button>
 <button class="play" id="pauseRestart" style="width:100%">↺ VOLTAR AO CHECKPOINT</button>
 <button class="play" id="pauseTitle" style="width:100%">🏠 MENU PRINCIPAL</button></div>`;
 document.body.appendChild(pm);
 const markQ=()=>pm.querySelectorAll('#qSeg button').forEach(b=>b.classList.toggle('on',b.dataset.q===SET.quality));
 pm.querySelectorAll('#qSeg button').forEach(b=>b.onclick=()=>{SET.quality=b.dataset.q;saveSet();applyQuality();markQ();
  say('Qualidade: '+b.textContent+(SET.quality==='baixa'?' — modo leve, ideal pro Galaxy A15':''),1800)});
 const sr=$('sensR'),vr=$('volR');sr.value=SET.sens;vr.value=SET.vol;
 sr.oninput=()=>{SET.sens=+sr.value;saveSet();applyQuality()};
 vr.oninput=()=>{SET.vol=+vr.value;saveSet();applyQuality();if(window.__music)window.__music.set(SET.vol*.25)};
 const vt=$('vibT'),ft=$('fpsT');
 const markT=()=>{vt.textContent=SET.vib?'LIGADA':'DESLIGADA';vt.classList.toggle('on',SET.vib);
  ft.textContent=SET.fps?'LIGADO':'DESLIGADO';ft.classList.toggle('on',SET.fps)};
 vt.onclick=()=>{SET.vib=!SET.vib;saveSet();markT();if(SET.vib&&navigator.vibrate)navigator.vibrate(40)};
 ft.onclick=()=>{SET.fps=!SET.fps;saveSet();markT();applyQuality()};
 markQ();markT();
 $('pauseResume').onclick=()=>closeUI();
 $('pauseRestart').onclick=()=>{closeUI();let sv=null;try{sv=JSON.parse(localStorage.getItem(SAVE)||'null')}catch(e){}
  if(sv)window.__startGame&&window.__startGame(sv);else say('Nenhum checkpoint salvo ainda.',2200)};
 $('pauseTitle').onclick=()=>{closeUI();toTitle()};}
function openPause(){if(state.mode!=='play'||P.dead)return;
 const info=$('pauseInfo');if(info)info.textContent='Dificuldade: '+DF().n+' • Condição: '+condOf()[0]+' • Mochila '+slotsUsed()+'/'+RE.slots;
 openUI('pauseM')}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();
 if((k==='p'||k==='escape')&&state.mode==='play'){if(state.ui==='pauseM')closeUI();else if(!state.ui)openPause()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.mode==='play'&&!state.ui&&!P.dead)openPause()});
/* hitmarker + indicador de direção do dano + vibração configurável */
let _hmT=0;
function hitMark(kill){const h=$('hitMark');if(!h)return;h.classList.toggle('kill',!!kill);
 h.style.opacity=1;clearTimeout(_hmT);_hmT=setTimeout(()=>h.style.opacity=0,kill?420:160)}
const _dmgEnemy=damageEnemy;damageEnemy=function(e,dmg,dir,part){const was=e.hp;_dmgEnemy(e,dmg,dir,part);
 if(was>0)hitMark(e.hp<=0||e.dead)};
const _hurt=hurt;hurt=function(dmg,from){const hp0=P.hp;_hurt(dmg,from);
 if(P.hp<hp0&&from){const dx=from.x-P.pos.x,dz=from.z-P.pos.z;
  const rel=Math.atan2(dx,dz)-(camMode===2?P.yaw:lookYaw);
  const dd=$('dmgDir');if(dd){dd.style.transform=`rotate(${-rel}rad)`;dd.style.opacity=1;
   setTimeout(()=>dd.style.opacity=0,650)}}
 if(!SET.vib&&navigator.vibrate)navigator.vibrate(0)};
/* bússola do objetivo: seta + distância até o próximo passo da história */
function objTarget(){const k=P.keys;
 if(!k.bronze&&!state.doors.D)return[1.4,10.9,'Chave de Bronze'];
 if(!state.doors.D)return[8,11,'Porta de bronze'];
 if(!P.fuse&&!state.power)return[11.9,3.5,'Fusível'];
 if(!state.power)return[35,12,'Gerador'];
 if(!k.silver&&!state.doors.S)return[37.3,13.4,'Chave de Prata'];
 if(!state.doors.S)return[20,6,'Porta de prata'];
 if(!k.exitkey)return[24.5,1.5,'Cofre do Escritório'];
 if(!state.doors.E)return[36.6,12,'Porta principal'];
 return[38.5,12,'FUJA!']}
let _fpsAcc=0,_fpsN=0,_fpsT=0,_tutStep=-1,_tutT=0;
const TUT=['🕹️ Joystick anda — empurre até a borda para correr. Arraste a tela para olhar.',
 '🎯 Segure MIRAR para travar no inimigo e toque ATIRAR. Recarregue com calma.',
 '✋ Perto de um item ou porta, toque em USAR. O rádio chia quando algo se aproxima…',
 '🎒 Mochila: 8 espaços. Ervas curam, fitas salvam nas máquinas de escrever.',
 '⏸️ Pause quando quiser: qualidade gráfica, sensibilidade e volume ficam no menu.'];
const _stepMp2=step;step=function(dt){_stepMp2(dt);
 if(SET.fps){_fpsAcc+=dt;_fpsN++;_fpsT+=dt;
  if(_fpsT>=.5){const f=$('fpsBox');if(f)f.textContent=Math.round(_fpsN/Math.max(_fpsAcc,.001))+' FPS • '+renderer.getPixelRatio().toFixed(2)+'x';
   _fpsAcc=_fpsN=_fpsT=0}}
 const cp=$('compass');
 if(cp){const on=state.mode==='play'&&!state.ui&&IN.visible;cp.style.display=on?'flex':'none';
  if(on){const[tx,ty,label]=objTarget(),gx=wx(tx),gz=wz(ty);
   const dx=gx-P.pos.x,dz=gz-P.pos.z,dist=Math.hypot(dx,dz);
   const rel=Math.atan2(dx,dz)-(camMode===2?P.yaw:lookYaw);
   $('compArrow').style.transform=`rotate(${-rel+PI/2}rad)`;
   $('compTxt').textContent=label+' • '+Math.max(1,Math.round(dist))+'m'}}
 if(state.mode==='play'&&!state.ui&&_tutStep<TUT.length){
  let seen=false;try{seen=!!localStorage.getItem('ms-tut')}catch(e){}
  if(seen)_tutStep=TUT.length;
  else{_tutT+=dt;if(_tutT>7){_tutT=0;_tutStep++;
   if(_tutStep<TUT.length)say(TUT[_tutStep],5200);
   else try{localStorage.setItem('ms-tut','1')}catch(e){}}}}};
applyQuality();
Object.assign(window.__dbg,{mp2:{settings:()=>SET,applyQuality,openPause,objTarget,hitMark,
 quality:q=>{SET.quality=q;saveSet();applyQuality();return{tier:Q.tier,pr:renderer.getPixelRatio(),manual:Q.manual}}}});
