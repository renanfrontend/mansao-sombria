// Converte os GLB da web para o que o glTFast 6.5 lê no Unity:
// sem EXT_meshopt_compression (exigiria pacote extra) e sem EXT_texture_webp (não suportado).
// Uso: npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
//      node scripts/modelos-unity.mjs
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, unpartition } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const origem = join(raiz, 'assets/models');
const destino = join(raiz, 'unity/MansaoSombria/ModelosUnity');
// Somente os modelos instanciados por MansionBuilder e SurvivalDirector.
const MODELOS = ['soldier', 'zombie', 'xbot', 'dog', 'car', 'living-room', 'sofa', 'chair', 'corset',
  'camera', 'haunted-house', 'lantern', 'skull'];
const REMOVER = new Set(['EXT_meshopt_compression', 'EXT_texture_webp']);

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
await mkdir(destino, { recursive: true });

for (const nome of MODELOS) {
  const doc = await io.read(join(origem, `${nome}.glb`));
  for (const textura of doc.getRoot().listTextures()) {
    if (textura.getMimeType() !== 'image/webp') continue;
    const imagem = sharp(textura.getImage());
    const { isOpaque } = await imagem.stats();
    const saida = isOpaque ? imagem.removeAlpha().jpeg({ quality: 88, chromaSubsampling: '4:4:4' }) : imagem.png();
    textura.setImage(new Uint8Array(await saida.toBuffer())).setMimeType(isOpaque ? 'image/jpeg' : 'image/png').setURI('');
  }
  for (const ext of doc.getRoot().listExtensionsUsed()) if (REMOVER.has(ext.extensionName)) ext.dispose();
  await doc.transform(dedup(), prune({ keepAttributes: true, keepLeaves: true, keepSolidTextures: true }), unpartition());
  await io.write(join(destino, `${nome}.glb`), doc);
  console.log(`${nome}.glb ok`);
}
