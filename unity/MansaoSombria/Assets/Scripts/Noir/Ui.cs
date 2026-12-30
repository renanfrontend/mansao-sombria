using UnityEngine;
namespace MansaoSombria {
 /// Base das telas em IMGUI: coordenadas virtuais que escalam com a resolução
 /// (altura de referência menor no celular = texto e botões maiores), paleta e estilos noir.
 public static class Ui {
  const float RefHeightDesktop = 720f, RefHeightTouch = 540f, MinWidth = 720f;
  public static readonly Color Ink = new Color(.035f, .028f, .022f), Paper = new Color(.90f, .83f, .66f),
   Sepia = new Color(.62f, .48f, .30f), Blood = new Color(.77f, .09f, .11f), Muted = new Color(.62f, .57f, .48f);

  public static float Scale => Mathf.Min(Screen.height / (TouchControls.Active || Application.isMobilePlatform
   ? RefHeightTouch : RefHeightDesktop), Screen.width / MinWidth);
  public static float W => Screen.width / Scale;
  public static float H => Screen.height / Scale;
  public static Rect Safe { get { var s = Screen.safeArea; float k = Scale;
   return new Rect(s.x / k, (Screen.height - s.yMax) / k, s.width / k, s.height / k); } }

  static Matrix4x4 previous = Matrix4x4.identity;
  public static void Begin() { previous = GUI.matrix; GUI.matrix = Matrix4x4.Scale(new Vector3(Scale, Scale, 1)); }
  public static void End() => GUI.matrix = previous;
  /// Tela em pixels (origem embaixo) → unidades virtuais (origem em cima).
  public static Vector2 FromScreen(Vector2 p) => new Vector2(p.x, Screen.height - p.y) / Scale;

  static Font serif;
  /// Serifada do sistema (Windows/macOS/Linux/Android); nenhuma fonte é distribuída com o jogo.
  public static Font Serif => serif ? serif : serif = Font.CreateDynamicFontFromOSFont(
   new[] { "Georgia", "Times New Roman", "Noto Serif", "DejaVu Serif", "Droid Serif", "serif" }, 32);

  public static GUIStyle Text(int size, TextAnchor anchor, Color color, bool useSerif = false) {
   var st = new GUIStyle(GUI.skin.label) { fontSize = size, alignment = anchor, wordWrap = true, richText = false };
   st.normal.textColor = st.hover.textColor = color; if (useSerif) st.font = Serif; return st; }
  /// Botão só de texto do menu noir: papel → vermelho sob o cursor.
  public static GUIStyle MenuItem(int size, bool selected) {
   var st = Text(size, TextAnchor.MiddleLeft, selected ? Blood : Paper, true);
   st.hover.background = st.normal.background = null; st.hover.textColor = st.active.textColor = Blood;
   st.wordWrap = false; return st; }

  public static void Draw(Rect r, Texture tex, Color c) { var old = GUI.color; GUI.color = c; GUI.DrawTexture(r, tex); GUI.color = old; }
  public static void Fill(Rect r, Color c) => Draw(r, Texture2D.whiteTexture, c);
  /// Desenha só a fatia vertical [from, to] da textura (0 = base, 1 = topo).
  public static void DrawSlice(Rect r, Texture tex, float from, float to, Color c) {
   if (to <= from) return; var old = GUI.color; GUI.color = c;
   GUI.DrawTextureWithTexCoords(new Rect(r.x, r.y + r.height * (1 - to), r.width, r.height * (to - from)), tex, new Rect(0, from, 1, to - from));
   GUI.color = old; }
  /// Painel de papel escuro com moldura dupla.
  public static void Panel(Rect r) {
   Fill(r, Sepia); Fill(Inset(r, 2), Ink); Fill(Inset(r, 7), new Color(Sepia.r, Sepia.g, Sepia.b, .45f)); Fill(Inset(r, 8), Ink); }
  public static Rect Inset(Rect r, float d) => new Rect(r.x + d, r.y + d, r.width - 2 * d, r.height - 2 * d);
 }
}
