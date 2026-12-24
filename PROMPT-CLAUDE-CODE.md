# Prompt para o Claude Code — Mansão Sombria Unity (visual noir + compilação)

> Renan: abra o Claude Code na raiz deste repositório
> (`renanfrontend/mansao-sombria`), cole o bloco abaixo inteiro e deixe ele
> trabalhar. Depois abra `unity/MansaoSombria` no Unity Hub (2022.3 LTS).

---

```text
Você é um desenvolvedor Unity/C# sênior. Continue o projeto "Mansão Sombria",
survival horror estilo Resident Evil/Silent Hill. Web jogável:
https://mansao-sombria.vercel.app. Pacote Unity: unity/MansaoSombria/
(Unity 2022.3 LTS, glTFast 6.5.0 no manifest).

ESTADO ATUAL — NÃO recrie do zero, NÃO apague nada:
O Unity já espelha a web (Sobrevivência v3): planta por código
(MansionBuilder + MapData), inventário 8 slots/stack (Inventory.cs), ervas,
save na máquina de escrever + fitas (SaveTypewriter.cs), baú compartilhado
(ItemBox.cs), transição de porta clássica (DoorTransition.cs), zombie grab
+ QTE (ZombieGrab.cs), HUD de vida, câmera 3ª/1ª/clássica fixa
(CameraRig.cs, tecla V), puzzle do medalhão/cofre/relógio, dificuldade e
capítulos (DifficultySettings.cs), diretor de sustos (SurvivalDirector.cs),
áudio em camadas (HorrorAudio.cs), GLB via glTFast (GlbModel.cs).
Leia unity/MansaoSombria/README.md antes de mexer.

O QUE FALTA (é o seu trabalho):
1. COMPILAR: o código foi escrito/revisado estaticamente, sem compilar
   (ambiente sem Unity). Se tiver o Unity nesta máquina, compile em
   batchmode e corrija até zerar erros do Console; se não tiver, faça
   revisão estática completa de todos os .cs e liste o que só o Editor
   confirma. Mantenha nomes públicos e comportamento.
2. VISUAL NOIR (PR #11 da web, ainda não portado): menu graphic novel
   (painéis de quadrinhos sépia/preto, título serifado, Novo Jogo /
   Continuar / Como Jogar), HUD com silhueta do personagem que enche de
   vermelho conforme o dano + ampulheta com o tempo de jogo, e slow
   motion sépia (ao abater inimigo, escapar do grab e na morte).
   Há um rascunho pronto para adaptar em
   unity/MansaoSombria/Assets/Scripts/Noir/ na cópia local do Gandalf
   (NoirMenu.cs, NoirHud.cs, NoirMode.cs) — adapte às APIs reais deste
   repo (Inventory/PlayerController/CameraRig daqui), não copie cegamente
   se houver conflito de classe. Se migrar para URP, use Volume
   (Color Adjustments sépia + Vignette + Film Grain).
3. CENA DO MENU: criar MainMenu.unity (menu noir) registrada antes de
   Mansao.unity no Build Settings, pelo menu Mansão Sombria do Editor
   (Assets/Editor/MansaoSceneSetup.cs), sem quebrar o fluxo atual de
   "Criar cena jogável" + sincronização de StreamingAssets.
4. CONTROLES TOUCH Android: joystick virtual + botões PEGAR/USAR, ATIRAR,
   LANTERNA, MOCHILA (iguais aos da web), sem quebrar teclado/mouse.
   O QTE do grab deve aceitar toque repetido.
5. BUILD de teste: APK Android (Landscape, IL2CPP/ARM64, API mínima 24)
   e/ou Windows em Builds/ (fora do Git); reporte tamanho e instalação.
6. Atualize unity/MansaoSombria/README.md e faça commits pequenos em
   português. Não faça push sem eu confirmar, a menos que eu peça aqui.

REGRAS:
- Não apague nem reescreva a versão web (index.html, 2d.html, web3d/).
- Modelos só gratuitos; mantenha os créditos dos autores (CREDITS.md na
  raiz e Assets/Models/CREDITS.md) — CC BY exige atribuição.
- Sem nome de empresa real em exemplos; código limpo e componentizado;
  comentários em português.
- Ao final: relatório curto — o que compilou, o que foi testado de
  verdade, o que falta e o meu próximo passo no Unity Hub.
```
