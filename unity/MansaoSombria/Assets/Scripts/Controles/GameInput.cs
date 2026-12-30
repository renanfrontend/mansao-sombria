using UnityEngine;
namespace MansaoSombria {
 /// Entrada única do jogo: soma teclado/mouse com o estado publicado por TouchControls.
 /// Com o touch ativo o mouse é ignorado, porque o Unity simula cliques a partir dos toques.
 public static class GameInput {
  const float MouseSensX = 2.2f, MouseSensY = 2f, RunThreshold = .92f;

  static bool Mouse => !TouchControls.Active;
  static bool Tap(TouchAction a) => TouchControls.Down(a);

  public static Vector2 Move { get {
   var keys = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
   return Vector2.ClampMagnitude(keys + TouchControls.Stick, 1f); } }
  /// Giro da câmera em graus neste frame (x = yaw, y = pitch para cima).
  public static Vector2 Look => Mouse
   ? new Vector2(Input.GetAxis("Mouse X") * MouseSensX, Input.GetAxis("Mouse Y") * MouseSensY)
   : TouchControls.Look;

  /// Correr no touch: empurrar o joystick até a borda, como na web.
  public static bool Run => Input.GetKey(KeyCode.LeftShift) || TouchControls.Stick.magnitude > RunThreshold;
  public static bool Aim => (Mouse && Input.GetMouseButton(1)) || TouchControls.Held(TouchAction.Fire);
  public static bool Fire => Input.GetKeyDown(KeyCode.Space) || (Mouse && Input.GetMouseButtonDown(0)) || Tap(TouchAction.Fire);
  public static bool Use => Input.GetKeyDown(KeyCode.E) || Tap(TouchAction.Use);
  public static bool Light => Input.GetKeyDown(KeyCode.F) || Tap(TouchAction.Light);
  public static bool Bag => Input.GetKeyDown(KeyCode.I) || Tap(TouchAction.Bag);
  public static bool Reload => Input.GetKeyDown(KeyCode.R) || Tap(TouchAction.Reload);
  public static bool Sneak => Input.GetKeyDown(KeyCode.C) || Input.GetKeyDown(KeyCode.LeftControl) || Tap(TouchAction.Sneak);
  public static bool Camera => Input.GetKeyDown(KeyCode.V) || Tap(TouchAction.Camera);
  public static bool Menu => Input.GetKeyDown(KeyCode.Escape) || Input.GetKeyDown(KeyCode.Tab) || Tap(TouchAction.Menu);
  public static bool Heal => Input.GetKeyDown(KeyCode.H);
  public static bool QuickTurn => Input.GetKeyDown(KeyCode.Q);

  /// Um "toque" do quick-time do agarrão: E, Espaço, clique ou qualquer dedo novo na tela.
  public static bool Struggle => Input.GetKeyDown(KeyCode.E) || Input.GetKeyDown(KeyCode.Space)
   || (Mouse && Input.GetMouseButtonDown(0)) || TouchControls.AnyBegan;

  public static void Vibrate() {
#if (UNITY_ANDROID || UNITY_IOS) && !UNITY_EDITOR
   Handheld.Vibrate();
#endif
  }
 }
}
