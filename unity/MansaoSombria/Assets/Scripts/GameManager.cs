using System.Collections.Generic;
using UnityEngine;
using UnityEngine.SceneManagement;
namespace MansaoSombria {
 /// Estado global, dificuldade (ScriptableObject), capítulos e checkpoints em PlayerPrefs
 /// (mesmas chaves da web: "mansao-sombria-save", "ms-cap-&lt;checkpoint&gt;", "ms-dif"),
 /// eventos da Sobrevivência v3, finais A/B/C, avisos, barra do chefe/mini-chefe,
 /// leitor de documentos e cofre (IMGUI). Esc/Tab abre dificuldade + capítulos.
 public class GameManager : MonoBehaviour {
  public static GameManager I;
  [Tooltip("Assets de dificuldade (Mansão Sombria → Criar assets de dificuldade). Vazio = presets da web.")]
  public DifficultySettings[] DifficultyAssets;
  public bool PowerOn, SafeOpen, BronzeOpen, SilverOpen, ExitOpen; public int Kills, Shots;
  public bool EvDog1, EvDog2, EvBoss, EvBossHint, EvSleepHint, EvButcherDown; // EV da web
  public readonly HashSet<string> Docs = new HashSet<string>();
  public static string DocOpen; public static bool PadOpen, MenuOpen, BagOpen;
  /// Alguma tela aberta: jogo pausado (SlowMotion) e controles bloqueados.
  public static bool UiOpen => DocOpen != null || PadOpen || MenuOpen || BagOpen;
  /// Segundos jogados, somados entre checkpoints (ampulheta do HUD).
  public float PlayTime { get; private set; }
  static string code = "";
  public const string SaveKey = "mansao-sombria-save", ChapterPrefix = "ms-cap-";
  /// Capítulos desbloqueados por checkpoint (CAPS da web).
  public static readonly string[][] Chapters = {
   new[] { "inicio", "Cap. 1 — A Chegada" }, new[] { "bronze", "Cap. 2 — A Chave de Bronze" },
   new[] { "generator", "Cap. 3 — A Casa Acorda" }, new[] { "silver", "Cap. 4 — A Ala de Prata" },
   new[] { "exitkey", "Cap. 5 — O Cofre" }, new[] { "door", "Cap. 6 — O Patriarca" } };
  string msg = ""; float msgT; bool ended; PlayerController p;
  public static readonly Dictionary<string,string[]> DocText = new Dictionary<string,string[]>{
   {"note",new[]{"Bilhete rasgado","“A chave de bronze está no quarto oeste. O fusível, na biblioteca.” — R."}},
   {"d1",new[]{"Diário de Rafael — pág. 1","Dia 1. Ouço passos no corredor norte. Quando o gerador liga, algo responde lá embaixo. Escondi o fusível na biblioteca."}},
   {"d2",new[]{"Diário de Rafael — pág. 2","Dia 2. Eles dormem no escuro — passe agachado, em silêncio. E cuidado: o Açougueiro guarda esta Sala de Jantar; quem lê isto, ele fareja. Tranquei a chave da saída no cofre do escritório: a combinação é a hora em que o relógio do corredor parou."}},
   {"d3",new[]{"Diário de Rafael — pág. 3","Dia 3. O círculo do porão não é decoração. Não religue o gerador. E se religou... corra."}},
   {"carta",new[]{"Carta do patriarca (1923)","O pacto foi selado sob o porão. Nunca, jamais, acendam todas as luzes ao mesmo tempo. — A. V."}},
   {"jornal",new[]{"Recorte de jornal (1987)","Família desaparece em mansão da serra. Gerador desligado, portas trancadas por dentro."}}};
  [System.Serializable] class Save {
   public string cp, dif; public bool power, safe, bronze, silver, exit, kb, ks, ke, fuse;
   public bool evDog1, evDog2, evBoss, evButcherDown;
   public int kills, shots, ammo, reserve, herbs, pills; public float hp, x, z, time; public string[] docs; }
  public static bool DoorOpen(char c) => I != null && (c == 'D' ? I.BronzeOpen : c == 'S' ? I.SilverOpen : I.ExitOpen);
  void Awake() { I = this; DocOpen = null; PadOpen = MenuOpen = BagOpen = false; code = ""; }
  public void Say(string m, float s = 3.4f) { msg = m; msgT = s; }
  public string Ending() => Docs.IsSupersetOf(new[] { "d1", "d2", "d3", "carta" }) ? "B" : Shots == 0 ? "C" : "A";
  public void SetPower(bool on) { PowerOn = on;
   foreach (var l in FindObjectsOfType<Light>()) if (l.name == "Chandelier") l.enabled = on;
   Say("As luzes acendem — e algo acorda nos corredores...", 4.8f);
   MapData.MakeNoise(p ? p.transform.position : Vector3.zero, 60); } // hearNoise(60) da web: acorda adormecidos
  Save Snapshot(string id) => new Save { cp = id, dif = Difficulty.Id, power = PowerOn, safe = SafeOpen,
   bronze = BronzeOpen, silver = SilverOpen, exit = ExitOpen, kills = Kills, shots = Shots, time = PlayTime,
   hp = p.Health, x = p.transform.position.x, z = p.transform.position.z,
   ammo = p.Ammo, reserve = p.Reserve, herbs = p.Herbs, pills = p.Pills,
   kb = p.HasBronze, ks = p.HasSilver, ke = p.HasExitKey, fuse = p.HasFuse,
   evDog1 = EvDog1, evDog2 = EvDog2, evBoss = EvBoss, evButcherDown = EvButcherDown,
   docs = new List<string>(Docs).ToArray() };
  public void Checkpoint(string id) {
   if (!p) p = FindObjectOfType<PlayerController>(); if (!p) return;
   string json = JsonUtility.ToJson(Snapshot(id));
   PlayerPrefs.SetString(SaveKey, json);
   if (!string.IsNullOrEmpty(id)) PlayerPrefs.SetString(ChapterPrefix + id, json); // desbloqueia o capítulo
   PlayerPrefs.Save(); Say("Checkpoint salvo"); }
  public void LoadCheckpoint(PlayerController pc) {
   p = pc;
   if (!PlayerPrefs.HasKey(SaveKey)) { Say("Dificuldade: " + Difficulty.Current.DisplayName, 1.8f); return; }
   var s = JsonUtility.FromJson<Save>(PlayerPrefs.GetString(SaveKey)); if (s == null) return;
   if (!string.IsNullOrEmpty(s.dif)) Difficulty.Set(s.dif);
   PowerOn = s.power; SafeOpen = s.safe; BronzeOpen = s.bronze; SilverOpen = s.silver; ExitOpen = s.exit;
   Kills = s.kills; Shots = s.shots; PlayTime = s.time;
   EvDog1 = s.evDog1; EvDog2 = s.evDog2; EvBoss = s.evBoss; EvButcherDown = s.evButcherDown;
   pc.Health = s.hp > 0 ? s.hp : 100; pc.Ammo = s.ammo; pc.Reserve = s.reserve;
   pc.Herbs = s.herbs; pc.Pills = s.pills;
   pc.HasBronze = s.kb; pc.HasSilver = s.ks; pc.HasExitKey = s.ke; pc.HasFuse = s.fuse;
   if (s.docs != null) foreach (var d in s.docs) Docs.Add(d);
   var cc = pc.GetComponent<CharacterController>(); cc.enabled = false;
   pc.transform.position = new Vector3(s.x, .1f, s.z); cc.enabled = true;
   if (PowerOn) SetPower(true); Interactable.Restore(); Say("Checkpoint carregado."); }
  /// Capítulo: restaura o save daquele checkpoint (na dificuldade escolhida) e recarrega a cena.
  public void LoadChapter(string id) {
   MenuOpen = false;
   if (id == "inicio") PlayerPrefs.DeleteKey(SaveKey);
   else {
    string json = PlayerPrefs.GetString(ChapterPrefix + id, "");
    if (string.IsNullOrEmpty(json)) return;
    var s = JsonUtility.FromJson<Save>(json); s.dif = Difficulty.Id; // usa a dificuldade escolhida (web)
    PlayerPrefs.SetString(SaveKey, JsonUtility.ToJson(s)); }
   PlayerPrefs.Save(); Reload(); }
  void Update() {
   msgT -= Time.unscaledDeltaTime; if (!p) p = FindObjectOfType<PlayerController>();
   if (GameInput.Menu) { if (BagOpen) BagOpen = false; else MenuOpen = !MenuOpen; }
   else if (GameInput.Bag && (BagOpen || (!UiOpen && !ended && p && p.Health > 0 && p.Grabbed <= 0))) BagOpen = !BagOpen;
   if (!UiOpen && !ended && p && p.Health > 0) PlayTime += Mathf.Min(Time.unscaledDeltaTime, .1f);
   // Fuga só com o Patriarca morto (web: escape bloqueado enquanto BOSS vive).
   if (!ended && ExitOpen && p && p.transform.position.x > MapData.W2(36.6f, 0).x
    && !(EnemyAI.Boss && !EnemyAI.Boss.Dead)) Win(); }
  public void Win() { ended = true; PlayerPrefs.DeleteKey(SaveKey); string e = Ending();
   Say(e == "B" ? "FINAL VERDADEIRO — O Pacto Desfeito" : e == "C" ? "FINAL FANTASMA — Sem deixar rastros"
    : $"VOCÊ ESCAPOU em {PlayTime:0}s — {Kills} abates", 9); Invoke(nameof(Reload), 9f); }
  public void GameOver() { Say("VOCÊ MORREU", 3); Invoke(nameof(Reload), 3f); }
  void Reload() => SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
  public static void TryCode(string c) {
   if (c == "0315") { I.SafeOpen = true; PadOpen = false;
    var pc = FindObjectOfType<PlayerController>(); pc.HasExitKey = true;
    I.Say("O cofre abre: a Chave da Saída."); I.Checkpoint("exitkey"); }
   else I.Say("Combinação errada.", 1.5f); }
  void BossBar(EnemyAI e, string name, float y) {
   if (!e || e.Dead) return;
   float w = Mathf.Min(Ui.W * .5f, 420f), x = (Ui.W - w) / 2f;
   var st = new GUIStyle(GUI.skin.label) { fontSize = 13, alignment = TextAnchor.MiddleCenter };
   st.normal.textColor = new Color(.9f, .84f, .72f);
   GUI.Label(new Rect(x, y, w, 20), e.Stunned ? name + " — ATORDOADO" : name, st);
   GUI.Box(new Rect(x, y + 20, w, 10), GUIContent.none);
   var old = GUI.color; GUI.color = new Color(.83f, .18f, .18f);
   GUI.Box(new Rect(x + 1, y + 21, (w - 2) * Mathf.Clamp01((float)e.Health / e.MaxHealth), 8), GUIContent.none);
   GUI.color = old; }
  void OnGUI() { Ui.Begin(); DrawScreens(); Ui.End(); }
  void DrawScreens() {
   var st = new GUIStyle(GUI.skin.label) { fontSize = 18, wordWrap = true };
   st.normal.textColor = new Color(.95f, .9f, .8f);
   var r = p ? MapData.RoomAt(MapData.Tile(p.transform.position)) : -1;
   if (r >= 0) { var big = new GUIStyle(st) { fontSize = 20, font = Ui.Serif, alignment = TextAnchor.UpperCenter };
    GUI.Label(new Rect(0, 12, Ui.W, 34), MapData.Rooms[r].Name.ToUpper(), big); }
   BossBar(EnemyAI.Boss, "O PATRIARCA", 64f);
   BossBar(EnemyAI.Butcher, "O AÇOUGUEIRO", EnemyAI.Boss && !EnemyAI.Boss.Dead ? 104f : 64f);
   if (msgT > 0 && !MenuOpen) GUI.Label(new Rect(Ui.W / 2 - 300, Ui.H - 120, 600, 80), msg,
    new GUIStyle(st) { alignment = TextAnchor.MiddleCenter });
   if (DocOpen != null && DocText.TryGetValue(DocOpen, out var d)) {
    GUI.Box(new Rect(Ui.W / 2 - 260, 80, 520, 300), d[0]);
    GUI.Label(new Rect(Ui.W / 2 - 240, 120, 480, 200), d[1], st);
    if (GUI.Button(new Rect(Ui.W / 2 - 60, 330, 120, 36), "FECHAR")) {
     string closed = DocOpen; DocOpen = null;
     // Diário 2 lido na Sala de Jantar: o Açougueiro fareja quem leu.
     if (closed == "d2" && !EvButcherDown) FindObjectOfType<SurvivalDirector>()?.SpawnButcher(); } }
   if (PadOpen) { GUI.Box(new Rect(Ui.W / 2 - 130, 100, 260, 330), "COFRE  " + (code + "____").Substring(0, 4));
    string[] k = { "1", "2", "3", "4", "5", "6", "7", "8", "9", "<", "0", "OK" };
    for (int i = 0; i < 12; i++) if (GUI.Button(new Rect(Ui.W / 2 - 115 + (i % 3) * 78, 135 + (i / 3) * 66, 70, 58), k[i])) {
      if (k[i] == "<") code = code.Length > 0 ? code.Substring(0, code.Length - 1) : "";
      else if (k[i] == "OK") { TryCode(code); code = ""; }
      else if (code.Length < 4) code += k[i]; } }
   if (MenuOpen) {
    float w = 420f, x = (Ui.W - w) / 2f;
    GUI.Box(new Rect(x, 60, w, 470), "MANSÃO SOMBRIA");
    GUI.Label(new Rect(x + 20, 92, w - 40, 24), "DIFICULDADE (vale ao recarregar o capítulo)", st);
    var presets = Difficulty.Presets;
    for (int i = 0; i < presets.Length; i++) {
     var old = GUI.color; if (Difficulty.Id == presets[i].Id) GUI.color = new Color(1f, .75f, .6f);
     if (GUI.Button(new Rect(x + 20 + i * 96, 120, 90, 34), presets[i].DisplayName)) Difficulty.Set(presets[i].Id);
     GUI.color = old; }
    GUI.Label(new Rect(x + 20, 166, w - 40, 24), "CAPÍTULOS (desbloqueados por checkpoint)", st);
    for (int i = 0; i < Chapters.Length; i++) {
     string id = Chapters[i][0];
     bool unlocked = id == "inicio" || PlayerPrefs.HasKey(ChapterPrefix + id);
     GUI.enabled = unlocked;
     if (GUI.Button(new Rect(x + 20, 196 + i * 42, w - 40, 36), Chapters[i][1] + (unlocked ? "" : "  (bloqueado)")))
      LoadChapter(id);
     GUI.enabled = true; }
    if (GUI.Button(new Rect(x + 20, 456, 120, 36), "FECHAR")) MenuOpen = false;
    if (Application.CanStreamedLevelBeLoaded(NoirMenu.SceneName) && GUI.Button(new Rect(x + w - 140, 456, 120, 36), "MENU INICIAL")) SceneManager.LoadScene(NoirMenu.SceneName); } }
 }
}
