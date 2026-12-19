# Mansão Sombria — Projeto Unity (C#)

Projeto Unity completo e jogável por código: a mansão inteira (planta, portas
com chave, gerador/fusível, itens, inimigos, lanterna, sangue em partículas)
é construída pelo `MansionBuilder` ao apertar Play.

## Como abrir
1. Unity Hub → Add → selecione esta pasta (`unity/MansaoSombria`).
2. Abra com Unity **2022.3 LTS** (ou mais novo).
3. Menu **Mansão Sombria → Criar cena jogável** (cria `Assets/Scenes/Mansao.unity`).
4. Aperte **Play**. Controles: WASD + mouse, E interagir, clique/Espaço atirar, F lanterna.

## Modelos GLB realistas (Sketchfab / fontes livres)
O Unity não importa `.glb` nativamente. Instale o pacote **glTFast**
(Window → Package Manager → + → Add package by name: `com.unity.cloud.gltfast`)
e arraste os `.glb` para `Assets/Models/`. Depois:
- Personagem: substitua o objeto `Player` pelo modelo, mantendo
  `CharacterController` + `PlayerController` e o Animator com clip de andar.
- Inimigos: troque as cápsulas reserva pelo modelo de zumbi, mantendo
  `CharacterController` + `EnemyAI` (o Animator recebe `Speed` 0/1).
- Carro/móveis: arraste para a cena e adicione `BoxCollider`.

⚠️ **Licenças:** baixe do Sketchfab apenas modelos marcados como
**Downloadable** e confira a licença de cada um (CC-BY exige crédito ao autor;
CC0 é livre). Não redistribua modelos cuja licença proíba. Fontes livres
recomendadas: Khronos glTF Sample Models, Quaternius (CC0), Kenney (CC0),
Poly Pizza (licença por modelo).

## Estrutura
- `Assets/Scripts/` — GameManager, PlayerController, EnemyAI (+ sangue),
  Interactable (chaves/portas/gerador), MansionBuilder (cenário por código)
- `Assets/Editor/MansaoSceneSetup.cs` — menu que cria a cena jogável
