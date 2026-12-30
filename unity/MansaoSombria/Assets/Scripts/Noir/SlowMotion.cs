using UnityEngine;
namespace MansaoSombria {
 /// Único dono de Time.timeScale: câmera lenta sépia (abate, fuga do agarrão, morte)
 /// e pausa enquanto documento, cofre, mochila ou menu estão abertos (como na web).
 public class SlowMotion : MonoBehaviour {
  const float FadeIn = 9f, FadeOut = 3.5f;
  public static SlowMotion I { get; private set; }
  /// 0 = tempo normal, 1 = sépia pleno.
  public float Intensity { get; private set; }
  float remaining, scale = 1f;

  void Awake() => I = this;
  void OnDestroy() { if (I != this) return; I = null; Time.timeScale = 1f; }

  /// Duração em segundos reais. Pedidos simultâneos ficam com o mais forte e o mais longo.
  public static void Play(float seconds, float timeScale) {
   if (!I) return;
   I.scale = I.remaining > 0 ? Mathf.Min(I.scale, timeScale) : timeScale;
   I.remaining = Mathf.Max(I.remaining, seconds); }
  public static void Kill(bool boss) => Play(boss ? 2.2f : .9f, boss ? .25f : .4f);
  public static void Escape() => Play(1f, .4f);
  public static void Death() => Play(2.4f, .3f);

  void Update() {
   if (DoorTransition.I && DoorTransition.I.Busy) return; // a transição de porta congela o tempo sozinha
   if (GameManager.UiOpen) { Time.timeScale = 0f; return; }
   float dt = Mathf.Min(Time.unscaledDeltaTime, .1f); remaining -= dt;
   bool on = remaining > 0;
   Intensity = Mathf.MoveTowards(Intensity, on ? 1 : 0, dt * (on ? FadeIn : FadeOut));
   Time.timeScale = Mathf.Lerp(1f, scale, Intensity); }
 }
}
