using UnityEngine;
namespace MansaoSombria {
 /// Pós-processamento do pipeline Built-in: sépia + vinheta + grão enquanto SlowMotion está ativo.
 /// Fora da câmera lenta o componente se desliga, sem custo de blit no celular.
 [RequireComponent(typeof(Camera))]
 public class SepiaEffect : MonoBehaviour {
  static readonly int IntensityId = Shader.PropertyToID("_Intensity"), SeedId = Shader.PropertyToID("_Seed");
  SepiaBlit blit;
  void Awake() {
   var shader = Resources.Load<Shader>("Shaders/SepiaNoir");
   if (!shader || !shader.isSupported) { Debug.LogWarning("Shader SepiaNoir indisponível: câmera lenta sem sépia."); enabled = false; return; }
   blit = gameObject.AddComponent<SepiaBlit>(); blit.Material = new Material(shader) { hideFlags = HideFlags.DontSave }; blit.enabled = false; }
  void LateUpdate() {
   float k = SlowMotion.I ? SlowMotion.I.Intensity : 0f; blit.enabled = k > .01f;
   if (!blit.enabled) return;
   blit.Material.SetFloat(IntensityId, k); blit.Material.SetFloat(SeedId, Time.unscaledTime % 10f); }
  void OnDestroy() { if (blit) Destroy(blit.Material); }
 }
}
