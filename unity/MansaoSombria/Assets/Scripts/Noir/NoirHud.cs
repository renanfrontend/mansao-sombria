using UnityEngine;
namespace MansaoSombria {
 /// HUD noir: silhueta que enche de vermelho conforme o dano, ampulheta com o tempo de jogo,
 /// munição/curas e o aviso do quick-time do agarrão.
 public class NoirHud : MonoBehaviour {
  const float SandCycle = 60f; // a ampulheta vira a cada minuto
  PlayerController player; float shownDamage;
  GUIStyle clock, ammo, small, prompt;

  void Update() {
   if (!player) player = FindObjectOfType<PlayerController>(); if (!player) return;
   shownDamage = Mathf.MoveTowards(shownDamage, 1f - Mathf.Clamp01(player.Health / 100f), Time.unscaledDeltaTime * .8f); }

  void OnGUI() {
   if (!player || Event.current.type != EventType.Repaint) return;
   Ui.Begin(); Styles(); var s = Ui.Safe;
   Silhouette(new Rect(s.xMin + 16, s.yMin + 12, 44, 97));
   Hourglass(new Rect(s.xMin + 72, s.yMin + 14, 30, 45), GameManager.I ? GameManager.I.PlayTime : 0f);
   GUI.Label(new Rect(s.xMin + 108, s.yMin + 14, 110, 45), player.Reloading ? "recarregando" : $"{player.Ammo} | {player.Reserve}",
    player.Reloading ? small : ammo);
   GUI.Label(new Rect(s.xMin + 72, s.yMin + 60, 110, 22), Clock(GameManager.I ? GameManager.I.PlayTime : 0f), clock);
   GUI.Label(new Rect(s.xMin + 72, s.yMin + 82, 260, 22),
    $"Ervas {player.Herbs}   Analg. {player.Pills}{(player.Sneak ? "   em silêncio" : "")}", small);
   if (ZombieGrab.Current) GrabPrompt(ZombieGrab.Current.Progress, ZombieGrab.Current.TimeLeft);
   Ui.End(); }

  void Styles() { if (clock != null) return;
   clock = Ui.Text(15, TextAnchor.MiddleLeft, Ui.Paper, true); ammo = Ui.Text(24, TextAnchor.MiddleLeft, Ui.Paper, true);
   small = Ui.Text(13, TextAnchor.MiddleLeft, Ui.Paper); prompt = Ui.Text(30, TextAnchor.MiddleCenter, Ui.Paper, true); }

  void Silhouette(Rect r) {
   Ui.Draw(new Rect(r.x + 2, r.y + 2, r.width, r.height), NoirTextures.Silhouette, new Color(0, 0, 0, .7f));
   Ui.Draw(r, NoirTextures.Silhouette, new Color(.64f, .60f, .52f, .8f));
   float pulse = shownDamage > .65f ? .8f + .2f * Mathf.Sin(Time.unscaledTime * 7f) : 1f; // perigo: pulsa
   Ui.DrawSlice(r, NoirTextures.Silhouette, 0f, shownDamage, new Color(Ui.Blood.r * pulse, Ui.Blood.g, Ui.Blood.b, 1f)); }

  static void Hourglass(Rect r, float time) {
   const float Neck = .5f, Edge = .0667f; // tampas ocupam 4 das 60 unidades
   float k = time % SandCycle / SandCycle; var c = new Color(.88f, .66f, .32f);
   Ui.DrawSlice(r, NoirTextures.Sand, Neck, Mathf.Lerp(1f - Edge, Neck, k), c);
   Ui.DrawSlice(r, NoirTextures.Sand, Edge, Mathf.Lerp(Edge, Neck - .04f, k), c);
   if (k < .97f) Ui.Fill(new Rect(r.center.x - .6f, r.center.y, 1.2f, r.height * (.5f - Edge)), c);
   Ui.Draw(r, NoirTextures.Glass, Ui.Paper); }

  void GrabPrompt(float progress, float timeLeft) {
   float w = 420, x = (Ui.W - w) / 2f, y = Ui.H * .56f;
   prompt.normal.textColor = Color.Lerp(Ui.Paper, Ui.Blood, Mathf.PingPong(Time.unscaledTime * 6f, 1f));
   GUI.Label(new Rect(x, y - 48, w, 40), TouchControls.Active ? "TOQUE RÁPIDO!" : "APERTE E RÁPIDO!", prompt);
   Ui.Fill(new Rect(x + 60, y, w - 120, 14), Ui.Ink); Ui.Fill(new Rect(x + 62, y + 2, (w - 124) * progress, 10), Ui.Paper);
   Ui.Fill(new Rect(x + 60, y + 17, (w - 120) * timeLeft, 3), Ui.Blood); }

  static string Clock(float t) { int s = Mathf.FloorToInt(t); return s >= 3600 ? $"{s / 3600}:{s / 60 % 60:00}:{s % 60:00}" : $"{s / 60:00}:{s % 60:00}"; }
 }
}
