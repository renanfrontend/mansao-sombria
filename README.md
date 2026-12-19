# Mansão Sombria — Survival Horror 3D

Jogo de terror survival-horror jogável no **celular e no PC**, direto no navegador.
Explore uma mansão escura em 3D com lanterna, personagem e criaturas animadas
(modelos GLB reais), carro na garagem, sangue, chuva, trovões e sons sintetizados.
Encontre chaves, ligue o gerador, gerencie munição e ervas — e fuja.

## Jogar
- **Produção (Vercel):** após conectar o repositório na Vercel, o deploy é automático.
- **Local:** `python3 -m http.server 8000` e abra `http://localhost:8000`
  (versão 3D na raiz; versão 2D leve em `/2d.html`).

## Controles
- **Celular:** joystick para andar, arraste na tela para olhar, botões
  PEGAR/USAR, ATIRAR, LANTERNA e MOCHILA.
- **PC:** WASD/setas, arrastar o mouse para olhar, **E** interagir,
  **Espaço** atirar, **F** lanterna, **I** mochila.

## Objetivo
1. Chave de Bronze no quarto oeste → abra a biblioteca e pegue o **fusível**.
2. Instale o fusível no **gerador** (leste) para ligar a energia.
3. Pegue a **Chave de Prata** perto do gerador.
4. Abra a porta de prata, pegue a **Chave da Saída** e fuja pela porta principal.

## Tecnologia
- **Web 3D:** Three.js + modelos GLB animados (Khronos glTF Sample Models),
  texturas procedurais em canvas, iluminação dinâmica com sombras, lanterna
  com flicker, partículas de sangue e poeira, áudio 100% sintetizado
  (WebAudio: chuva, trovão, piano de terror, tiros, gemidos, coração).
  Qualidade adaptativa para celular (pixel ratio/sombras conforme FPS).
- **Unity/C#:** projeto completo em `unity/MansaoSombria` (ver README de lá),
  com cena gerada por código e instruções para importar GLB do Sketchfab.

Créditos e licenças em [CREDITS.md](CREDITS.md). Licença MIT.
