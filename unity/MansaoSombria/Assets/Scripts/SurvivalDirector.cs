using System.Collections;
using System.Collections.Generic;
using UnityEngine;
namespace MansaoSombria {
 /// Diretor da Sobrevivência v3 (espelho do loop survival()/scares() da web):
 /// cães zumbis pela janela (corredor norte após a energia; sul após a chave de prata),
 /// chefe O Patriarca bloqueando a garagem, mini-chefe O Açougueiro ao ler o Diário 2
 /// na Sala de Jantar, dica dos adormecidos e sustos aleatórios (corvo na janela, blecaute,
 /// porta batendo, passos no andar de cima, telefone, caixinha de música, vulto).
 /// A frequência dos sustos escala com DifficultySettings.Scare.
 public class SurvivalDirector : MonoBehaviour {
  PlayerController p; float scareT, sleepHintT, reviveT;
  string lastScare = ""; bool crowBusy, blackout;
  readonly List<Transform> windows = new List<Transform>();
  Material brokenGlass, crowMat, crackMat, ghostMat;
  void Start() {
   p = FindObjectOfType<PlayerController>();
   scareT = Random.Range(30f, 50f);
   foreach (var go in GameObject.FindGameObjectsWithTag("Untagged"))
    if (go.name == "Janela") windows.Add(go.transform);
   brokenGlass = new Material(Shader.Find("Standard")) { color = new Color(.03f, .05f, .09f) };
   crowMat = new Material(Shader.Find("Sprites/Default")) { color = new Color(.01f, .01f, .01f, .96f) };
   crackMat = new Material(Shader.Find("Sprites/Default")) { mainTexture = CrackTexture() };
   ghostMat = new Material(Shader.Find("Sprites/Default")) { color = new Color(.75f, .82f, .95f, .30f) };
   reviveT = 1f; } // aguarda o LoadCheckpoint do jogador (ordem de Start indefinida)
  string RoomName() { if (!p) return ""; int ri = MapData.RoomAt(MapData.Tile(p.transform.position));
   return ri >= 0 ? MapData.Rooms[ri].Name : ""; }
  void Update() {
   if (!p) { p = FindObjectOfType<PlayerController>(); if (!p) return; }
   if (p.Health <= 0 || GameManager.DocOpen != null || GameManager.MenuOpen) return;
   float dt = Time.deltaTime; var g = GameManager.I; string rn = RoomName();
   // Capítulo recarregado já com o Diário 2 lido e o Açougueiro vivo: ele volta à Sala de Jantar.
   if (reviveT > 0 && (reviveT -= dt) <= 0 && g.Docs.Contains("d2") && !g.EvButcherDown) SpawnButcher();
   if (!g.EvDog1 && g.PowerOn && rn == "Corredor Norte" && p.transform.position.x > MapData.W2(21, 0).x) {
    g.EvDog1 = true; DogFrom(39, 7.5f); }
   if (!g.EvDog2 && p.HasSilver && rn == "Corredor Sul" && p.transform.position.x < MapData.W2(14, 0).x) {
    g.EvDog2 = true; DogFrom(0, 16.5f);
    if (Difficulty.Current.Health > 1.2f) StartCoroutine(DelayedDog(.9f)); } // Difícil/Pesadelo: segundo cão
   if (!g.EvBoss && g.ExitOpen && rn == "Garagem") { g.EvBoss = true; SpawnBoss(); }
   if (EnemyAI.Boss && !EnemyAI.Boss.Dead && p.transform.position.x > MapData.W2(36, 0).x && !g.EvBossHint) {
    g.EvBossHint = true; g.Say("Ele bloqueia a saída. Derrube o Patriarca!", 2.5f); }
   if ((sleepHintT -= dt) <= 0) { sleepHintT = 1f;
    foreach (var e in EnemyAI.All) if (e.Sleeping && Vector3.Distance(e.transform.position, p.transform.position) < 6f) {
     if (!g.EvSleepHint) { g.EvSleepHint = true;
      g.Say("Um corpo se mexe no chão... Ande em silêncio (C) para não acordá-lo.", 4.2f); } break; } }
   Scares(dt); }
  IEnumerator DelayedDog(float sec) { yield return new WaitForSeconds(sec); DogFrom(0, 16.5f); }
  // ---------- cães pela janela ----------
  Transform NearestWindow(float tx, float ty) { Transform best = null; float bd = 1e9f; var want = MapData.W2(tx, ty);
   foreach (var w in windows) { float d = Vector3.Distance(w.position, want); if (d < bd) { bd = d; best = w; } }
   return best; }
  public void DogFrom(float tx, float ty) { var w = NearestWindow(tx, ty); if (w) SpawnDog(w); }
  void SpawnDog(Transform window) {
   var pos = window.position;
   var inward = window.forward; inward.y = 0; inward.Normalize();
   var rend = window.GetComponent<Renderer>();
   if (rend && rend.sharedMaterial != brokenGlass) { rend.sharedMaterial = brokenGlass;
    HorrorAudio.I?.Glass(pos); BloodFx.GlassShards(pos, inward); }
   var dog = new GameObject("Cão Zumbi");
   var cc = dog.AddComponent<CharacterController>(); cc.height = .95f; cc.radius = .34f; cc.center = Vector3.up * .48f;
   Model(dog.transform, "dog.glb", .95f, new Color(.34f, .27f, .25f), "Run", "Run", "Run");
   var ai = dog.AddComponent<EnemyAI>(); ai.Kind = EnemyAI.Type.Dog;
   ai.JumpIn(new Vector3(pos.x, 1.2f, pos.z), pos + inward * 3f + Vector3.up * .1f);
   HorrorAudio.I?.Sting(1f); HorrorAudio.I?.Bark(pos); }
  // ---------- chefe e mini-chefe ----------
  public void SpawnBoss() {
   if (EnemyAI.Boss && !EnemyAI.Boss.Dead) return;
   var boss = new GameObject("O Patriarca");
   boss.transform.SetPositionAndRotation(MapData.W2(37, 3) + Vector3.up * .1f, Quaternion.Euler(0, -90, 0));
   boss.transform.localScale = Vector3.one * 1.45f; // 1,45× o zumbi, como na web (altura 2,68)
   var cc = boss.AddComponent<CharacterController>(); cc.height = 1.85f; cc.radius = .42f; cc.center = Vector3.up * .92f;
   Model(boss.transform, "zombie.glb", 1.85f, new Color(.44f, .23f, .20f));
   boss.AddComponent<EnemyAI>().Kind = EnemyAI.Type.Boss;
   HorrorAudio.I?.Roar(); HorrorAudio.I?.Sting(1.2f);
   GameManager.I.Say("O PATRIARCA desperta e bloqueia a garagem!", 4f); }
  public void SpawnButcher() {
   if (EnemyAI.Butcher && !EnemyAI.Butcher.Dead) return;
   var b = new GameObject("O Açougueiro");
   b.transform.SetPositionAndRotation(MapData.W2(12.6f, 12) + Vector3.up * .1f, Quaternion.Euler(0, 90, 0));
   var cc = b.AddComponent<CharacterController>(); cc.height = 2.05f; cc.radius = .4f; cc.center = Vector3.up * 1.02f;
   Model(b.transform, "zombie.glb", 2.05f, new Color(.42f, .30f, .26f));
   var cleaver = new GameObject("Cutelo"); cleaver.transform.SetParent(b.transform, false);
   cleaver.transform.localPosition = new Vector3(.55f, 1.35f, .25f);
   var blade = GameObject.CreatePrimitive(PrimitiveType.Cube); blade.name = "Lâmina";
   Destroy(blade.GetComponent<Collider>()); blade.transform.SetParent(cleaver.transform, false);
   blade.transform.localPosition = new Vector3(0, .28f, 0); blade.transform.localScale = new Vector3(.03f, .42f, .30f);
   blade.GetComponent<Renderer>().sharedMaterial =
    new Material(Shader.Find("Standard")) { color = new Color(.62f, .65f, .70f) };
   b.AddComponent<EnemyAI>().Kind = EnemyAI.Type.Butcher;
   HorrorAudio.I?.Sting(1f); HorrorAudio.I?.Growl(b.transform.position);
   GameManager.I.Say("O AÇOUGUEIRO surge entre as mesas da Sala de Jantar!", 4f); }
  static void Model(Transform parent, string file, float h, Color fb,
   string idle = "Idle", string walk = "Walk", string run = "Run") {
   var holder = new GameObject("Modelo").transform; holder.SetParent(parent, false);
   var f = GameObject.CreatePrimitive(PrimitiveType.Capsule); f.name = "Fallback";
   Destroy(f.GetComponent<Collider>()); f.transform.SetParent(holder, false);
   f.transform.localPosition = Vector3.up * h / 2; f.transform.localScale = new Vector3(.6f, h / 2, .6f);
   f.GetComponent<Renderer>().sharedMaterial = new Material(Shader.Find("Standard")) { color = fb };
   var m = holder.gameObject.AddComponent<GlbModel>();
   m.File = file; m.Height = h; m.Idle = idle; m.Walk = walk; m.Run = run; }
  // ---------- diretor de sustos ----------
  void Scares(float dt) {
   if ((scareT -= dt * Difficulty.Current.Scare) > 0) return;
   scareT = Random.Range(26f, 56f);
   foreach (var e in EnemyAI.All) // sem susto no meio de perseguição/chefe por perto (web)
    if (!e.Dead && !e.Sleeping && Vector3.Distance(e.transform.position, p.transform.position) < 10f
     && (e.Kind == EnemyAI.Type.Boss || e.Kind == EnemyAI.Type.Dog || e.Kind == EnemyAI.Type.Butcher)) return;
   string[] opts = { "crow", "blackout", "slam", "steps", "phone", "box", "ghost" };
   string k; do { k = opts[Random.Range(0, opts.Length)]; } while (k == lastScare);
   lastScare = k;
   switch (k) {
    case "crow": if (CrowStrike()) return; break;
    case "blackout": StartCoroutine(Blackout()); break;
    case "slam": { float a = Random.Range(0f, Mathf.PI * 2);
      var at = p.transform.position + new Vector3(Mathf.Sin(a) * 7f, 1f, Mathf.Cos(a) * 7f);
      HorrorAudio.I?.Slam(at); MapData.MakeNoise(at, 6f); break; }
    case "steps": HorrorAudio.I?.StepsAbove(p.transform.position); break;
    case "phone": HorrorAudio.I?.Phone(MapData.W2(21, 3) + Vector3.up); break;
    case "box": HorrorAudio.I?.MusicBox(); break;
    default: StartCoroutine(Ghost()); break; } }
  Transform NearWindow(float max) { Transform best = null; float bd = max;
   foreach (var w in windows) { float d = Vector3.Distance(w.position, p.transform.position);
    if (d < bd && d > 2f && MapData.Los(p.transform.position + Vector3.up * 1.5f, w.position)) { bd = d; best = w; } }
   return best; }
  /// Corvo bate no vidro: silhueta cresce na janela, racha o vidro e cai.
  public bool CrowStrike() {
   if (crowBusy) return false; var w = NearWindow(14f); if (!w) return false;
   var rend = w.GetComponent<Renderer>();
   if (rend && rend.sharedMaterial == brokenGlass) return false;
   StartCoroutine(CrowRoutine(w)); return true; }
  IEnumerator CrowRoutine(Transform w) {
   crowBusy = true;
   var crow = new GameObject("Corvo"); crow.transform.position = w.position + w.forward * .06f + Vector3.up * .15f;
   crow.transform.rotation = w.rotation;
   var body = GameObject.CreatePrimitive(PrimitiveType.Sphere); Destroy(body.GetComponent<Collider>());
   body.transform.SetParent(crow.transform, false); body.transform.localScale = new Vector3(.55f, .34f, .05f);
   body.GetComponent<Renderer>().sharedMaterial = crowMat;
   var wings = new Transform[2];
   for (int i = 0; i < 2; i++) { var wing = GameObject.CreatePrimitive(PrimitiveType.Cube);
    Destroy(wing.GetComponent<Collider>()); wing.transform.SetParent(crow.transform, false);
    wing.transform.localPosition = new Vector3(i == 0 ? -.42f : .42f, .08f, 0);
    wing.transform.localScale = new Vector3(.85f, .30f, .03f);
    wing.GetComponent<Renderer>().sharedMaterial = crowMat; wings[i] = wing.transform; }
   HorrorAudio.I?.Caw(w.position);
   float t = 0;
   while (t < .4f) { t += Time.deltaTime; float s = .1f + t / .4f * .9f;
    crow.transform.localScale = new Vector3(s, s * (.55f + .45f * Mathf.Abs(Mathf.Sin(t * 38f))), 1f);
    float flap = Mathf.Sin(t * 38f) * 32f;
    wings[0].localRotation = Quaternion.Euler(0, 0, flap); wings[1].localRotation = Quaternion.Euler(0, 0, -flap);
    yield return null; }
   crow.transform.localScale = Vector3.one; // impacto: racha o vidro
   var crack = GameObject.CreatePrimitive(PrimitiveType.Quad); crack.name = "VidroRachado";
   Destroy(crack.GetComponent<Collider>());
   crack.transform.SetPositionAndRotation(w.position + w.forward * .03f + Vector3.up * .12f, w.rotation);
   crack.transform.localScale = new Vector3(1.05f, 1.05f, 1f);
   crack.GetComponent<Renderer>().sharedMaterial = crackMat;
   HorrorAudio.I?.Slam(w.position); HorrorAudio.I?.Glass(w.position); HorrorAudio.I?.Sting(.8f);
   t = 0; var start = crow.transform.position;
   while (t < .9f) { t += Time.deltaTime; crow.transform.position = start + Vector3.down * (t * .7f); yield return null; }
   Destroy(crow); crowBusy = false; }
  static Texture2D CrackTexture() { // rachadura procedural (linhas radiais + anéis), como o canvas da web
   var tex = new Texture2D(256, 256); var px = new Color[256 * 256];
   for (int i = 0; i < px.Length; i++) px[i] = Color.clear;
   var rng = new System.Random(7);
   for (int i = 0; i < 14; i++) { float x = 128, y = 118, a = i / 14f * Mathf.PI * 2;
    for (int s = 0; s < 42; s++) { x += Mathf.Cos(a) * 2.2f; y += Mathf.Sin(a) * 2.2f; a += (float)(rng.NextDouble() - .5) * .16f;
     Plot(px, (int)x, (int)y); } }
   for (int r = 20; r < 92; r += 22) for (int s = 0; s < 90; s++) { float a = s / 90f * Mathf.PI * 2;
    Plot(px, 128 + (int)(Mathf.Cos(a) * r), 118 + (int)(Mathf.Sin(a) * r)); }
   tex.SetPixels(px); tex.Apply(); return tex; }
  static void Plot(Color[] px, int x, int y) {
   for (int dy = 0; dy < 2; dy++) for (int dx = 0; dx < 2; dx++) {
    int xx = x + dx, yy = y + dy;
    if (xx >= 0 && xx < 256 && yy >= 0 && yy < 256) px[yy * 256 + xx] = new Color(.92f, .95f, 1f, .85f); } }
  IEnumerator Blackout() {
   if (blackout) yield break; blackout = true;
   var lights = new List<Light>();
   foreach (var l in FindObjectsOfType<Light>())
    if (l.name == "Chandelier" || l.name == "Lareira") { lights.Add(l); l.enabled = false; }
   HorrorAudio.I?.Whisper(p.transform.position + Random.insideUnitSphere * 3f);
   HorrorAudio.I?.Sting(.5f);
   yield return new WaitForSeconds(1.8f);
   foreach (var l in lights) if (l) l.enabled = l.name == "Lareira" || GameManager.I.PowerOn;
   blackout = false; }
  IEnumerator Ghost() { // vulto no fim do corredor: aparece, encara e some
   var dir = p.transform.forward; dir.y = 0; dir.Normalize();
   var at = p.transform.position + dir * 8f;
   var tile = MapData.Tile(at); if (MapData.Solid(tile.x, tile.y)) at = p.transform.position + dir * 4f;
   var ghost = GameObject.CreatePrimitive(PrimitiveType.Capsule); ghost.name = "Vulto";
   Destroy(ghost.GetComponent<Collider>());
   ghost.transform.position = new Vector3(at.x, .95f, at.z); ghost.transform.localScale = new Vector3(.62f, .95f, .62f);
   ghost.GetComponent<Renderer>().sharedMaterial = ghostMat;
   HorrorAudio.I?.Whisper(at);
   yield return new WaitForSeconds(1.1f);
   Destroy(ghost); }
 }
}
