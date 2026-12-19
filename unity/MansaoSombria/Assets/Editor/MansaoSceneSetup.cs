using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
namespace MansaoSombria {
 public static class MansaoSceneSetup {
  [MenuItem("Mansão Sombria/Criar cena jogável")]
  public static void Create(){
    var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
    var root=new GameObject("MansaoSombria");
    root.AddComponent<GameManager>(); root.AddComponent<MansionBuilder>();
    EditorSceneManager.SaveScene(scene,"Assets/Scenes/Mansao.unity");
    Debug.Log("Cena criada: Assets/Scenes/Mansao.unity — aperte Play."); }
 }
}