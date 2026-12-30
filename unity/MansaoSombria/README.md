# Mansão Sombria — Projeto Unity (C#)

Espelho da versão web: **mesma planta** (`MapData.cs` = `MAP` de `js/game.js`), mesmos cômodos, itens, documentos, inimigos, puzzles e finais — incluindo a **Sobrevivência v3** (PR #4). A cena é gerada por código (`MansionBuilder`) e os modelos GLB reais entram em runtime via **glTFast**.

## Abrir e jogar
1. Unity Hub → Add → `unity/MansaoSombria` → abra com **Unity 2022.3 LTS**. O `manifest.json` já instala `com.unity.cloud.gltfast` 6.5.0.
2. Menu **Mansão Sombria → Criar cena jogável**: copia `ModelosUnity/*.glb`, `../../assets/audio/*.mp3` e `../../assets/intro/cena*.jpg` para `StreamingAssets`, gera as variantes de shader, cria os assets de dificuldade e cria `Assets/Scenes/MainMenu.unity` e `Assets/Scenes/Mansao.unity` (nessa ordem no Build Settings). Termina com a `Mansao` aberta; para começar pelo menu, abra a `MainMenu`.
3. **Play**. WASD + mouse, Shift corre, **C/Ctrl agacha em silêncio**, botão direito mira (laser), clique/Espaço atira, R recarrega, E usa (e se debate no agarrão), **I mochila**, H cura, F lanterna, V câmera (3ª → 1ª → clássica fixa), Q giro 180°, **Esc/Tab dificuldade + capítulos**.

## Visual noir
- **Menu** (`Noir/NoirMenu.cs`, cena `MainMenu`): página de graphic novel com as quatro ilustrações da abertura em sépia, título serifado, Continuar / Novo Jogo / Dificuldade / Como Jogar / Créditos. "Novo Jogo" pede confirmação antes de apagar o checkpoint e mantém os capítulos.
- **HUD** (`Noir/NoirHud.cs`): silhueta que enche de vermelho conforme o dano e ampulheta com o tempo de jogo (vira a cada minuto, pausa com telas abertas e persiste no checkpoint). Na web, a ampulheta mostra a carga da câmera lenta.
- **Câmera lenta sépia** (`Noir/SlowMotion.cs` + `SepiaEffect.cs` + `Resources/Shaders/SepiaNoir.shader`): ao abater inimigo, escapar do agarrão e morrer. Continua no pipeline **Built-in** (sem URP); fora do efeito não há custo de pós-processamento.
- `SlowMotion` é o único dono de `Time.timeScale`: documento, cofre, mochila e menu agora **pausam** o jogo, como na web.
- **Mochila** (`Noir/BackpackUi.cs`): 8 espaços contados por `Inventory`, espelhando os itens do `PlayerController`.

## Controles touch (Android)
`Controles/TouchControls.cs` aparece no celular ou ao primeiro toque na tela: joystick (até a borda corre), arraste para olhar, **ATIRAR**, **PEGAR/USAR**, **LANTERNA**, **MOCHILA**, mais recarregar, agachar, câmera e menu. Multitoque, dentro da área segura. No agarrão, qualquer toque novo na tela conta. Teclado, mouse e touch passam por `Controles/GameInput.cs`.

## Modelos GLB para Unity
Os GLB da web usam `EXT_meshopt_compression` + `EXT_texture_webp`, que o glTFast 6.5 não lê: todos cairiam na cápsula `Fallback`. `ModelosUnity/` tem os 13 modelos usados, com os mesmos dados e texturas em JPEG/PNG. Para regenerar após trocar um modelo na web:
```
npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp
node scripts/modelos-unity.mjs
```
Se o modelo novo usar outra combinação de texturas, acrescente-a em `Assets/Editor/MansaoShaders.cs`.

## Existe em código, mas ainda não está na cena
`SaveTypewriter` (máquina de escrever), `ItemBox` (baú), `DoorTransition` (transição de porta), ervas vermelha/mista e o puzzle do medalhão **não são instanciados** pelo `MansionBuilder`. O jogo salva por checkpoint automático. Os modelos mais novos da web (Cool Man, Troll, Crow, Zombie Dog etc.) também não foram portados.

## Sobrevivência v3 (espelho do PR #4)
- **Dificuldade** (`DifficultySettings.cs`, ScriptableObject): Fácil, Normal, Difícil e Pesadelo — dano, vida e velocidade dos inimigos, munição, ângulo da auto-mira e frequência de sustos, com os mesmos multiplicadores da web. Menu **Mansão Sombria → Criar assets de dificuldade** gera `Assets/Resources/Dificuldades/*.asset` para ajuste no Inspector (atribuídos ao `GameManager` ao criar a cena; sem asset, valem os presets em código). A escolha persiste em `PlayerPrefs` na chave `ms-dif`, igual à web.
- **Capítulos**: cada checkpoint grava também `ms-cap-<checkpoint>` em `PlayerPrefs` (mesma chave da web). Esc/Tab lista Cap. 1 A Chegada → Cap. 6 O Patriarca, desbloqueados por checkpoint, restaurados na dificuldade escolhida. O save principal continua em `mansao-sombria-save`, agora com dificuldade e eventos (`evDog1/evDog2/evBoss/evButcherDown`).
- **Furtividade**: C/Ctrl agacha (câmera e cápsula abaixam), anda a 1,15 m/s e **não chama `MapData.MakeNoise`** — passos mudos. Zumbis de índices 0/2/4/6 nascem **deitados adormecidos** e só acordam por ruído dentro de 60% do raio (`MapData.MakeNoise`: tiro 24 m, corrida 8 m, passo normal 3 m), por dano ou por proximidade (2,3 m andando normal; 0,85 m agachado), levantando em 1,2 s.
- **Cães zumbis** (`dog.glb`, sincronizado de `assets/models`): pulam pela janela quebrando o vidro no corredor norte (após ligar a energia e passar do tile 21) e no sul (após a chave de prata; segundo cão no Difícil/Pesadelo). Rápidos (4,4 m/s × dificuldade), vida `max(2, 3 × dificuldade)`, mordida em salto. Sem o GLB, entra a cápsula `Fallback`.
- **Chefe final — O Patriarca**: surge na garagem ao destrancar a saída e bloqueia a fuga (sair só depois de derrubá-lo). Vida `36 × dificuldade`, dano 24, escala 1,45×. **Investida** de 3,5–14 m com linha de visão; se bater na parede fica **atordoado por 2,4 s com dano dobrado**; **fase 2 abaixo de 50%** (mais rápido, investida a 8,5 m/s, cooldown menor). Barra de vida no topo da tela.
- **Mini-chefe — O Açougueiro**: ao fechar a leitura do **Diário 2 na Sala de Jantar**, ele surge entre as mesas (e volta ao recarregar um capítulo com o diário lido, até ser derrotado). Vida `24 × dificuldade`. Alterna **cutelo** (arco à frente, dano 18) e **agarrão** (segura o jogador por 1,6 s; aperte E/Espaço várias vezes para encurtar; dano 10 ao soltar). Barra de vida própria; derrotá-lo grava checkpoint `acougueiro`.
- **Corvo na janela + diretor de sustos** (`SurvivalDirector.cs`): a cada 26–56 s (÷ frequência da dificuldade), sem repetir o último e nunca no meio de perseguição/chefe por perto: corvo bate e **racha o vidro** da janela próxima, blecaute de 1,8 s, porta batendo (com ruído que pode acordar adormecidos), passos no andar de cima, telefone tocando no Escritório, caixinha de música e vulto no corredor.
- **Trilha em camadas com ducking** (`HorrorAudio.cs`): pad dissonante procedural (73,4/77,8/110/155,6 Hz) sobe com a tensão, cordas em tremolo (AM 11 Hz) entram na perseguição, tambores a 95–140 bpm (150 bpm no chefe), rádio estático por proximidade e reverb de caverna. Todas as camadas e a trilha MP3 sofrem **ducking** sob a narração e sob sustos/rugidos.
- Lanterna mais clara e de maior alcance (32 m, cone 57°), como na web.

## O que já estava sincronizado com a web
- **Personagens GLB**: Soldier (jogador, Idle/Walk/Run com crossfade), zumbi realista (Sketchfab), manequins (Xbot). Cápsula `Fallback` só aparece se o GLB falhar.
- **IA** (`EnemyAI`): patrulha no cômodo → alerta por ruído → perseguição com flanco usando BFS em grade (`MapData.NextStep`) → ataque. Manequim só se move quando não está visível (estilo Silent Hill).
- **Combate**: auto-mira, dano localizado (cabeça/tronco/pernas lentas), recarga de 1,3 s, ervas e analgésicos.
- **Puzzles e história**: fusível → gerador → portas de prata; cofre do escritório (combinação nos diários + relógio parado); 6 documentos; finais A (fuga), B (verdadeiro: todos os diários + carta) e C (sem disparar).

## Compilar e gerar APK (Android)
> **Estado:** o C# foi checado com Roslyn (C# 9) contra o código oficial da API do Unity 2022.3.40f1 e do glTFast 6.5.0, nos perfis Editor, Android e Windows: 0 erros. **Ainda não foi aberto no Unity**: importação de pacotes, compilação do shader, cenas e builds precisam ser confirmados no Editor.

1. Abra o projeto no **Unity 2022.3 LTS** com o módulo **Android Build Support** (SDK/NDK + OpenJDK) instalado pelo Hub.
2. Rode **Mansão Sombria → Criar cena jogável** e valide no **Play**: modelos no lugar das cápsulas, menu, HUD, agarrão, câmera lenta sépia, C perto de um adormecido, cão pela janela, Açougueiro após o Diário 2 e Patriarca na garagem.
3. **Mansão Sombria → Build → APK Android (teste)**: aplica paisagem, IL2CPP, ARM64, API mínima 24, ASTC e GLES3/Vulkan, recria as cenas e gera `Builds/Android/MansaoSombria.apk`. O tamanho sai no Console.
4. **Mansão Sombria → Build → Windows 64 bits (teste)** gera `Builds/Windows/MansaoSombria.exe`.
5. Instale com `adb install -r Builds/Android/MansaoSombria.apk` (depuração USB ligada) ou copie o APK para o celular.

> As cenas são geradas: cada build recria `MainMenu.unity` e `Mansao.unity`. Se editar uma cena à mão, faça o build por File → Build Settings.

Por linha de comando (feche o Editor antes):
```
Unity -batchmode -quit -projectPath unity/MansaoSombria -buildTarget Android -executeMethod MansaoSombria.MansaoBuild.BuildAndroid -logFile -
```
Troque `-buildTarget Win64` e `BuildWindows` para o PC. Sugestão de Quality no celular: Medium, sombras Hard 512, Pixel Light Count 4. Antes da loja, defina keystore, versão e o identificador final (hoje `com.ralabs.mansaosombria`).

## Build na nuvem (sem Unity no computador)
`.github/workflows/unity.yml` roda a cada push que mexe em `unity/` (fora da `main`) ou em **Actions → Unity → Run workflow** (depois do merge). Ele compila, abre o jogo num monitor virtual, tira capturas e publica nos artefatos da execução: `capturas`, `apk-android` e `windows`.

Cadastre uma vez, em **Settings → Secrets and variables → Actions → New repository secret**:
- `UNITY_EMAIL`: e-mail da conta Unity (plano Personal serve);
- `UNITY_PASSWORD`: senha da conta Unity. Conta criada via Google/Apple precisa antes definir uma senha em id.unity.com.

Sem os secrets, o workflow só avisa e termina. O CI usa o **2022.3.62f2**, último 2022.3 público com a correção da CVE-2025-59489 (o 2022.3.40f1 do projeto é vulnerável); vale instalar essa versão no Hub também.

## Licenças
Siga [`../../CREDITS.md`](../../CREDITS.md): CC BY exige crédito ao autor (inclusive o Fox dos cães zumbis — PixelMannen CC0, rig/animação tomkranis CC BY 4.0); Mixamo segue os termos da Adobe; Khronos por modelo. O jogo exibe a atribuição em **Créditos** (`Assets/Resources/Creditos.txt`); ao trocar modelos, atualize os dois.
