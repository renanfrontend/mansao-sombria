using System.Collections;
using UnityEngine;
using UnityEngine.Networking;
using UnityEngine.SceneManagement;
namespace MansaoSombria {
 /// Menu principal em graphic novel (cena MainMenu): quadrinhos sépia, título serifado e
 /// Continuar / Novo Jogo / Dificuldade / Como Jogar / Créditos. Usa o mesmo save do GameManager.
 public class NoirMenu : MonoBehaviour {
  public const string SceneName = "MainMenu", GameScene = "Mansao";
  enum Page { Main, ConfirmNew, HowTo, Credits, Loading }
  struct Item { public string Label, Hint; public System.Action Run; }

  static readonly (string file, string caption)[] Panels = {
   ("cena1-estrada.jpg", "A estrada acabava ali. A chuva, não."),
   ("cena2-porta.jpg", "A porta estava aberta. Portas assim nunca são convite."),
   ("cena3-saguao.jpg", "Chamei por Rafael. A casa respondeu."),
   ("cena4-criatura.jpg", "Não era ele. Já não era ninguém.") };
  readonly Texture2D[] art = new Texture2D[Panels.Length];
  Page page; int selected; float shownAt; Vector2 scroll; string credits = "";

  void Start() { Time.timeScale = 1f; shownAt = Time.unscaledTime;
   var text = Resources.Load<TextAsset>("Creditos"); if (text) credits = text.text;
   StartCoroutine(LoadArt()); }
  void OnDestroy() { foreach (var t in art) if (t) Destroy(t); }

  IEnumerator LoadArt() {
   for (int i = 0; i < Panels.Length; i++) {
    using (var r = UnityWebRequestTexture.GetTexture(StreamingFiles.Url("Intro", Panels[i].file))) {
     yield return r.SendWebRequest();
     if (r.result != UnityWebRequest.Result.Success) continue; // sem a imagem fica o quadro com a legenda
     var tex = DownloadHandlerTexture.GetContent(r); var px = tex.GetPixels32();
     NoirTextures.ToSepia(px); tex.SetPixels32(px); tex.Apply(false, true); art[i] = tex; } } }

  static bool HasSave => PlayerPrefs.HasKey(GameManager.SaveKey);
  Item[] Items() {
   var start = new Item { Label = "Novo Jogo", Hint = "Comece uma nova noite na mansão.",
    Run = () => { if (HasSave) Open(Page.ConfirmNew); else NewGame(); } };
   var difficulty = new Item { Label = "Dificuldade: " + Difficulty.Current.DisplayName, Hint = "Muda dano, munição e agressividade dos inimigos.", Run = NextDifficulty };
   var howTo = new Item { Label = "Como Jogar", Hint = "Controles de celular e de PC.", Run = () => Open(Page.HowTo) };
   var about = new Item { Label = "Créditos", Hint = "Autores dos modelos 3D e licenças.", Run = () => Open(Page.Credits) };
   var resume = new Item { Label = "Continuar", Hint = "Retome a noite do último checkpoint.", Run = Load };
   return HasSave ? new[] { resume, start, difficulty, howTo, about } : new[] { start, difficulty, howTo, about }; }

  void Update() {
   if (page != Page.Main) { if (page != Page.Loading && Input.GetKeyDown(KeyCode.Escape)) Open(Page.Main); return; }
   var items = Items(); selected = Mathf.Clamp(selected, 0, items.Length - 1);
   if (Input.GetKeyDown(KeyCode.DownArrow) || Input.GetKeyDown(KeyCode.S)) selected = (selected + 1) % items.Length;
   if (Input.GetKeyDown(KeyCode.UpArrow) || Input.GetKeyDown(KeyCode.W)) selected = (selected + items.Length - 1) % items.Length;
   if (Input.GetKeyDown(KeyCode.Return)) items[selected].Run(); }

  void Open(Page p) { page = p; scroll = Vector2.zero; }
  static void NextDifficulty() { var all = Difficulty.Presets; int i = System.Array.FindIndex(all, d => d.Id == Difficulty.Id);
   Difficulty.Set(all[(i + 1) % all.Length].Id); }
  void NewGame() { PlayerPrefs.DeleteKey(GameManager.SaveKey); PlayerPrefs.Save(); Load(); } // capítulos continuam desbloqueados
  void Load() { page = Page.Loading; SceneManager.LoadSceneAsync(GameScene); }

