# Créditos dos modelos 3D (Unity)

Mesmos modelos da versão web (`assets/models/` na raiz do repo),
otimizados para celular. **Nada pago** — todos gratuitos no Sketchfab /
Khronos, com atribuição conforme a licença.

| Modelo | Autor | Licença | Uso no jogo |
|---|---|---|---|
| Realistic Zombie Hitman | Jungle Jim | CC BY | Inimigos |
| Destroyed car | arthur (@Arthur_mf) | CC BY | Carro na garagem/saída |
| Haunted House | Amy (@uouoamy) | CC BY | Maquete na biblioteca |
| Abandoned Mansion | uday (@udayjeet) | Free Standard | Maquete no saguão |
| Living room - Furniture, Chairs, Sofa and Props | Dr. Props (@marinojofre99) | CC BY | Sala de estar |
| CesiumMan (jogável) / RiggedFigure (reserva) | Khronos glTF Sample Models | ver repo oficial | Personagem / inimigo reserva |

- CC BY: https://creativecommons.org/licenses/by/4.0/ — atribuição aos
  autores acima é obrigatória em qualquer distribuição (inclusive build
  Android/PC e página da loja). Modelos foram modificados (otimização).
- Khronos: https://github.com/KhronosGroup/glTF-Sample-Models — confira a
  licença de cada modelo antes de uso comercial.
- Ao importar para `Assets/Models/`, mantenha este arquivo junto e inclua
  uma tela de créditos no jogo com os nomes acima.

## Como importar
1. Package Manager → Add package by name: `com.unity.cloud.gltfast`.
2. Arraste os `.glb` para esta pasta (os da web estão em
   `../../assets/models/*.glb.b64` — decodifique o base64 antes, ou
   baixe o original gratuito no Sketchfab).
3. Arraste o prefab gerado para a cena e ligue os scripts (ver README).

## Cópias em `ModelosUnity/`
Os GLB de `unity/MansaoSombria/ModelosUnity/` são os de `assets/models/` convertidos para o
glTFast (sem meshopt, texturas WebP → JPEG/PNG). Autores e licenças: `CREDITS.md` na raiz do repo.
A tela **Créditos** do jogo lê `Assets/Resources/Creditos.txt`.
