using UnityEngine;
namespace MansaoSombria {
 /// Dificuldade como ScriptableObject (espelho de DIFFS em js/game.js, PR #4).
 /// Crie/tune os assets em Mansão Sombria → Criar assets de dificuldade e atribua em
 /// GameManager.DifficultyAssets; sem asset atribuído valem os presets idênticos aos da web.
 /// A escolha persiste em PlayerPrefs na mesma chave da web ("ms-dif").
 [CreateAssetMenu(menuName = "Mansão Sombria/Dificuldade", fileName = "Dificuldade")]
 public class DifficultySettings : ScriptableObject {
  [Tooltip("facil | normal | dificil | pesadelo")] public string Id = "normal";
  public string DisplayName = "Normal";
  [Tooltip("Multiplica o dano recebido pelo jogador")] public float Damage = 1f;
  [Tooltip("Multiplica a vida dos inimigos (chefe 36, Açougueiro 24, cão 3, zumbi 5, manequim 7)")] public float Health = 1f;
  [Tooltip("Multiplica a velocidade dos inimigos")] public float Speed = 1f;
  [Tooltip("Multiplica a munição coletada")] public float Ammo = 1f;
  [Tooltip("Multiplica o ângulo da auto-mira")] public float Aim = 1f;
  [Tooltip("Multiplica a frequência dos sustos do diretor")] public float Scare = 1f;
  public static DifficultySettings Preset(string id, string name, float dmg, float hp, float sp, float ammo, float aim, float scare) {
   var d = CreateInstance<DifficultySettings>(); d.Id = id; d.DisplayName = name;
   d.Damage = dmg; d.Health = hp; d.Speed = sp; d.Ammo = ammo; d.Aim = aim; d.Scare = scare; return d; }
 }
 /// Acesso estático à dificuldade vigente (equivalente a DF() na web).
 public static class Difficulty {
  public const string PrefsKey = "ms-dif";
  static DifficultySettings[] presets;
  public static DifficultySettings[] Presets => presets ??= new[] {
   DifficultySettings.Preset("facil", "Fácil", .6f, .75f, .9f, 1.5f, 1.3f, .7f),
   DifficultySettings.Preset("normal", "Normal", 1f, 1f, 1f, 1f, 1f, 1f),
   DifficultySettings.Preset("dificil", "Difícil", 1.35f, 1.3f, 1.1f, .75f, .8f, 1.25f),
   DifficultySettings.Preset("pesadelo", "Pesadelo", 1.7f, 1.6f, 1.2f, .5f, .6f, 1.5f) };
  static string id;
  public static string Id { get { if (id == null) id = PlayerPrefs.GetString(PrefsKey, "normal"); return id; } }
  public static DifficultySettings Current {
   get {
    var assets = GameManager.I != null ? GameManager.I.DifficultyAssets : null;
    if (assets != null) foreach (var a in assets) if (a != null && a.Id == Id) return a;
    foreach (var p in Presets) if (p.Id == Id) return p;
    return Presets[1]; } }
  public static void Set(string newId) {
   foreach (var p in Presets) if (p.Id == newId) { id = newId; PlayerPrefs.SetString(PrefsKey, newId); PlayerPrefs.Save(); return; } }
  /// Vida escalada com o mesmo arredondamento da web (Math.round).
  public static int ScaledHealth(int baseHp) => Mathf.Max(1, Mathf.RoundToInt(baseHp * Current.Health));
 }
}