  void OnGUI() {
   Ui.Begin(); Ui.Fill(new Rect(0, 0, Ui.W, Ui.H), Ui.Ink);
   var s = Ui.Safe; float left = Mathf.Clamp(s.width * .38f, 280f, 420f);
   DrawPanels(new Rect(s.xMin + left + 24, s.yMin + 18, s.width - left - 42, s.height - 36));
   Ui.Draw(new Rect(0, 0, Ui.W, Ui.H), NoirTextures.Vignette, new Color(1, 1, 1, .8f));
   DrawColumn(new Rect(s.xMin + 30, s.yMin + 24, left - 20, s.height - 48));
   if (page == Page.HowTo) Sheet("Como Jogar", HowToText);
   else if (page == Page.Credits) Sheet("Créditos", credits);
   else if (page == Page.ConfirmNew) Confirm();
   Ui.End(); }

  /// Quatro quadros assimétricos, como uma página de graphic novel; surgem um a um.
  void DrawPanels(Rect a) {
   const float G = 10; float top = a.height * .54f, w1 = a.width * .60f, w2 = a.width * .42f;
   Panel(0, new Rect(a.x, a.y, w1 - G, top - G)); Panel(1, new Rect(a.x + w1, a.y, a.width - w1, top - G));
   Panel(2, new Rect(a.x, a.y + top, w2 - G, a.height - top)); Panel(3, new Rect(a.x + w2, a.y + top, a.width - w2, a.height - top)); }
  void Panel(int i, Rect r) {
   float k = Mathf.Clamp01((Time.unscaledTime - shownAt - i * .28f) / .5f); if (k <= 0) return;
   Ui.Fill(r, new Color(Ui.Paper.r, Ui.Paper.g, Ui.Paper.b, k)); var inner = Ui.Inset(r, 4);
   Ui.Fill(inner, new Color(.16f, .12f, .08f, k));
   if (art[i]) { var old = GUI.color; GUI.color = new Color(1, 1, 1, k); GUI.DrawTexture(inner, art[i], ScaleMode.ScaleAndCrop); GUI.color = old; }
   var st = Ui.Text(13, TextAnchor.MiddleLeft, new Color(.07f, .05f, .04f, k), true); st.fontStyle = FontStyle.Italic;
   float w = Mathf.Min(inner.width - 16, 230), h = st.CalcHeight(new GUIContent(Panels[i].caption), w - 16) + 10;
   var cap = new Rect(i % 2 == 0 ? inner.x + 8 : inner.xMax - w - 8, inner.yMax - h - 8, w, h);
   Ui.Fill(new Rect(cap.x + 3, cap.y + 3, cap.width, cap.height), new Color(0, 0, 0, .8f * k));
   Ui.Fill(cap, new Color(Ui.Paper.r, Ui.Paper.g, Ui.Paper.b, k));
   GUI.Label(new Rect(cap.x + 8, cap.y, cap.width - 16, cap.height), Panels[i].caption, st); }

  void DrawColumn(Rect c) {
   GUI.Label(new Rect(c.x, c.y, c.width, 66), "MANSÃO", Ui.Text(56, TextAnchor.MiddleLeft, Ui.Paper, true));
   GUI.Label(new Rect(c.x, c.y + 54, c.width, 66), "SOMBRIA", Ui.Text(56, TextAnchor.MiddleLeft, Ui.Blood, true));
   Ui.Fill(new Rect(c.x + 3, c.y + 126, 210, 1.5f), Ui.Sepia);
   GUI.Label(new Rect(c.x + 3, c.y + 130, c.width, 24), "SURVIVAL HORROR", Ui.Text(13, TextAnchor.MiddleLeft, Ui.Muted));
   if (page == Page.Loading) { GUI.Label(new Rect(c.x + 3, c.y + 176, c.width, 40), "A porta range...", Ui.Text(24, TextAnchor.MiddleLeft, Ui.Paper, true)); return; }
   var items = Items(); GUI.enabled = page == Page.Main;
   for (int i = 0; i < items.Length; i++) { var r = new Rect(c.x + 3, c.y + 172 + i * 48, c.width - 6, 46);
    if (Event.current.type == EventType.Repaint && !TouchControls.Active && r.Contains(Event.current.mousePosition) && Input.GetAxisRaw("Mouse X") != 0) selected = i;
    if (GUI.Button(r, items[i].Label, Ui.MenuItem(i == 0 ? 30 : 23, i == selected))) { selected = i; items[i].Run(); break; } }
   GUI.enabled = true; items = Items();
   var hint = Ui.Text(14, TextAnchor.LowerLeft, Ui.Muted, true); hint.fontStyle = FontStyle.Italic;
   GUI.Label(new Rect(c.x + 3, c.yMax - 44, c.width, 44), items[Mathf.Clamp(selected, 0, items.Length - 1)].Hint, hint); }

