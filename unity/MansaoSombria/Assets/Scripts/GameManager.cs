using System.Collections.Generic;
using UnityEngine;
using UnityEngine.SceneManagement;
namespace MansaoSombria {
 /// Estado global, checkpoints (PlayerPrefs, mesma chave da web), finais A/B/C e HUD/leitor de documentos/cofre (IMGUI).
 public class GameManager : MonoBehaviour {
  public static GameManager I; public bool PowerOn, SafeOpen, BronzeOpen, SilverOpen, ExitOpen; public int Kills, Shots;
  public readonly HashSet<string> Docs = new HashSet<string>(); public static string DocOpen; public static bool PadOpen; static string code = "";
  public const string SaveKey = "mansao-sombria-save"; string msg = ""; float msgT, started; bool ended; PlayerController p;
  public static readonly Dictionary<string,string[]> DocText = new Dictionary<string,string[]>{
   {"note",new[]{"Bilhete rasgado","“A chave de bronze está no quarto oeste. O fusível, na biblioteca.” — R."}},
   {"d1",new[]{"Diário de Rafael — pág. 1","Dia 1. Ouço passos no corredor norte. Quando o gerador liga, algo responde lá embaixo. Escondi o fusível na biblioteca."}},
   {"d2",new[]{"Diário de Rafael — pág. 2","Dia 2. Eles dormem no escuro. Tranquei a chave da saída no cofre do escritório: a combinação é a hora em que o relógio do corredor parou."}},
   {"d3",new[]{"Diário de Rafael — pág. 3","Dia 3. O círculo do porão não é decoração. Não religue o gerador. E se religou... corra."}},
   {"carta",new[]{"Carta do patriarca (1923)","O pacto foi selado sob o porão. Nunca, jamais, acendam todas as luzes ao mesmo tempo. — A. V."}},
   {"jornal",new[]{"Recorte de jornal (1987)","Família desaparece em mansão da serra. Gerador desligado, portas trancadas por dentro."}}};
  [System.Serializable] class Save { public string cp; public bool power, safe, bronze, silver, exit, kb, ks, ke, fuse; public int kills, shots, ammo, reserve, herbs, pills; public float hp, x, z; public string[] docs; }
  public static bool DoorOpen(char c) => I != null && (c == 'D' ? I.BronzeOpen : c == 'S' ? I.SilverOpen : I.ExitOpen);
  void Awake() { I = this; started = Time.time; }
  public void Say(string m, float s = 3.4f) { msg = m; msgT = s; }
  public string Ending() => Docs.IsSupersetOf(new[] { "d1", "d2", "d3", "carta" }) ? "B" : Shots == 0 ? "C" : "A";
  public void SetPower(bool on) { PowerOn = on; foreach (var l in FindObjectsOfType<Light>()) if (l.name == "Chandelier") l.enabled = on; Say("As luzes acendem — e algo acorda nos corredores...", 4.8f); MapData.MakeNoise(Vector3.zero, 80); }
  public void Checkpoint(string id) {
   if (!p) p = FindObjectOfType<PlayerController>(); if (!p) return;
   var s = new Save { cp = id, power = PowerOn, safe = SafeOpen, bronze = BronzeOpen, silver = SilverOpen, exit = ExitOpen, kills = Kills, shots = Shots, hp = p.Health, x = p.transform.position.x, z = p.transform.position.z,
    ammo = p.Ammo, reserve = p.Reserve, herbs = p.Herbs, pills = p.Pills, kb = p.HasBronze, ks = p.HasSilver, ke = p.HasExitKey, fuse = p.HasFuse, docs = new List<string>(Docs).ToArray() };
   PlayerPrefs.SetString(SaveKey, JsonUtility.ToJson(s)); PlayerPrefs.Save(); Say("💾 Checkpoint salvo"); }
  public void LoadCheckpoint(PlayerController pc) {
   if (!PlayerPrefs.HasKey(SaveKey)) return; var s = JsonUtility.FromJson<Save>(PlayerPrefs.GetString(SaveKey)); if (s == null) return;
   PowerOn = s.power; SafeOpen = s.safe; BronzeOpen = s.bronze; SilverOpen = s.silver; ExitOpen = s.exit; Kills = s.kills; Shots = s.shots;
   pc.Health = s.hp > 0 ? s.hp : 100; pc.Ammo = s.ammo; pc.Reserve = s.reserve; pc.Herbs = s.herbs; pc.Pills = s.pills; pc.HasBronze = s.kb; pc.HasSilver = s.ks; pc.HasExitKey = s.ke; pc.HasFuse = s.fuse;
   if (s.docs != null) foreach (var d in s.docs) Docs.Add(d);
   var cc = pc.GetComponent<CharacterController>(); cc.enabled = false; pc.transform.position = new Vector3(s.x, .1f, s.z); cc.enabled = true;
   if (PowerOn) SetPower(true); Interactable.Restore(); Say("Checkpoint carregado."); }
  void Update() {
   msgT -= Time.deltaTime; if (!p) p = FindObjectOfType<PlayerController>();
   if (!ended && ExitOpen && p && p.transform.position.x > MapData.W2(36.6f, 0).x) Win(); }
  public void Win() { ended = true; PlayerPrefs.DeleteKey(SaveKey); string e = Ending();
   Say(e == "B" ? "FINAL VERDADEIRO — O Pacto Desfeito" : e == "C" ? "FINAL FANTASMA — Sem deixar rastros" : $"VOCÊ ESCAPOU em {Time.time - started:0}s — {Kills} abates", 9); Invoke(nameof(Reload), 9f); }
  public void GameOver() { Say("VOCÊ MORREU", 3); Invoke(nameof(Reload), 3f); }
  void Reload() => SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
  public static void TryCode(string c) { if (c == "0315") { I.SafeOpen = true; PadOpen = false; var pc = FindObjectOfType<PlayerController>(); pc.HasExitKey = true; I.Say("O cofre abre: a Chave da Saída."); I.Checkpoint("exitkey"); } else I.Say("Combinação errada.", 1.5f); }
  void OnGUI() {
   var st = new GUIStyle(GUI.skin.label) { fontSize = 18, wordWrap = true }; st.normal.textColor = new Color(.95f, .9f, .8f);
   if (p) GUI.Label(new Rect(16, 12, 520, 30), $"Vida {p.Health:0}   🔫 {p.Ammo}/{p.Reserve}   🌿 {p.Herbs}   💊 {p.Pills}   {(p.Reloading ? "RECARREGANDO…" : "")}", st);
   var r = p ? MapData.RoomAt(MapData.Tile(p.transform.position)) : -1;
   if (r >= 0) { var big = new GUIStyle(st) { fontSize = 22, alignment = TextAnchor.UpperCenter }; GUI.Label(new Rect(0, 12, Screen.width, 34), MapData.Rooms[r].Name.ToUpper(), big); }
   if (msgT > 0) GUI.Label(new Rect(Screen.width / 2 - 300, Screen.height - 120, 600, 80), msg, new GUIStyle(st) { alignment = TextAnchor.MiddleCenter });
   if (DocOpen != null && DocText.TryGetValue(DocOpen, out var d)) { GUI.Box(new Rect(Screen.width / 2 - 260, 80, 520, 300), d[0]); GUI.Label(new Rect(Screen.width / 2 - 240, 120, 480, 200), d[1], st);
    if (GUI.Button(new Rect(Screen.width / 2 - 60, 330, 120, 36), "FECHAR")) DocOpen = null; }
   if (PadOpen) { GUI.Box(new Rect(Screen.width / 2 - 130, 100, 260, 330), "COFRE  " + (code + "____").Substring(0, 4));
    string[] k = { "1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK" };
    for (int i = 0; i < 12; i++) if (GUI.Button(new Rect(Screen.width / 2 - 115 + (i % 3) * 78, 135 + (i / 3) * 66, 70, 58), k[i])) {
      if (k[i] == "⌫") code = code.Length > 0 ? code.Substring(0, code.Length - 1) : ""; else if (k[i] == "OK") { TryCode(code); code = ""; } else if (code.Length < 4) code += k[i]; } } }
 }
}
