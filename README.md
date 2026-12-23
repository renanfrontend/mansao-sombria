# Mansão Sombria — Survival Horror 3D

Survival horror jogável no **celular e no PC**, direto no navegador: **https://mansao-sombria.vercel.app**
Você chega de carro na chuva procurando seu irmão Rafael, entra na mansão e precisa sair viva(o) — e entender o que a casa esconde.

Referências de design (só o espírito, nenhum asset/marca): **Silent Hill** (névoa, rádio estático, vulto), **Resident Evil** (itens, portas, cofre, mapa, saves), **Max Payne** (noir, narração, câmera lenta) e **Alone in the Dark** (mansão, ocultismo, câmera fixa).

## Destaques
- **Personagens GLB reais e animados**: protagonista (Soldier) com blend Idle/Walk/Run, mira/recuo/dor/morte procedurais (IK de braço); zumbi realista (Sketchfab) com perseguição, ataque e queda; **manequins** que só andam quando você não está olhando.
- **Cenário real**: 13 cômodos (saguão, biblioteca, escritório, garagem, cozinha, porão, quartos…), pisos e paredes PBR (madeira, mármore, tijolo), móveis GLB (Khronos/Sketchfab) com colisão, portas animadas, janelas com chuva e luar, lareira, lustres, velas, poeira, feixe volumétrico da lanterna.
- **Carros**: Ferrari do protagonista na chegada e na fuga (faróis, reflexos, rodas girando) e carro destruído na garagem com farol morrendo.
- **Abertura**: logo RA Labs → abertura narrada (mesmas imagens) → **cinemática 3D em tempo real**: chegada de carro na chuva, a mansão real ao fundo, caminhada até a porta e transição direta para o gameplay. O menu inicial também mostra a mansão ao vivo.
- **Imersão**: áudio posicional (HRTF), passos por superfície, rangidos, sussurros, **rádio estático** que chia perto de inimigos, trilha dinâmica por tensão com *ducking* sob a narração, uma única voz por vez.
- **Gameplay**: laser + auto-mira, recarga animada, dano localizado (cabeça/tronco/pernas), IA com patrulha → ouvir tiro/corrida → flanquear (pathfinding em grade), cofre com combinação, 6 documentos, mapa, câmera lenta, **3 finais**.
- **Câmeras** (V): 3ª pessoa (ombro) → 1ª pessoa → clássica fixa por cômodo.
- **Performance**: qualidade adaptativa por FPS (pixel ratio, bloom, sombras, feixe), meshopt + WebP ≤1024, paredes/livros instanciados, ~15 MB de assets.

