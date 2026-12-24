using System.Collections.Generic;
using UnityEngine;
namespace MansaoSombria {
 /// Inimigos (espelho de js/game.js + Sobrevivência v3):
 /// zumbi patrulha → alerta (ruído) → perseguição com flanco (BFS) → ataque; índices 0/2/4/6 nascem
 /// adormecidos deitados e só acordam por ruído (MapData.MakeNoise), proximidade ou dano;
 /// manequim só anda quando ninguém olha; cão zumbi entra pela janela e persegue rápido;
 /// chefe O Patriarca investe, atordoa na parede (dano dobrado) e acelera na fase 2 (abaixo de 50%);
 /// mini-chefe O Açougueiro alterna cutelo e agarrão. Vida/velocidade escalam pela dificuldade.
 [RequireComponent(typeof(CharacterController))]
 public class EnemyAI : MonoBehaviour {
  public enum Type { Zombie, Mannequin, Dog, Boss, Butcher }
  public Type Kind; public int Index = -1; // posição na lista de spawns (define os adormecidos)
  public int Health = 5, MaxHealth = 5; public float Height = 1.85f, Damage = 14f;
  public bool Dead { get; private set; }
  public bool Sleeping { get; private set; }
  public bool Stunned => stun > 0;
  public static readonly List<EnemyAI> All = new List<EnemyAI>();
  public static EnemyAI Boss, Butcher;
  static readonly HashSet<int> SleepIndexes = new HashSet<int> { 0, 2, 4, 6 }; // SLEEP da web
  enum St { Patrol, Alert, Chase } St st;
  PlayerController pc; CharacterController cc; GlbModel model; ZombieGrab grab; Renderer[] rends;
  Vector3 lastKnown, wp, jumpFrom, jumpTo, chargeDir; Vector3? next;
  float cool, atk, stag, slow, think, wait, lost, groan, fall, wakeT, breath;
  float charge, chargeCd, stun, grabCd, grabT; bool atkHit, chargeHit, jumping, started;
  int side, home;
  void OnEnable() { All.Add(this); MapData.Noise += Hear; }
  void OnDisable() { All.Remove(this); MapData.Noise -= Hear; if (Boss == this) Boss = null; if (Butcher == this) Butcher = null; }
  void Start() {
   if (started) return; started = true;
   pc = FindObjectOfType<PlayerController>(); cc = GetComponent<CharacterController>();
   model = GetComponentInChildren<GlbModel>(); side = Random.value < .5f ? -1 : 1;
   home = MapData.RoomAt(MapData.Tile(transform.position)); groan = Random.Range(2f, 8f); wp = transform.position;
   int baseHp; switch (Kind) {
    case Type.Mannequin: baseHp = 7; Height = 1.8f; Damage = 20f; break;
    case Type.Dog: baseHp = 3; Height = .95f; Damage = 8f; st = St.Chase; cool = .8f; break;
    case Type.Boss: baseHp = 36; Height = 2.68f; Damage = 24f; st = St.Chase; cool = 2f; chargeCd = 4f; Boss = this; break;
    case Type.Butcher: baseHp = 24; Height = 2.05f; Damage = 18f; st = St.Chase; cool = 1.2f; grabCd = 3f; Butcher = this; break;
    default: baseHp = 5; Height = 1.85f; Damage = 14f; break; }
   if (Kind == Type.Zombie) grab = gameObject.AddComponent<ZombieGrab>();
   MaxHealth = Health = Kind == Type.Dog ? Mathf.Max(2, Difficulty.ScaledHealth(baseHp)) : Difficulty.ScaledHealth(baseHp);
   if (Kind == Type.Zombie && SleepIndexes.Contains(Index)) { // deitado, dormindo
    Sleeping = true; transform.rotation = Quaternion.Euler(-90f, transform.eulerAngles.y, 0);
    var p = transform.position; transform.position = new Vector3(p.x, .12f, p.z); if (cc) cc.enabled = false; }
  }
  /// Cão: arco de entrada pela janela quebrada até o chão do corredor.
  public void JumpIn(Vector3 from, Vector3 to) { jumpFrom = from; jumpTo = to; jumping = true; atk = 0f;
   transform.position = from; var d = to - from; d.y = 0;
   if (d.sqrMagnitude > .01f) transform.rotation = Quaternion.LookRotation(d); }
  void Hear(Vector3 p, float r) {
   if (Dead || Kind == Type.Mannequin) return;
   float d = Vector3.Distance(p, transform.position);
   if (Sleeping) { if (d < r * .6f) Wake(); return; } // hearNoise da web: acorda dentro de 60% do raio
   if (Kind != Type.Zombie) return;
   if (d < r) { lastKnown = p; st = d < r * .5f ? St.Chase : St.Alert; lost = 0; } }
  /// Jogador se debatendo no agarrão do Açougueiro encurta a duração.
  public void Struggle(float seconds) { if (grabT > 0) grabT = Mathf.Max(.01f, grabT - seconds); }
  /// Fim do agarrão: quem escapa empurra e atordoa o zumbi; após a mordida ele só recua o próximo ataque.
  public void GrabEnded(bool escaped) { cool = escaped ? 2.2f : 2f; if (!escaped || !pc) return;
   stag = 1.6f; var away = transform.position - pc.transform.position; away.y = 0;
   if (cc && cc.enabled) cc.Move(away.normalized * .9f); HorrorAudio.I?.Hit(transform.position); }
  public void Wake() {
   if (!Sleeping || Dead) return; Sleeping = false; wakeT = 1.2f; st = St.Chase;
   if (pc) lastKnown = pc.transform.position;
   HorrorAudio.I?.Groan(transform.position); HorrorAudio.I?.Sting(.6f); }
  bool Seen(float d) { if (rends == null || rends.Length == 0) rends = GetComponentsInChildren<Renderer>();
   bool vis = false; foreach (var r in rends) if (r.isVisible) { vis = true; break; }
   return vis && MapData.Los(pc.transform.position, transform.position) && (pc.LightOn || d < 4.5f); }
  void Update() {
   float dt = Time.deltaTime;
   if (Dead) { if (fall < 1) { fall = Mathf.Min(1, fall + dt * (Kind == Type.Dog ? 2f : Kind == Type.Boss ? 1.1f : 1.7f));
     float e = Mathf.SmoothStep(0, 1, fall);
     transform.rotation = Kind == Type.Dog ? Quaternion.Euler(0, transform.eulerAngles.y, 90f * e)
      : Quaternion.Euler(-90f * e, transform.eulerAngles.y, 0); } return; }
   if (!started) Start();
   if (!pc) { pc = FindObjectOfType<PlayerController>(); if (!pc) return; }
   cool -= dt; stag -= dt; slow -= dt; think -= dt; groan -= dt; grabCd -= dt;
   var to = pc.transform.position - transform.position; to.y = 0; float d = to.magnitude;
   if (Sleeping) { // só acorda por barulho (Hear), dano ou passar perto sem agachar
    if (d < (pc.Sneak ? .85f : 2.3f) || Health < MaxHealth) Wake();
    else if ((breath -= dt) <= 0 && d < 9f) { breath = Random.Range(3f, 6f); HorrorAudio.I?.Breath(transform.position); }
    if (model) model.SetSpeed(0); return; }
   if (wakeT > 0) { wakeT = Mathf.Max(0, wakeT - dt); float k = 1f - wakeT / 1.2f;
    transform.rotation = Quaternion.Euler(-90f * (1f - Mathf.SmoothStep(0, 1, k)), transform.eulerAngles.y, 0);
    var p = transform.position; transform.position = new Vector3(p.x, .12f * (1f - k), p.z);
    if (wakeT <= 0 && cc) cc.enabled = true;
    if (model) model.SetSpeed(0); return; }
   if (jumping) { atk += dt / .65f; float k = Mathf.Clamp01(atk);
    transform.position = Vector3.Lerp(jumpFrom, jumpTo, k) + Vector3.up * (Mathf.Sin(k * Mathf.PI) * .7f);
    if (model) model.SetSpeed(4.4f);
    if (k >= 1f) { jumping = false; atk = 0f; var p = transform.position; transform.position = new Vector3(p.x, .1f, p.z); } return; }
   float sp = 0; var target = transform.position; float dfSp = Difficulty.Current.Speed;
   if (Kind == Type.Boss) sp = UpdateBoss(dt, d, to, dfSp, ref target);
   else if (Kind == Type.Butcher) sp = UpdateButcher(dt, d, to, dfSp, ref target);
   else if (Kind == Type.Dog) {
    sp = stag > 0 ? 0 : 4.4f * dfSp; target = pc.transform.position;
    if (d < 1.5f && cool <= 0 && pc.Health > 0) { cool = 1.35f; atk = .4f; atkHit = false; HorrorAudio.I?.Bark(transform.position); }
    if (atk > 0) { atk -= dt; sp = 2f; float k = 1f - atk / .4f;
     var p = transform.position; transform.position = new Vector3(p.x, .1f + Mathf.Sin(Mathf.Clamp01(k) * Mathf.PI) * .35f, p.z);
     if (!atkHit && k > .5f) { atkHit = true; if (d < 1.6f) pc.TakeDamage(Damage); } }
    if (groan <= 0 && d < 14f) { groan = Random.Range(1.5f, 3.5f); HorrorAudio.I?.Growl(transform.position); } }
   else if (Kind == Type.Mannequin) {
    if (!Seen(d) && d < 18 && pc.Health > 0) { sp = 2.7f * dfSp * (GameManager.I.PowerOn ? 1.1f : 1f); target = pc.transform.position; }
    if (d < 1.25f && cool <= 0 && pc.Health > 0) { cool = 1.4f; pc.TakeDamage(Damage); } }
   else {
    bool sees = pc.Health > 0 && d < (pc.LightOn ? 16 : 7) && (d < 3.5f || Vector3.Dot(transform.forward, to.normalized) > -.1f)
     && MapData.Los(transform.position, pc.transform.position);
    if (sees) { st = St.Chase; lastKnown = pc.transform.position; lost = 0; }
    else if (st == St.Chase && (lost += dt) > 4) st = St.Alert;
    if (st == St.Alert && Vector3.Distance(lastKnown, transform.position) < .9f) { st = St.Patrol; wait = 2.5f; }
    if (st == St.Chase) { target = pc.transform.position; if (d > 3) target += Vector3.Cross(Vector3.up, to.normalized) * side * 1.4f; sp = 1.3f; }
    else if (st == St.Alert) { target = lastKnown; sp = 1f; }
    else { if ((wait -= dt) <= 0) { wait = Random.Range(2f, 6f); wp = RandomPointInRoom(); }
     target = wp; sp = Vector3.Distance(wp, transform.position) > .6f ? .55f : 0; }
    sp *= (GameManager.I.PowerOn ? 1.15f : 1f) * dfSp * (slow > 0 ? .5f : 1f) * (stag > 0 ? 0 : 1f);
    if (d < 1.4f && cool <= 0 && pc.Health > 0) { cool = 1.25f; atk = .55f; atkHit = false; }
    // Agarrão com quick-time (mesmas chances da web): distância < 1,12 m e fora do intervalo de ataque.
    if (grab.Grabbing) { if (to.sqrMagnitude > .01f) transform.rotation = Quaternion.LookRotation(to); if (model) model.SetSpeed(0); return; }
    if (d < 1.12f && cool <= 0 && pc.Health > 0 && pc.Grabbed <= 0 && Random.value < dt * .85f) {
     cool = 3f; atk = 0; grab.Begin(pc); HorrorAudio.I?.Groan(transform.position); return; }
    if (atk > 0) { atk -= dt; sp = 0; float k = 1f - atk / .55f;
     if (!atkHit && k > .5f) { atkHit = true; if (d < 1.75f) pc.TakeDamage(Damage); } }
    if (d < 13 && groan <= 0) { groan = Random.Range(3.5f, 8f); HorrorAudio.I?.Groan(transform.position); } }
   if (sp > 0 && pc.Health > 0) {
    if (think <= 0) { think = .45f;
     next = d < 7 && MapData.Los(transform.position, target) ? target : MapData.NextStep(transform.position, target) ?? target; }
    var dir = (next ?? target) - transform.position; dir.y = 0;
    if (dir.sqrMagnitude > .01f) {
     if (charge <= 0) transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(dir), dt * 6);
     if (cc && cc.enabled) cc.Move((dir.normalized * sp + Vector3.down) * dt); } }
   if (model) model.SetSpeed(sp); }
  float UpdateBoss(float dt, float d, Vector3 to, float dfSp, ref Vector3 target) {
   bool ph2 = Health < MaxHealth / 2f; chargeCd -= dt; target = pc.transform.position;
   if (stun > 0) { stun -= dt; transform.rotation = Quaternion.Euler(-16f, transform.eulerAngles.y, 0);
    if (stun <= 0) transform.rotation = Quaternion.Euler(0, transform.eulerAngles.y, 0);
    if (model) model.SetSpeed(0); return 0; }
   if (charge > 0) { charge -= dt;
    var step = chargeDir * ((ph2 ? 8.5f : 7f) * dfSp * dt);
    var ahead = transform.position + step + chargeDir * .55f; var tile = MapData.Tile(ahead);
    if (MapData.Solid(tile.x, tile.y)) { charge = 0; stun = 2.4f; HorrorAudio.I?.Slam(transform.position);
     GameManager.I.Say("Ele bateu e ficou ATORDOADO — mire na cabeça!", 2.4f); }
    else if (cc && cc.enabled) cc.Move(step + Vector3.down * dt);
    transform.rotation = Quaternion.LookRotation(chargeDir);
    if (d < 1.7f && !chargeHit) { chargeHit = true; pc.TakeDamage(Damage * 1.25f);
     var push = to.normalized * 1.3f; var pt = MapData.Tile(pc.transform.position + push);
     if (!MapData.Solid(pt.x, pt.y)) pc.Push(push); }
    if (model) model.SetSpeed(4f); return 0; }
   if (chargeCd <= 0 && d > 3.5f && d < 14f && pc.Health > 0 && MapData.Los(transform.position, pc.transform.position)) {
    chargeCd = (ph2 ? 4f : 6.5f) + Random.Range(0f, 2f); charge = 1.5f; chargeHit = false;
    chargeDir = to.normalized; HorrorAudio.I?.Roar(); return 0; }
   float sp = 0;
   if (d < 2.2f && cool <= 0 && pc.Health > 0) { cool = ph2 ? 1.4f : 1.9f; atk = .75f; atkHit = false; }
   if (atk > 0) { atk -= dt; float k = 1f - atk / .75f;
    transform.rotation = Quaternion.Euler(Mathf.Sin(Mathf.Clamp01(k) * Mathf.PI) * 26f, transform.eulerAngles.y, 0);
    if (!atkHit && k > .6f) { atkHit = true; if (d < 2.5f) pc.TakeDamage(Damage); } }
   else if (pc.Health > 0) sp = (ph2 ? 1.9f : 1.5f) * dfSp * (slow > 0 ? .5f : 1f);
   if (groan <= 0) { groan = Random.Range(2.5f, 5f); HorrorAudio.I?.Roar(transform.position); }
   return sp; }
  float UpdateButcher(float dt, float d, Vector3 to, float dfSp, ref Vector3 target) {
   target = pc.transform.position;
   if (grabT > 0) { // agarrão: segura o jogador (ele se solta apertando E/Espaço, ver PlayerController)
    grabT -= dt; pc.Grabbed = Mathf.Max(pc.Grabbed, grabT);
    if (to.sqrMagnitude > .01f) transform.rotation = Quaternion.LookRotation(to.normalized);
    if (grabT <= 0) { pc.TakeDamage(10f); cool = 1.6f; grabCd = 6f; }
    if (model) model.SetSpeed(0); return 0; }
   if (d < 1.5f && grabCd <= 0 && pc.Health > 0 && MapData.Los(transform.position, pc.transform.position)) {
    grabT = 1.6f; HorrorAudio.I?.Growl(transform.position); HorrorAudio.I?.Sting(.8f);
    GameManager.I.Say("O AÇOUGUEIRO te agarrou — aperte E várias vezes!", 2.2f); return 0; }
   float sp = 0;
   if (d < 2.0f && cool <= 0 && pc.Health > 0) { cool = 1.7f; atk = .6f; atkHit = false; HorrorAudio.I?.Cleaver(transform.position); }
   if (atk > 0) { atk -= dt; float k = 1f - atk / .6f; // cutelo: arco rápido à frente
    transform.rotation = Quaternion.Euler(Mathf.Sin(Mathf.Clamp01(k) * Mathf.PI) * 34f, transform.eulerAngles.y, 0);
    var cleaver = transform.Find("Cutelo");
    if (cleaver) cleaver.localRotation = Quaternion.Euler(-70f + Mathf.Clamp01(k) * 150f, 0, 0);
    if (!atkHit && k > .55f) { atkHit = true; if (d < 2.3f) pc.TakeDamage(Damage); } }
   else if (pc.Health > 0) sp = 1.65f * dfSp * (slow > 0 ? .5f : 1f) * (stag > 0 ? 0 : 1f);
   if (groan <= 0 && d < 13f) { groan = Random.Range(3f, 6f); HorrorAudio.I?.Growl(transform.position); }
   return sp; }
  Vector3 RandomPointInRoom() { var R = MapData.Rooms[Mathf.Max(0, home)].R;
   for (int k = 0; k < 12; k++) { int x = Random.Range(R.xMin, R.xMax), y = Random.Range(R.yMin, R.yMax);
    if (!MapData.Solid(x, y)) return MapData.W2(x, y); } return transform.position; }
  public void TakeDamage(int dmg, Vector3 at, bool legs) {
   if (Dead) return;
   if (!started) Start();
   if (Kind == Type.Boss && stun > 0) dmg *= 2; // atordoado: dano dobrado (web)
   Health -= dmg; stag = .3f; if (legs) slow = 4f;
   if (Sleeping) Wake();
   st = St.Chase; if (pc) lastKnown = pc.transform.position;
   BloodFx.Burst(at); HorrorAudio.I?.Hit(at);
   if (Health <= 0) { Dead = true; GameManager.I.Kills++; SlowMotion.Kill(Kind == Type.Boss || Kind == Type.Butcher); if (grab) grab.enabled = false; if (cc) cc.enabled = false;
    if (model) model.SetSpeed(0);
    if (Kind == Type.Boss) { HorrorAudio.I?.Sting(1f);
     GameManager.I.Say("O Patriarca caiu. A saída está livre — FUJA para o leste!", 4.2f); }
    if (Kind == Type.Butcher) { GameManager.I.EvButcherDown = true; HorrorAudio.I?.Sting(1f);
     GameManager.I.Say("O Açougueiro caiu entre as mesas da Sala de Jantar.", 4f); GameManager.I.Checkpoint("acougueiro"); } } }
 }
 public static class BloodFx {
  public static void Burst(Vector3 at) { var go = new GameObject("Blood"); go.transform.position = at;
   var ps = go.AddComponent<ParticleSystem>(); var main = ps.main;
   main.startColor = new Color(.5f, 0, .04f); main.startSpeed = 2.6f; main.startLifetime = .7f;
   main.gravityModifier = 1.4f; main.startSize = .06f;
   var em = ps.emission; em.SetBursts(new[] { new ParticleSystem.Burst(0, 70) });
   var sh = ps.shape; sh.shapeType = ParticleSystemShapeType.Sphere; sh.radius = .12f;
   var r = go.GetComponent<ParticleSystemRenderer>(); r.material = new Material(Shader.Find("Sprites/Default"));
   Object.Destroy(go, 1.2f); }
  public static void GlassShards(Vector3 at, Vector3 inward) { var go = new GameObject("Shards"); go.transform.position = at;
   var ps = go.AddComponent<ParticleSystem>(); var main = ps.main;
   main.startColor = new Color(.8f, .88f, 1f); main.startSpeed = 3.2f; main.startLifetime = .8f;
   main.gravityModifier = 1.6f; main.startSize = .035f;
   var em = ps.emission; em.SetBursts(new[] { new ParticleSystem.Burst(0, 60) });
   var sh = ps.shape; sh.shapeType = ParticleSystemShapeType.Cone; sh.angle = 32f; sh.radius = .25f;
   go.transform.rotation = Quaternion.LookRotation(inward);
   var r = go.GetComponent<ParticleSystemRenderer>(); r.material = new Material(Shader.Find("Sprites/Default"));
   Object.Destroy(go, 1.4f); }
 }
}
