using System.Collections;
using UnityEngine;
using UnityEngine.Networking;
namespace MansaoSombria {
 /// Áudio procedural + StreamingAssets: rádio estático perto de inimigos, trilha em camadas
 /// (pad dissonante, cordas em tremolo na perseguição, tambores do chefe) com ducking sob a
 /// narração e sob sustos, passos por superfície e SFX posicionais dos eventos da Sobrevivência v3
 /// (corvo, vidro, cão, rugido, caixinha de música, telefone, passos no andar de cima...).
 public class HorrorAudio : MonoBehaviour {
  public static HorrorAudio I; public AudioSource Music, Narration;
  AudioSource radio, sfx, steps, pad, tremolo;
  AudioClip noise, thud, click, shot, drum; float heartT, beatT, duckT, duckAmt = 1f; int beatN;
  PlayerController p;
  void Awake() { I = this;
   noise = Noise(1.5f, .8f, true); thud = Tone(90, .09f, .6f); click = Tone(1500, .03f, .4f);
   shot = Noise(.3f, 1f, true); drum = Tone(52, .24f, .9f);
   sfx = gameObject.AddComponent<AudioSource>(); steps = gameObject.AddComponent<AudioSource>();
   radio = gameObject.AddComponent<AudioSource>(); radio.clip = Noise(2f, .5f, false);
   radio.loop = true; radio.volume = 0; radio.Play();
   Music = gameObject.AddComponent<AudioSource>(); Music.loop = true; Music.volume = .15f;
   Narration = gameObject.AddComponent<AudioSource>();
   pad = gameObject.AddComponent<AudioSource>(); pad.clip = PadChord(); pad.loop = true; pad.volume = 0; pad.Play();
   tremolo = gameObject.AddComponent<AudioSource>(); tremolo.clip = TremoloNoise(); tremolo.loop = true;
   tremolo.volume = 0; tremolo.Play();
   var reverb = gameObject.AddComponent<AudioReverbZone>(); // eco da mansão (reverb da web)
   reverb.reverbPreset = AudioReverbPreset.Cave; reverb.minDistance = 4f; reverb.maxDistance = 60f;
   StartCoroutine(LoadClip("trilha-loop.mp3", c => { Music.clip = c; Music.Play(); }));
   StartCoroutine(LoadClip("intro5.mp3", c => { Narration.clip = c; Narration.PlayDelayed(1.5f); })); }
  /// Áudios da versão web copiados para StreamingAssets/Audio (menu Mansão Sombria → Sincronizar assets da web).
  IEnumerator LoadClip(string file, System.Action<AudioClip> ok) {
   var url = System.IO.Path.Combine(Application.streamingAssetsPath, "Audio", file);
   if (!url.Contains("://")) url = "file://" + url;
   using (var r = UnityWebRequestMultimedia.GetAudioClip(url, AudioType.MPEG)) {
    yield return r.SendWebRequest();
    if (r.result == UnityWebRequest.Result.Success) ok(DownloadHandlerAudioClip.GetContent(r)); } }
  static AudioClip Noise(float sec, float vol, bool decay) { int n = (int)(44100 * sec); var d = new float[n];
   for (int i = 0; i < n; i++) d[i] = (Random.value * 2 - 1) * vol * (decay ? 1 - (float)i / n : 1);
   var c = AudioClip.Create("noise", n, 1, 44100, false); c.SetData(d, 0); return c; }
  static AudioClip Tone(float f, float sec, float vol, float slideTo = 0) { int n = (int)(44100 * sec); var d = new float[n];
   float phase = 0;
   for (int i = 0; i < n; i++) { float t = (float)i / n; float fr = slideTo > 0 ? Mathf.Lerp(f, slideTo, t) : f;
    phase += 2 * Mathf.PI * fr / 44100f; d[i] = Mathf.Sin(phase) * vol * (1 - t); }
   var c = AudioClip.Create("tone", n, 1, 44100, false); c.SetData(d, 0); return c; }
  /// Pad dissonante em loop sem clique: acorde 73,4/77,8/110/155,6 Hz (web) com crossfade nas pontas.
  static AudioClip PadChord() { int n = 44100 * 8; var d = new float[n]; float[] fs = { 73.4f, 77.8f, 110f, 155.6f };
   for (int i = 0; i < n; i++) { float v = 0;
    for (int k = 0; k < fs.Length; k++) v += Mathf.Sin(2 * Mathf.PI * fs[k] * i / 44100f) * (k < 2 ? .16f : .11f)
     + Mathf.Sin(4 * Mathf.PI * fs[k] * i / 44100f) * .04f;
    float lfo = .75f + .25f * Mathf.Sin(2 * Mathf.PI * .07f * i / 44100f); d[i] = v * lfo; }
   int fade = 44100; for (int i = 0; i < fade; i++) { float t = (float)i / fade;
    d[i] = d[i] * t + d[n - fade + i] * (1 - t); }
   var c = AudioClip.Create("pad", n - fade, 1, 44100, false);
   var trimmed = new float[n - fade]; System.Array.Copy(d, trimmed, n - fade); c.SetData(trimmed, 0); return c; }
  /// Cordas em tremolo: ruído bandpass aproximado com AM de 11 Hz (web), loop de 2 s.
  static AudioClip TremoloNoise() { int n = 44100 * 2; var d = new float[n]; float lp = 0;
   for (int i = 0; i < n; i++) { float w = Random.value * 2 - 1; lp += .12f * (w - lp);
    float am = .5f + .5f * Mathf.Sin(2 * Mathf.PI * 11f * i / 44100f); d[i] = (w - lp) * am * .5f; }
   var c = AudioClip.Create("tremolo", n, 1, 44100, false); c.SetData(d, 0); return c; }
  /// Ducking manual (susto/chefe): abaixa trilha e camadas por alguns segundos.
  public void Duck(float amount = .35f, float seconds = 1.6f) { duckAmt = amount; duckT = seconds; }
  void Update() { if (!p) p = FindObjectOfType<PlayerController>(); if (!p) return;
   float nd = 99; bool chase = false, bossNear = false;
   foreach (var e in EnemyAI.All) { if (e.Dead || e.Sleeping) continue;
    float dist = Vector3.Distance(e.transform.position, p.transform.position); nd = Mathf.Min(nd, dist);
    if (dist < 12 && (e.Kind == EnemyAI.Type.Dog || e.Kind == EnemyAI.Type.Boss || e.Kind == EnemyAI.Type.Butcher)) chase = true;
    if (e.Kind == EnemyAI.Type.Boss && dist < 24) bossNear = true; }
   float lv = Mathf.Clamp01(1 - (nd - 2) / 12f);
   radio.volume = lv * .25f * (Random.value < .15f ? 1.7f : 1f);
   duckT -= Time.deltaTime; float duck = (Narration.isPlaying ? .3f : 1f) * (duckT > 0 ? duckAmt : 1f);
   float baseV = nd < 4 ? .4f : nd < 8 ? .3f : nd < 13 ? .22f : .15f;
   Music.volume = Mathf.Lerp(Music.volume, baseV * duck, Time.deltaTime * 2);
   float padV = (.10f + lv * .35f + (bossNear ? .22f : 0f)) * duck; // camada 1: pad sobe com a tensão
   pad.volume = Mathf.Lerp(pad.volume, padV, Time.deltaTime * 1.2f);
   float trV = (chase || bossNear ? .16f : 0f) * duck; // camada 2: tremolo só na perseguição/chefe
   tremolo.volume = Mathf.Lerp(tremolo.volume, trV, Time.deltaTime * 2.5f);
   if (chase || bossNear) { // camada 3: tambores (chefe 150 bpm; perseguição 95–140 bpm)
    if ((beatT -= Time.deltaTime) <= 0) { beatT = 60f / (bossNear ? 150f : 95f + lv * 45f);
     sfx.PlayOneShot(drum, (bossNear ? .8f : .5f) * duck);
     if (bossNear && ++beatN % 2 == 0) sfx.PlayOneShot(noise, .12f * duck); } }
   if (p.Health < 35 && p.Health > 0 && (heartT -= Time.deltaTime) <= 0) { heartT = .95f; sfx.PlayOneShot(thud, .9f); } }
  static void At(AudioClip c, Vector3 at, float vol) => AudioSource.PlayClipAtPoint(c, at, vol);
  public void Footstep(Vector3 at, bool run) { var ri = MapData.RoomAt(MapData.Tile(at));
   var f = ri >= 0 ? MapData.Rooms[ri].Floor : "wood";
   steps.pitch = f == "marble" ? 1.9f : f == "stone" ? 1.3f : .85f; steps.PlayOneShot(thud, run ? .5f : .3f); }
  public void QuietStep(Vector3 at) { steps.pitch = .6f; steps.PlayOneShot(thud, .05f); } // agachado: quase mudo
  public void Shot() => sfx.PlayOneShot(shot, 1);
  public void Click() => sfx.PlayOneShot(click, .6f);
  public void Hurt() => sfx.PlayOneShot(thud, 1);
  public void Hit(Vector3 at) => At(noise, at, .4f);
  public void Door(Vector3 at) => At(Tone(70, .7f, .6f), at, .8f);
  public void Groan(Vector3 at) => At(Tone(Random.Range(70f, 105f), .9f, .5f, 55f), at + Vector3.up * 1.6f, .8f);
  public void Breath(Vector3 at) => At(Noise(.9f, .16f, false), at, .35f); // respiração do adormecido
  public void Sting(float k = 1f) { Duck(.4f, 1.4f);
   sfx.PlayOneShot(Tone(1180, 1.2f, .10f * k, 1040f)); sfx.PlayOneShot(Tone(1247, 1.2f, .10f * k, 1057f));
   sfx.PlayOneShot(Tone(46, 1.4f, .5f * k, 34f)); }
  public void Caw(Vector3 at) { At(Tone(Random.Range(760f, 880f), .24f, .35f, 520f), at, .9f);
   StartCoroutine(Delayed(.3f, () => At(Tone(Random.Range(760f, 880f), .24f, .3f, 500f), at, .8f))); }
  public void Glass(Vector3 at) { At(Noise(.35f, .8f, true), at, .9f);
   for (int i = 0; i < 4; i++) { float delay = Random.Range(.03f, .42f);
    StartCoroutine(Delayed(delay, () => At(Tone(Random.Range(2200f, 3800f), .12f, .12f), at, .5f))); } }
  public void Bark(Vector3 at) { At(Tone(430, .12f, .4f, 220f), at, .9f); At(Noise(.1f, .3f, true), at, .6f); }
  public void Growl(Vector3 at) => At(Tone(Random.Range(85f, 120f), .7f, .35f, 65f), at, .8f);
  public void Roar(Vector3 at) => At(Tone(68, 1.5f, .55f, 36f), at, 1f);
  public void Roar() { Duck(.45f, 1.8f); sfx.PlayOneShot(Tone(68, 1.5f, .55f, 36f)); sfx.PlayOneShot(Noise(1.3f, .5f, true), .7f); }
  public void Cleaver(Vector3 at) => At(Noise(.16f, .45f, true), at, .7f); // lâmina cortando o ar
  public void Slam(Vector3 at) { At(Noise(.35f, .9f, true), at, 1f); At(Tone(60, .5f, .6f, 40f), at, .9f); }
  public void Whisper(Vector3 at) => At(Noise(1.1f, .14f, false), at, .6f);
  public void MusicBox() { float[] notes = { 659, 880, 1047, 988, 880, 659, 698, 659 };
   for (int i = 0; i < notes.Length; i++) { int k = i;
    StartCoroutine(Delayed(k * .43f, () => sfx.PlayOneShot(Tone(notes[k], 1.3f, .12f)))); } }
  public void Phone(Vector3 at) { for (int r = 0; r < 3; r++) for (int b = 0; b < 2; b++) {
    float delay = r * 2.6f + b * .5f;
    StartCoroutine(Delayed(delay, () => { At(Tone(440, .4f, .08f), at, .7f); At(Tone(480, .4f, .08f), at, .7f); })); } }
  public void StepsAbove(Vector3 around) { for (int i = 0; i < 7; i++) { int k = i;
    StartCoroutine(Delayed(k * .33f, () =>
     At(thud, around + new Vector3(Mathf.Lerp(-6f, 6f, k / 6f), 3.2f, Random.Range(-2f, 2f)), .55f))); } }
  IEnumerator Delayed(float sec, System.Action fn) { yield return new WaitForSeconds(sec); fn(); }
 }
}
