using System;
using UnityEngine;
namespace MansaoSombria {
 /// Texturas do HUD/menu geradas por código (nada de arquivo externo): silhueta, ampulheta, disco e vinheta.
 /// São máscaras brancas; a cor vem de GUI.color.
 public static class NoirTextures {
  // Mesmo contorno (viewBox 40×88) do SVG da silhueta na web.
  static readonly Vector2[] Body = {
   new Vector2(11, 19), new Vector2(29, 19), new Vector2(34, 23), new Vector2(37, 45), new Vector2(33, 46),
   new Vector2(28, 30), new Vector2(28, 48), new Vector2(31, 86), new Vector2(24, 86), new Vector2(21, 56),
   new Vector2(19, 56), new Vector2(16, 86), new Vector2(9, 86), new Vector2(12, 48), new Vector2(12, 30),
   new Vector2(7, 46), new Vector2(3, 45), new Vector2(6, 23) };

  static Texture2D silhouette, sand, glass, disc, ring, vignette;
  public static Texture2D Silhouette => silhouette ? silhouette : silhouette = Mask(80, 176, 40, 88,
   p => Vector2.Distance(p, new Vector2(20, 8.5f)) < 7f || Inside(Body, p));
  /// Areia: interior dos dois bulbos (gargalo no meio).
  public static Texture2D Sand => sand ? sand : sand = Mask(64, 96, 40, 60, p => Bulb(p, 0f));
  /// Vidro: contorno dos bulbos + tampas de madeira.
  public static Texture2D Glass => glass ? glass : glass = Mask(64, 96, 40, 60,
   p => p.y < 4f || p.y > 56f || (Bulb(p, 2.4f) && !Bulb(p, .6f)));
  public static Texture2D Disc => disc ? disc : disc = Mask(128, 128, 2, 2, p => (p - Vector2.one).magnitude < .95f);
  public static Texture2D Ring => ring ? ring : ring = Mask(128, 128, 2, 2,
   p => { float d = (p - Vector2.one).magnitude; return d < .99f && d > .95f; });
  /// Preto nas bordas, transparente no centro.
  public static Texture2D Vignette { get { if (vignette) return vignette;
   vignette = Build(128, 72, (u, v) => { float d = new Vector2((u - .5f) * 1.9f, (v - .5f) * 1.9f).magnitude;
    return new Color(0, 0, 0, Mathf.SmoothStep(0, 1, Mathf.Clamp01((d - .45f) / .75f))); }); return vignette; } }

  static bool Bulb(Vector2 p, float grow) {
   if (p.y < 4f || p.y > 56f) return false;
   float k = Mathf.Abs(p.y - 30f) / 26f; // 0 no gargalo, 1 nas tampas
   return Mathf.Abs(p.x - 20f) < 1.4f + 14f * Mathf.Sqrt(k) * (1.25f - .25f * k) + grow; }

  static bool Inside(Vector2[] poly, Vector2 p) { bool inside = false;
   for (int i = 0, j = poly.Length - 1; i < poly.Length; j = i++) { var a = poly[i]; var b = poly[j];
    if (a.y > p.y != b.y > p.y && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside; }
   return inside; }

  /// Rasteriza um teste de pertinência com 4 amostras por pixel; (vw, vh) = viewBox com y para baixo.
  static Texture2D Mask(int w, int h, float vw, float vh, Func<Vector2, bool> test) => Build(w, h, (u, v) => {
   int hits = 0;
   for (int s = 0; s < 4; s++) { float du = ((s & 1) - .5f) * .5f / w, dv = ((s >> 1) - .5f) * .5f / h;
    if (test(new Vector2((u + du) * vw, (1 - v - dv) * vh))) hits++; }
   return new Color(1, 1, 1, hits / 4f); });

  static Texture2D Build(int w, int h, Func<float, float, Color> pixel) {
   var px = new Color[w * h];
   for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) px[y * w + x] = pixel((x + .5f) / w, (y + .5f) / h);
   var tex = new Texture2D(w, h, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp, hideFlags = HideFlags.DontSave };
   tex.SetPixels(px); tex.Apply(); return tex; }

  /// Tinge uma ilustração em sépia de alto contraste (quadrinho), no próprio buffer.
  public static void ToSepia(Color32[] px) {
   for (int i = 0; i < px.Length; i++) {
    float l = (px[i].r * .30f + px[i].g * .59f + px[i].b * .11f) / 255f;
    l = Mathf.Clamp01((l - .10f) * 1.75f); // esmaga os pretos
    px[i] = new Color32((byte)(18 + 222 * l), (byte)(13 + 187 * l), (byte)(9 + 136 * l), 255); } }
 }
}
