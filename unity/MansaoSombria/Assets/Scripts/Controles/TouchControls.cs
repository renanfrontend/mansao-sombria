using System.Collections.Generic;
using UnityEngine;
namespace MansaoSombria {
 public enum TouchAction { Fire, Use, Light, Bag, Reload, Sneak, Camera, Menu }

 /// Joystick virtual, arrasto para olhar e botões na tela (mesmo desenho da web).
 /// Roda antes dos demais scripts para que os toques valham no mesmo frame.
 /// Lê Input.touches direto: GUI.Button do IMGUI só atende um dedo por vez.
 [DefaultExecutionOrder(-100)]
 public class TouchControls : MonoBehaviour {
  const float LookDegreesPerUnit = .26f, StickRange = 52f, StickGrab = 1.5f;
  const int ActionCount = 8;

  struct Button { public TouchAction Action; public string Label; public Rect Area; }

  /// Ligado no celular ou assim que a tela recebe um toque (notebook com touch, Device Simulator).
  public static bool Active { get; private set; }
  public static Vector2 Stick { get; private set; }
  public static Vector2 Look { get; private set; }
  public static bool AnyBegan { get; private set; }

  static readonly bool[] down = new bool[ActionCount], held = new bool[ActionCount];
  public static bool Down(TouchAction a) => down[(int)a];
  public static bool Held(TouchAction a) => held[(int)a];

  readonly List<Button> buttons = new List<Button>();
  readonly Dictionary<int, TouchAction> fingers = new Dictionary<int, TouchAction>();
  Rect joystick; int stickFinger = -1, lookFinger = -1; GUIStyle label;

  void Awake() { ResetState(); Active = Application.isMobilePlatform; }
  void OnDisable() => ResetState();
  void OnApplicationFocus(bool focused) { if (!focused) ReleaseFingers(); }

  static void ResetState() {
   Stick = Look = Vector2.zero; AnyBegan = false;
   System.Array.Clear(down, 0, ActionCount); System.Array.Clear(held, 0, ActionCount); }
  void ReleaseFingers() { fingers.Clear(); stickFinger = lookFinger = -1; ResetState(); }

  void Update() {
   System.Array.Clear(down, 0, ActionCount); Look = Vector2.zero; AnyBegan = false;
   if (Input.touchCount > 0) Active = true;
   if (!Active) return;
   if (GameManager.UiOpen || Input.touchCount == 0) { ReleaseFingers(); return; }
   Layout();
   for (int i = 0; i < Input.touchCount; i++) Handle(Input.GetTouch(i)); }

  void Handle(Touch t) {
   var at = Ui.FromScreen(t.position);
   switch (t.phase) {
    case TouchPhase.Began: Begin(t.fingerId, at); break;
    case TouchPhase.Moved:
    case TouchPhase.Stationary: Drag(t, at); break;
    default: End(t.fingerId); break; } }

  void Begin(int finger, Vector2 at) {
   AnyBegan = true;
   foreach (var b in buttons) if (Vector2.Distance(at, b.Area.center) <= b.Area.width * .58f) {
    fingers[finger] = b.Action; down[(int)b.Action] = held[(int)b.Action] = true; return; }
   if (stickFinger < 0 && Vector2.Distance(at, joystick.center) <= joystick.width / 2f * StickGrab) {
    stickFinger = finger; MoveStick(at); return; }
   if (lookFinger < 0) lookFinger = finger; }

  void Drag(Touch t, Vector2 at) {
   if (t.fingerId == stickFinger) MoveStick(at);
   else if (t.fingerId == lookFinger) Look += t.deltaPosition / Ui.Scale * LookDegreesPerUnit; }

  void End(int finger) {
   if (finger == stickFinger) { stickFinger = -1; Stick = Vector2.zero; }
   if (finger == lookFinger) lookFinger = -1;
   if (!fingers.TryGetValue(finger, out var action)) return;
   fingers.Remove(finger); held[(int)action] = fingers.ContainsValue(action); }

  void MoveStick(Vector2 at) {
   var v = Vector2.ClampMagnitude((at - joystick.center) / StickRange, 1f);
   Stick = new Vector2(v.x, -v.y); } // GUI cresce para baixo; o jogo, para cima

  /// Posições em unidades virtuais, dentro da área segura (recorte da câmera do celular).
  void Layout() {
   var s = Ui.Safe; buttons.Clear();
   joystick = new Rect(s.xMin + 22, s.yMax - 172, 150, 150);
   Add(TouchAction.Fire, "ATIRAR", s.xMax - 120, s.yMax - 120, 104);
   Add(TouchAction.Use, "PEGAR\nUSAR", s.xMax - 108, s.yMax - 218, 80);
   Add(TouchAction.Reload, "RECARR.", s.xMax - 206, s.yMax - 94, 70);
   Add(TouchAction.Sneak, "AGACHAR", s.xMax - 200, s.yMax - 180, 70);
   Add(TouchAction.Menu, "MENU", s.xMax - 72, s.yMin + 12, 58);
   Add(TouchAction.Bag, "MOCHILA", s.xMax - 142, s.yMin + 12, 62);
   Add(TouchAction.Light, "LANTERNA", s.xMax - 216, s.yMin + 12, 62);
   Add(TouchAction.Camera, "CÂMERA", s.xMax - 290, s.yMin + 12, 62); }
  void Add(TouchAction a, string text, float x, float y, float size) =>
   buttons.Add(new Button { Action = a, Label = text, Area = new Rect(x, y, size, size) });

  void OnGUI() {
   if (!Active || GameManager.UiOpen || Event.current.type != EventType.Repaint) return;
   Ui.Begin(); Layout();
   if (label == null) { label = Ui.Text(11, TextAnchor.MiddleCenter, new Color(1, 1, 1, .92f)); label.fontStyle = FontStyle.Bold; }
   Disc(joystick, new Color(.05f, .05f, .07f, .38f));
   var knob = joystick.center + new Vector2(Stick.x, -Stick.y) * StickRange;
   Disc(new Rect(knob.x - 32, knob.y - 32, 64, 64), new Color(1, 1, 1, .26f));
   foreach (var b in buttons) {
    var c = b.Action == TouchAction.Fire ? new Color(.55f, .09f, .09f, .55f) : new Color(.06f, .06f, .08f, .5f);
    if (Held(b.Action)) c = new Color(.75f, .16f, .16f, .75f);
    Disc(b.Area, c); GUI.Label(b.Area, b.Label, label); }
   Ui.End(); }
  static void Disc(Rect r, Color c) { Ui.Draw(r, NoirTextures.Ring, new Color(1, 1, 1, .5f)); Ui.Draw(r, NoirTextures.Disc, c); }
 }
}
