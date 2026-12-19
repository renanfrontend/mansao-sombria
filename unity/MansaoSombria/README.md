# Mansão Sombria — Projeto Unity (C#)

Espelho da versão web: **mesma planta** (`MapData.cs` = `MAP` de `js/game.js`), mesmos cômodos, itens, documentos, inimigos, puzzles e finais. A cena é gerada por código (`MansionBuilder`) e os modelos GLB reais entram em runtime via **glTFast**.

## Abrir e jogar
1. Unity Hub → Add → `unity/MansaoSombria` → abra com **Unity 2022.3 LTS**. O `manifest.json` já instala `com.unity.cloud.gltfast` 6.5.0.
2. Menu **Mansão Sombria → Criar cena jogável**: copia `../../assets/models/*.glb` e `../../assets/audio/*.mp3` para `StreamingAssets` e cria `Assets/Scenes/Mansao.unity`.
3. **Play**. WASD + mouse, Shift corre, botão direito mira (laser), clique/Espaço atira, R recarrega, E usa, H cura, F lanterna, V câmera (3ª → 1ª → clássica fixa), Q giro 180°.

## O que está sincronizado com a web
- **Personagens GLB**: Soldier (jogador, Idle/Walk/Run com crossfade), zumbi realista (Sketchfab), manequins (Xbot). Cápsula `Fallback` só aparece se o GLB falhar.
- **IA** (`EnemyAI`): patrulha no cômodo → alerta por ruído (tiro 24 m, corrida 8 m) → perseguição com flanco usando BFS em grade (`MapData.NextStep`) → ataque. Manequim só se move quando não está visível (estilo Silent Hill).
- **Combate**: auto-mira, dano localizado (cabeça/tronco/pernas lentas), recarga de 1,3 s, ervas e analgésicos.
- **Puzzles e história**: fusível → gerador → portas de prata; cofre do escritório (combinação nos diários + relógio parado); 6 documentos; finais A (fuga), B (verdadeiro: todos os diários + carta) e C (sem disparar).
- **Áudio** (`HorrorAudio`): rádio estático por proximidade, trilha por intensidade com *ducking* sob a narração, passos por superfície, gemidos 3D.
- **Checkpoints** em `PlayerPrefs` com a mesma chave da web (`mansao-sombria-save`).

## Build
- **Android (Galaxy A15 e similares)**: File → Build Settings → Android → Switch Platform. Player Settings: IL2CPP, ARM64, Graphics API OpenGLES3/Vulkan, Texture Compression ASTC. Quality: Medium, sombras Hard 512, Pixel Light Count 4. Build And Run.
- **PC (Windows/macOS/Linux)**: Build Settings → PC, Mac & Linux Standalone → Build. Quality: High, sombras Soft 2048.
- Assets são lidos de `StreamingAssets` (funciona em APK via `jar:`), então rode **Sincronizar assets da web** antes de cada build.

## Licenças
Siga [`../../CREDITS.md`](../../CREDITS.md): CC BY exige crédito ao autor; Mixamo segue os termos da Adobe; Khronos por modelo.
