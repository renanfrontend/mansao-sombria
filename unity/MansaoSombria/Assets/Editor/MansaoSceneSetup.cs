using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
namespace MansaoSombria {
 public static class MansaoSceneSetup {
  const string GameScenePath = "Assets/Scenes/Mansao.unity", MenuScenePath = "Assets/Scenes/MainMenu.unity";

  /// Copia modelos, áudio e ilustrações para StreamingAssets. Os GLB vêm de ModelosUnity/ porque os da web
  /// usam meshopt + WebP, que o glTFast 6.5 não lê (scripts/modelos-unity.mjs regenera a pasta).
  [MenuItem("Mansão Sombria/Sincronizar assets da web")]
  public static void Sync() {
   var project = Path.GetFullPath(Path.Combine(Application.dataPath, ".."));
   var web = Path.GetFullPath(Path.Combine(project, "../../assets"));
   CopyFolder(Path.Combine(project, "ModelosUnity"), "Models", "*.glb");
   CopyFolder(Path.Combine(web, "audio"), "Audio", "*.mp3");
   CopyFolder(Path.Combine(web, "intro"), "Intro", "cena*.jpg");
   AssetDatabase.Refresh(); Debug.Log("Assets sincronizados em StreamingAssets/Models, /Audio e /Intro."); }
  static void CopyFolder(string from, string to, string pattern) {
   var target = Path.Combine(Application.streamingAssetsPath, to);
   if (!Directory.Exists(from)) { Debug.LogError("Pasta não encontrada: " + from); return; }
   if (Directory.Exists(target)) Directory.Delete(target, true); // pasta gerada: evita sobras de sincronizações antigas
   Directory.CreateDirectory(target);
   foreach (var f in Directory.GetFiles(from, pattern)) File.Copy(f, Path.Combine(target, Path.GetFileName(f)), true); }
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
  /// Fluxo completo: assets, dificuldades, shaders, menu e jogo. Termina com Mansao.unity aberta, pronta para o Play.
  [MenuItem("Mansão Sombria/Criar cena jogável")]
  public static void Create() {
   if (!ConfirmLeaveScene()) return;
   Sync(); MansaoShaders.Create(); BuildMenuScene();
   Directory.CreateDirectory("Assets/Scenes");
   var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
   var root = new GameObject("MansaoSombria");
   var gm = root.AddComponent<GameManager>();
   gm.DifficultyAssets = CreateDifficultyAssets(); // depois de NewScene, que descarrega assets soltos
   root.AddComponent<MansionBuilder>();
   // MansionBuilder define a névoa em runtime; gravada na cena, o build não descarta as variantes de fog.
   RenderSettings.fog = true; RenderSettings.fogMode = FogMode.ExponentialSquared;
   EditorSceneManager.SaveScene(scene, GameScenePath); RegisterScenes();
   Debug.Log("Cenas criadas: MainMenu.unity e Mansao.unity (aberta) — aperte Play."); }

  /// Cria só o menu noir e o deixa aberto; não mexe em Mansao.unity.
  [MenuItem("Mansão Sombria/Criar cena do menu")]
  public static void CreateMenu() {
   if (!ConfirmLeaveScene()) return;
   Sync(); BuildMenuScene(); RegisterScenes(); Debug.Log("Cena criada: " + MenuScenePath); }

  static bool ConfirmLeaveScene() => Application.isBatchMode || EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo();

  static void BuildMenuScene() {
   Directory.CreateDirectory("Assets/Scenes");
   var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
   var camera = new GameObject("Main Camera") { tag = "MainCamera" }.AddComponent<Camera>();
   camera.clearFlags = CameraClearFlags.SolidColor; camera.backgroundColor = Color.black; camera.cullingMask = 0;
   camera.gameObject.AddComponent<AudioListener>();
   new GameObject("MenuNoir").AddComponent<NoirMenu>();
   EditorSceneManager.SaveScene(scene, MenuScenePath); }

  /// Menu primeiro, jogo depois; preserva outras cenas que já estejam no Build Settings.
  static void RegisterScenes() {
   var list = new List<EditorBuildSettingsScene>();
   foreach (var path in new[] { MenuScenePath, GameScenePath }) if (File.Exists(path)) list.Add(new EditorBuildSettingsScene(path, true));
   foreach (var s in EditorBuildSettings.scenes) if (s.path != MenuScenePath && s.path != GameScenePath) list.Add(s);
   EditorBuildSettings.scenes = list.ToArray(); }
 }
}