## Sobrevivência (v3)
- **Dificuldade**: Fácil, Normal, Difícil e Pesadelo (dano, vida e velocidade dos inimigos, munição, auto-mira e frequência de sustos).
- **Capítulos**: cada checkpoint desbloqueia um capítulo no menu (Chegada, Chave de Bronze, Casa Acorda, Ala de Prata, Cofre, Patriarca).
- **Furtividade**: 🤫 / C anda agachado e em silêncio; zumbis adormecidos no chão só acordam com barulho (corrida, tiro) ou se você passar perto andando normal.
- **Cães zumbis** que pulam pela janela, quebrando o vidro, no corredor norte (após ligar a energia) e no sul (após a chave de prata).
- **Chefe final — O Patriarca**: bloqueia a garagem, investe contra você e fica atordoado ao bater na parede (dano dobrado); fase 2 abaixo de 50%.
- **Sangue ao atirar**: spray na direção do tiro, névoa, respingos na parede e rastro de gotas dos feridos.
- **Sustos aleatórios**: corvos que batem e racham as janelas, blecaute, porta batendo, passos no andar de cima, telefone tocando, caixinha de música, vulto.
- **Mini-chefe — O Açougueiro**: ao pegar o Diário de Rafael (2) na Sala de Jantar, ele entra com cutelo e avental sujo (24 HP × multiplicador de dificuldade, barra de vida própria). Ataque de agarrão telegrafado pelo raspar do cutelo: se agarrar, puxa você e crava o cutelo; se você desviar, ele fica atordoado (dano dobrado, como tiro na cabeça). Ao cair, larga munição (+12) e uma erva medicinal.
- **Performance tier 0 (Galaxy A15)**: névoa/fumaça de lareira/poeira/névoa de sangue/nuvens reduzidas, moscas da cozinha 30→12 (update a cada 3 frames) e trilha com 2 osciladores em vez de 6 (sem LFO/tremolo), drone ambiente 3→2.
- **Modelos novos (fallback automático)**: `boss.glb` Troll Cannibal (Patriarca; clip único de 81s fatiado no motor em idle/walk/run/attack/hit/death), `dog-zombie.glb` (cães, clip run/attack; ressalva de procedência 3Drt no CREDITS.md, fallback Fox CC0) e `crow.glb` (corvo animado, clip TakeOff), otimizados meshopt/WebP ≤1024 via pipeline `binarios/`. Kalaban foi descartado (só Walking) — o Açougueiro usa clone do zumbi + avental/cutelo. Clips Mixamo sneak/crouch/getting-up são usados se existirem. Se um GLB faltar, o jogo usa o visual anterior sem quebrar. Ao trocar um GLB, suba o `?v=` do `load()` em `js/game.js` para furar o cache imutável de `/assets/`.
- **Trilha de suspense em camadas** (pad dissonante, cordas em tremolo na perseguição, tambores do chefe, reverb), lanterna mais clara e cozinha detalhada (pia, panelas, facas, carcaça, moscas).

## Visual noir (inspiração Max Payne)
- Menu estilo graphic novel: título vermelho condensado, itens só em texto, item principal maior e linha de descrição embaixo.
- Tela de título em preto e branco com vermelho seletivo (o carro e o sangue ficam vermelhos) e o protagonista parado na chuva.
- Abertura em quadrinhos: imagens P&B com retícula e legendas em caixa de papel.
- Interior: papel de parede damasco marrom/dourado, lambri com chair rail, teto de madeira com vigas, luminárias cônicas penduradas que acendem com a energia, aparadores com vasos e quadros, cabideiro com jaqueta de couro e guarda-roupa de veneziana.
- HUD: silhueta do corpo que enche de vermelho com o dano + ampulheta da câmera lenta; botões redondos metálicos e ícone de pistola.
- Tiro: cápsulas ejetadas que quicam no chão e traçantes; na câmera lenta a imagem fica sépia com blur radial.
- Celular: sem pós-processamento, o P&B do título e o sépia da câmera lenta usam filtro CSS.

## Controles
- **Celular**: joystick (empurre até a borda para correr), arraste para olhar, PEGAR/USAR, ATIRAR (segure para mirar), LANTERNA, MOCHILA + atalhos ⏱ câmera lenta, ↺ 180°, ⟳ recarregar, 🗺 mapa, 🎥 câmera.
- **PC**: WASD + Shift, arrastar o mouse, clique/Espaço atira, botão direito mira, E usar, R recarregar, F lanterna, V câmera, M mapa, I mochila, Q 180°, B câmera lenta.

## Estrutura
- `index.html` — HUD, menus, abertura narrada e cutscenes (uma voz, ducking).
- `js/game.js` — motor (Three.js r160): render/pós, planta, props, exterior, personagens, IA, áudio, câmeras, cinemáticas. `?test` para automação (`window.__dbg`).
- `assets/models` (GLB meshopt), `assets/tex` (WebP), `assets/audio`, `assets/intro`.
- `unity/MansaoSombria` — versão Unity/C# sincronizada (mesma planta, IA, puzzles e GLB via glTFast). Veja o README de lá.
- `2d.html` — versão leve 2D.

## Rodar local
`python3 -m http.server 8000` e abra `http://localhost:8000`.

Créditos e licenças em [CREDITS.md](CREDITS.md). Código sob licença MIT.
