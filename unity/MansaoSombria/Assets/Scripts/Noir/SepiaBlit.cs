using UnityEngine;
namespace MansaoSombria {
 /// Separado de SepiaEffect para poder ser desligado: a simples presença de OnRenderImage já custa um blit.
 public class SepiaBlit : MonoBehaviour {
  public Material Material;
  void OnRenderImage(RenderTexture src, RenderTexture dst) {
   if (Material) Graphics.Blit(src, dst, Material); else Graphics.Blit(src, dst); }
 }
}