  void Sheet(string title, string body) {
   var r = new Rect((Ui.W - 660) / 2f, 40, 660, Ui.H - 80); Ui.Fill(new Rect(0, 0, Ui.W, Ui.H), new Color(0, 0, 0, .7f)); Ui.Panel(r);
   GUI.Label(new Rect(r.x + 28, r.y + 16, 500, 40), title, Ui.Text(28, TextAnchor.MiddleLeft, Ui.Paper, true));
   var st = Ui.Text(16, TextAnchor.UpperLeft, Ui.Paper); var view = new Rect(r.x + 28, r.y + 64, r.width - 56, r.height - 136);
   float h = st.CalcHeight(new GUIContent(body), view.width - 24);
   DragScroll(view, h); scroll = GUI.BeginScrollView(view, scroll, new Rect(0, 0, view.width - 24, h));
   GUI.Label(new Rect(0, 0, view.width - 24, h), body, st); GUI.EndScrollView();
   if (GUI.Button(new Rect(r.center.x - 80, r.yMax - 60, 160, 42), "VOLTAR")) Open(Page.Main); }
  /// Arrastar com o dedo rola o texto (a barra do IMGUI é fina demais para toque).
  void DragScroll(Rect view, float height) { var e = Event.current;
   if (e.type != EventType.MouseDrag || !view.Contains(e.mousePosition) || e.mousePosition.x > view.xMax - 20) return;
   scroll.y = Mathf.Clamp(scroll.y - e.delta.y, 0, Mathf.Max(0, height - view.height)); e.Use(); }

  void Confirm() {
   var r = new Rect((Ui.W - 460) / 2f, (Ui.H - 200) / 2f, 460, 200); Ui.Fill(new Rect(0, 0, Ui.W, Ui.H), new Color(0, 0, 0, .7f)); Ui.Panel(r);
   GUI.Label(new Rect(r.x + 28, r.y + 24, r.width - 56, 90), "Começar de novo apaga o checkpoint atual. Os capítulos já desbloqueados continuam no menu do jogo.",
    Ui.Text(17, TextAnchor.MiddleCenter, Ui.Paper, true));
   if (GUI.Button(new Rect(r.x + 40, r.yMax - 66, 180, 44), "COMEÇAR")) NewGame();
   if (GUI.Button(new Rect(r.xMax - 220, r.yMax - 66, 180, 44), "VOLTAR")) Open(Page.Main); }

  const string HowToText =
   "CELULAR\nJoystick anda; empurre até a borda para correr. Arraste a tela para olhar.\n"
   + "ATIRAR mira e dispara. PEGAR/USAR abre portas e recolhe itens. MOCHILA usa ervas e analgésicos.\n\n"
   + "PC\nWASD anda, Shift corre, mouse olha, C ou Ctrl agacha.\nBotão direito mira, clique ou Espaço atira, R recarrega.\n"
   + "E usa, F lanterna, I mochila, H cura rápida, V câmera, Q meia-volta, Esc menu.\n\n"
   + "SOBREVIVA\nAgache perto dos corpos no chão: alguns só dormem.\nAgarrado? Aperte E ou toque a tela várias vezes, rápido.\n"
   + "Atire na cabeça e poupe munição. Os diários guardam a combinação do cofre.";
 }
}
