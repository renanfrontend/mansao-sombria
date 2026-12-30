using System.IO;
using UnityEditor;
using UnityEngine;
namespace MansaoSombria {
 /// Todos os materiais nascem por código, então o build não enxerga os shaders e Shader.Find voltaria null no APK.
 /// Estes materiais-semente em Resources incluem só as variantes usadas pelos GLB do jogo
 /// (bem mais rápido do que "Always Included Shaders", que compilaria todas).
 public static class MansaoShaders {
  const string Folder = "Assets/Resources/ShadersBuild";
  const string MR = "_METALLICGLOSSMAP", N = "_NORMALMAP", O = "_OCCLUSION", E = "_EMISSION", UV = "_TEXTURE_TRANSFORM",
   Fade = "_ALPHABLEND_ON", Pre = "_ALPHAPREMULTIPLY_ON";

  /// Combinações encontradas nos .glb de ModelosUnity/. Ao trocar um modelo, confira se surgiu outra.
  static readonly string[][] GltfVariants = {
   new string[0], new[] { MR }, new[] { N }, new[] { O }, new[] { MR, N }, new[] { MR, O }, new[] { MR, N, E }, new[] { MR, N, O },
   new[] { MR, N, UV }, new[] { MR, O, UV }, new[] { MR, N, O, UV },
   new[] { Fade }, new[] { N, Fade }, new[] { N, O, Fade }, new[] { MR, Fade }, new[] { O, Fade }, new[] { Pre }, new[] { MR, Pre }, new[] { O, Pre } };

  [MenuItem("Mansão Sombria/Gerar variantes de shader")]
  public static void Create() {
   Directory.CreateDirectory(Folder); AssetDatabase.Refresh();
   Seed("Standard", "Standard-Base"); Seed("Standard", "Standard-Emissivo", E); Seed("Sprites/Default", "Sprite");
   foreach (var keywords in GltfVariants) Seed("glTF/PbrMetallicRoughness", "glTF" + string.Concat(keywords), keywords);
   AssetDatabase.SaveAssets(); }

  static void Seed(string shaderName, string file, params string[] keywords) {
   var shader = Shader.Find(shaderName);
   if (!shader) { Debug.LogError("Shader não encontrado (o glTFast já terminou de instalar?): " + shaderName); return; }
   var path = $"{Folder}/{file}.mat"; var material = AssetDatabase.LoadAssetAtPath<Material>(path);
   if (!material) { material = new Material(shader); AssetDatabase.CreateAsset(material, path); }
   material.shader = shader; material.shaderKeywords = keywords; EditorUtility.SetDirty(material); }
 }
}
