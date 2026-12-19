using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
namespace MansaoSombria {
 public static class MansaoSceneSetup {
  /// Copia os GLB/MP3 otimizados da versão web (../../assets) para StreamingAssets — uma única fonte de assets para web e Unity.
  /// Inclui dog.glb (cães zumbis, PR #4) quando presente em assets/models.
  [MenuItem("Mansão Sombria/Sincronizar assets da web")]
  public static void Sync() { var web = Path.GetFullPath(Path.Combine(Application.dataPath, "../../../assets"));
   foreach (var (src, dst, pat) in new[] { ("models", "Models", "*.glb"), ("audio", "Audio", "*.mp3") }) {
    var to = Path.Combine(Application.streamingAssetsPath, dst); Directory.CreateDirectory(to);
    foreach (var f in Directory.GetFiles(Path.Combine(web, src), pat)) File.Copy(f, Path.Combine(to, Path.GetFileName(f)), true); }
   AssetDatabase.Refresh(); Debug.Log("Assets sincronizados em StreamingAssets/Models e /Audio."); }
  /// Cria os 4 ScriptableObjects de dificuldade em Assets/Resources/Dificuldades (valores = DIFFS da web)
  /// para ajuste no Inspector; GameManager usa os assets atribuídos ou, sem eles, os presets em código.
  [MenuItem("Mansão Sombria/Criar assets de dificuldade")]
  public static DifficultySettings[] CreateDifficultyAssets() {
   Directory.CreateDirectory("Assets/Resources/Dificuldades");
   var presets = Difficulty.Presets; var assets = new DifficultySettings[presets.Length];
   for (int i = 0; i < presets.Length; i++) {
    string path = $"Assets/Resources/Dificuldades/{presets[i].Id}.asset";
    var asset = AssetDatabase.LoadAssetAtPath<DifficultySettings>(path);
    if (!asset) { asset = ScriptableObject.CreateInstance<DifficultySettings>();
     AssetDatabase.CreateAsset(asset, path); }
    asset.Id = presets[i].Id; asset.DisplayName = presets[i].DisplayName;
    asset.Damage = presets[i].Damage; asset.Health = presets[i].Health; asset.Speed = presets[i].Speed;
    asset.Ammo = presets[i].Ammo; asset.Aim = presets[i].Aim; asset.Scare = presets[i].Scare;
    EditorUtility.SetDirty(asset); assets[i] = asset; }
   AssetDatabase.SaveAssets(); AssetDatabase.Refresh();
   Debug.Log("Assets de dificuldade em Assets/Resources/Dificuldades (facil/normal/dificil/pesadelo).");
   return assets; }
  [MenuItem("Mansão Sombria/Criar cena jogável")]
  public static void Create() { Sync(); Directory.CreateDirectory("Assets/Scenes");
   var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
   var root = new GameObject("MansaoSombria");
   var gm = root.AddComponent<GameManager>();
   gm.DifficultyAssets = CreateDifficultyAssets();
   root.AddComponent<MansionBuilder>();
   EditorSceneManager.SaveScene(scene, "Assets/Scenes/Mansao.unity");
   EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene("Assets/Scenes/Mansao.unity", true) };
   Debug.Log("Cena criada: Assets/Scenes/Mansao.unity — aperte Play."); }
 }
}
