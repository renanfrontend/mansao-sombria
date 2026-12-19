using GLTFast;
using UnityEngine;
namespace MansaoSombria {
 /// Carrega um .glb de StreamingAssets/Models em runtime (glTFast), ajusta a altura e toca Idle/Walk/Run (animação Legacy do glTFast).
 /// Enquanto carrega (ou se falhar) fica visível o filho "Fallback".
 public class GlbModel : MonoBehaviour {
  public string File; public float Height = 1.8f, Width; public bool Flip; public string Idle = "Idle", Walk = "Walk", Run = "Run";
  Animation anim; string cur; float lastSpeed;
  async void Start() { var gltf = new GltfImport(); var url = System.IO.Path.Combine(Application.streamingAssetsPath, "Models", File); if (!url.Contains("://")) url = "file://" + url;
   if (!await gltf.Load(url)) { Debug.LogWarning("GLB não carregou: " + File); return; }
   var holder = new GameObject("glb").transform; holder.SetParent(transform, false); if (!await gltf.InstantiateMainSceneAsync(holder)) return;
   if (Flip) holder.localRotation = Quaternion.Euler(0, 180, 0); Fit(holder);
   var fb = transform.Find("Fallback"); if (fb) fb.gameObject.SetActive(false); anim = GetComponentInChildren<Animation>(); SetSpeed(lastSpeed); }
  void Fit(Transform t) { var rs = t.GetComponentsInChildren<Renderer>(); if (rs.Length == 0) return; Bounds b = rs[0].bounds; foreach (var r in rs) b.Encapsulate(r.bounds);
   float s = Width > 0 ? Width / Mathf.Max(b.size.x, b.size.z) : Height / Mathf.Max(b.size.y, .001f); t.localScale *= s;
   b = rs[0].bounds; foreach (var r in rs) b.Encapsulate(r.bounds); t.position += new Vector3(transform.position.x - b.center.x, transform.position.y - b.min.y, transform.position.z - b.center.z); }
  public void SetSpeed(float sp) { lastSpeed = sp; if (!anim) return; string c = sp < .1f ? Idle : sp < 3 ? Walk : Run;
   if (!anim.GetClip(c)) { c = null; foreach (AnimationState s in anim) { c = s.name; break; } } if (c == null) return;
   anim[c].speed = sp < .1f ? .3f : Mathf.Clamp(sp / 1.7f, .6f, 1.5f); if (cur != c) { anim.CrossFade(c, .25f); cur = c; } }
 }
}
