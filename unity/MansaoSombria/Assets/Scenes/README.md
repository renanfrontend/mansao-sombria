# Cenas

As cenas `.unity` são **geradas pelo menu do Editor** (evita YAML de cena
quebrado entre versões do Unity):

- **Mansão Sombria → Criar cena jogável** — sincroniza os GLB/MP3 da web
  para `StreamingAssets`, cria os assets de dificuldade e gera
  `Assets/Scenes/Mansao.unity` (já registrada no Build Settings).
  A mansão, jogador, inimigos e itens nascem por código
  (`MansionBuilder` + `MapData`) ao apertar Play.
- **Mansão Sombria → Criar cena do menu** — gera só `MainMenu.unity`
  (menu noir), registrada antes de `Mansao.unity` no Build Settings.

Depois de gerar, se quiser editar visualmente, salve a cena e commite o
`.unity` — a partir daí dá para trocar cápsulas pelos GLB de
`Assets/Models/` (créditos em `Assets/Models/CREDITS.md`).
