# Mansão Sombria — projeto Unity (espelho do build web)

O build jogável e publicado é o web (Three.js) em https://mansao-sombria.vercel.app.
Este projeto Unity/C# espelha as mecânicas para o Renan compilar no PC dele
(Unity 2022.3 LTS). O C# foi checado contra a API oficial, mas **ainda não foi
aberto no Unity**; estado e próximos passos em `MansaoSombria/README.md`.

## Mecânicas Resident Evil survival (2026-12-21, game.js?v=re2)

- `Inventory.cs` — mochila com 8 espaços (grupos empilham em 1), erva
  verde+vermelha = mista (cura total), estado FINE/CAUTION/DANGER.
- (fora da cena por enquanto) `SaveTypewriter.cs` — salvar na máquina de escrever consome 1 fita de tinta.
- (fora da cena por enquanto) `ItemBox.cs` — baú com conteúdo compartilhado entre todos os baús.
- (fora da cena por enquanto) `DoorTransition.cs` — transição de porta clássica (tela preta, porta abrindo).
- `ZombieGrab.cs` — agarrão de zumbi com quick-time (6 toques em 2,3 s).

## Locomoção, colisão e poses (regras que o web segue e o Unity deve seguir)

- **In-place, sem root motion**: a animação não desloca o personagem; quem move
  é o `CharacterController` (Unity) / `moveCircle` (web). O `timeScale` do
  Animator é casado com a velocidade real de deslocamento (anti-skating):
  `animator.SetFloat("Speed", velocidadeReal)` e clips de walk/run com
  `speed = velocidadeReal / velocidadeNaturalDoClip`.
- **Virar sem patinar**: se o destino está atrás (>~110°), o passo reduz
  enquanto gira (tank turn suave), em vez de deslizar de costas.
- **Colisão**: cápsula com o raio do corpo (0,34–0,38 m), movimento eixo a
  eixo com sliding ao longo da parede e substeps anti-túnel em FPS baixo.
  No Unity: `CharacterController` com `skinWidth` pequeno, layers separadas
  (Player / Enemy / Furniture / Wall) e `Physics.IgnoreLayerCollision` só
  onde fizer sentido (inimigo não empurra o jogador).
- **Pés no chão**: offset de grounding pela bounding box real do modelo
  (web: `groundBody`); corpos deitados assentam pela bbox depois de rotacionar
  -90°, nunca com Y fixo chutado. Sentado: alinhar o quadril ao assento pela
  bbox da cadeira/sofá e travar a pose (sem animação de walk por baixo).
- **Arma sem clipping**: near plane curto (0,05) e viewmodel que recua/esconde
  perto de parede no ADS.
- **Câmeras**: 3ª pessoa (ombro), 1ª pessoa e clássica fixa por cômodo
  (ângulos pré-definidos, estilo RE) — alternável no web com o botão de câmera.

## Modelos GLB

Modelos reais do Sketchfab com autores creditados em `CREDITS.md` na raiz do
repo. Correções de escala/pivô/orientação são feitas em código no web
(`rig()`/`fit()`: altura alvo, centro XZ, pés em Y=0). Sem Blender no
ambiente do agente, reexportar GLB corrigido fica para quando houver Blender;
não substituir por modelo quadrado genérico.
