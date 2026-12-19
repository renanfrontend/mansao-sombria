using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
namespace MansaoSombria {
 public static class MansaoSceneSetup {
  /// Copia os GLB/MP3 otimizados da versão web (../../assets) para StreamingAssets — uma única fonte de assets para web e Unity.
  [MenuItem("Mansão Sombria/Sincronizar assets da web")]
  public static void Sync() { var web = Path.GetFullPath(Path.Combine(Application.dataPath, "../../../assets"));
   foreach (var (src, dst, pat) in new[] { ("models", "Models", "*.glb"), ("audio", "Audio", "*.mp3") }) {
    var to = Path.Combine(Application.streamingAssetsPath, dst); Directory.CreateDirectory(to);
    foreach (var f in Directory.GetFiles(Path.Combine(web, src), pat)) File.Copy(f, Path.Combine(to, Path.GetFileName(f)), true); }
   AssetDatabase.Refresh(); Debug.Log("Assets sincronizados em StreamingAssets/Models e /Audio."); }
  [MenuItem("Mansão Sombria/Criar cena jogável")]
  public static void Create() { Sync(); Directory.CreateDirectory("Assets/Scenes");
   var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
   var root = new GameObject("MansaoSombria"); root.AddComponent<GameManager>(); root.AddComponent<MansionBuilder>();
   EditorSceneManager.SaveScene(scene, "Assets/Scenes/Mansao.unity");
   EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene("Assets/Scenes/Mansao.unity", true) };
   Debug.Log("Cena criada: Assets/Scenes/Mansao.unity — aperte Play."); }
 }
}
