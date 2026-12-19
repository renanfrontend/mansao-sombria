# Mansão Sombria — Projeto Unity (C#)

Espelho da versão web: **mesma planta** (`MapData.cs` = `MAP` de `js/game.js`), mesmos cômodos, itens, documentos, inimigos, puzzles e finais — incluindo a **Sobrevivência v3** (PR #4). A cena é gerada por código (`MansionBuilder`) e os modelos GLB reais entram em runtime via **glTFast**.

## Abrir e jogar
1. Unity Hub → Add → `unity/MansaoSombria` → abra com **Unity 2022.3 LTS**. O `manifest.json` já instala `com.unity.cloud.gltfast` 6.5.0.
2. Menu **Mansão Sombria → Criar cena jogável**: copia `../../assets/models/*.glb` e `../../assets/audio/*.mp3` para `StreamingAssets`, cria os assets de dificuldade e cria `Assets/Scenes/Mansao.unity`.
3. **Play**. WASD + mouse, Shift corre, **C/Ctrl agacha em silêncio**, botão direito mira (laser), clique/Espaço atira, R recarrega, E usa (e se debate no agarrão), H cura, F lanterna, V câmera (3ª → 1ª → clássica fixa), Q giro 180°, **Esc/Tab dificuldade + capítulos**.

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
> Este código foi escrito/revisado **estaticamente, sem compilar** (ambiente sem Unity). A primeira compilação deve ser feita no Editor — confira o Console antes de gerar o APK.

1. Abra o projeto no **Unity 2022.3 LTS** e rode **Mansão Sombria → Criar cena jogável** (sincroniza `StreamingAssets/Models|Audio`, cria dificuldades e a cena `Assets/Scenes/Mansao.unity`, já registrada em Build Settings).
2. **Play** no Editor e valide: menu Esc (dificuldade/capítulos), C agachando perto de um adormecido, cão pela janela, Açougueiro após o Diário 2 e Patriarca na garagem.
3. File → Build Settings → **Android** → Switch Platform (instale o módulo Android Build Support + SDK/NDK/OpenJDK pelo Unity Hub, se faltar).
4. Player Settings: **IL2CPP**, **ARM64**, Graphics API **OpenGLES3/Vulkan**, Texture Compression **ASTC**, orientação Landscape. Quality: Medium, sombras Hard 512, Pixel Light Count 4.
5. Antes de cada build, rode **Mansão Sombria → Sincronizar assets da web** (os GLB/MP3 são lidos de `StreamingAssets`, que funciona em APK via `jar:`).
6. **Build** (gera o `.apk`) ou **Build And Run** com o celular em depuração USB (Galaxy A15 e similares). Para loja, marque **Build App Bundle (Google Play)** e gere o `.aab`.
7. **PC (Windows/macOS/Linux)**: Build Settings → PC, Mac & Linux Standalone → Build. Quality: High, sombras Soft 2048.

## Licenças
Siga [`../../CREDITS.md`](../../CREDITS.md): CC BY exige crédito ao autor (inclusive o Fox dos cães zumbis — PixelMannen CC0, rig/animação tomkranis CC BY 4.0); Mixamo segue os termos da Adobe; Khronos por modelo.
