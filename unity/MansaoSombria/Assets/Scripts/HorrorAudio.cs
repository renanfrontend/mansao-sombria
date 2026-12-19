using System.Collections;
using UnityEngine;
using UnityEngine.Networking;
namespace MansaoSombria {
 /// Rádio estático perto de inimigos (Silent Hill), trilha por intensidade com ducking sob a narração, passos por superfície, sons posicionais.
 public class HorrorAudio : MonoBehaviour {
  public static HorrorAudio I; public AudioSource Music, Narration; AudioSource radio, sfx, steps; AudioClip noise, thud, click, shot; float heartT; PlayerController p;
  void Awake() { I = this; noise = Noise(1.5f, .8f, true); thud = Tone(90, .09f, .6f); click = Tone(1500, .03f, .4f); shot = Noise(.3f, 1f, true);
   sfx = gameObject.AddComponent<AudioSource>(); steps = gameObject.AddComponent<AudioSource>(); radio = gameObject.AddComponent<AudioSource>();
   radio.clip = Noise(2f, .5f, false); radio.loop = true; radio.volume = 0; radio.Play();
   Music = gameObject.AddComponent<AudioSource>(); Music.loop = true; Music.volume = .15f; Narration = gameObject.AddComponent<AudioSource>();
   StartCoroutine(LoadClip("trilha-loop.mp3", c => { Music.clip = c; Music.Play(); })); StartCoroutine(LoadClip("intro5.mp3", c => { Narration.clip = c; Narration.PlayDelayed(1.5f); })); }
  /// Áudios da versão web copiados para StreamingAssets/Audio (menu Mansão Sombria → Sincronizar assets da web).
  IEnumerator LoadClip(string file, System.Action<AudioClip> ok) { var url = System.IO.Path.Combine(Application.streamingAssetsPath, "Audio", file); if (!url.Contains("://")) url = "file://" + url;
   using (var r = UnityWebRequestMultimedia.GetAudioClip(url, AudioType.MPEG)) { yield return r.SendWebRequest(); if (r.result == UnityWebRequest.Result.Success) ok(DownloadHandlerAudioClip.GetContent(r)); } }
  static AudioClip Noise(float sec, float vol, bool decay) { int n = (int)(44100 * sec); var d = new float[n]; for (int i = 0; i < n; i++) d[i] = (Random.value * 2 - 1) * vol * (decay ? 1 - (float)i / n : 1); var c = AudioClip.Create("noise", n, 1, 44100, false); c.SetData(d, 0); return c; }
  static AudioClip Tone(float f, float sec, float vol) { int n = (int)(44100 * sec); var d = new float[n]; for (int i = 0; i < n; i++) d[i] = Mathf.Sin(2 * Mathf.PI * f * i / 44100f) * vol * (1 - (float)i / n); var c = AudioClip.Create("tone", n, 1, 44100, false); c.SetData(d, 0); return c; }
  void Update() { if (!p) p = FindObjectOfType<PlayerController>(); if (!p) return; float nd = 99;
   foreach (var e in EnemyAI.All) if (!e.Dead) nd = Mathf.Min(nd, Vector3.Distance(e.transform.position, p.transform.position));
   float lv = Mathf.Clamp01(1 - (nd - 2) / 12f); radio.volume = lv * .25f * (Random.value < .15f ? 1.7f : 1f);
   float baseV = nd < 4 ? .4f : nd < 8 ? .3f : nd < 13 ? .22f : .15f; Music.volume = Mathf.Lerp(Music.volume, baseV * (Narration.isPlaying ? .3f : 1f), Time.deltaTime * 2);
   if (p.Health < 35 && p.Health > 0 && (heartT -= Time.deltaTime) <= 0) { heartT = .95f; sfx.PlayOneShot(thud, .9f); } }
  public void Footstep(Vector3 at, bool run) { var ri = MapData.RoomAt(MapData.Tile(at)); var f = ri >= 0 ? MapData.Rooms[ri].Floor : "wood";
   steps.pitch = f == "marble" ? 1.9f : f == "stone" ? 1.3f : .85f; steps.PlayOneShot(thud, run ? .5f : .3f); }
  public void Shot() => sfx.PlayOneShot(shot, 1); public void Click() => sfx.PlayOneShot(click, .6f); public void Hurt() => sfx.PlayOneShot(thud, 1);
  public void Hit(Vector3 at) => AudioSource.PlayClipAtPoint(noise, at, .4f);
  public void Door(Vector3 at) => AudioSource.PlayClipAtPoint(Tone(70, .7f, .6f), at, .8f);
  public void Groan(Vector3 at) { var go = new GameObject("Groan"); go.transform.position = at + Vector3.up * 1.6f; var s = go.AddComponent<AudioSource>(); s.spatialBlend = 1; s.maxDistance = 30;
   s.clip = Tone(Random.Range(70f, 105f), .9f, .5f); s.Play(); Destroy(go, 1.2f); }
 }
}
