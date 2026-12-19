using System.Collections.Generic;
using UnityEngine;
namespace MansaoSombria {
 /// Zumbi: patrulha → alerta (ouve tiros/corrida) → perseguição com flanco (BFS em grade) → ataque. Manequim: só anda quando ninguém olha.
 [RequireComponent(typeof(CharacterController))]
 public class EnemyAI : MonoBehaviour {
  public enum Type { Zombie, Mannequin } public Type Kind; public int Health = 5; public float Height = 1.85f; public bool Dead { get; private set; }
  public static readonly List<EnemyAI> All = new List<EnemyAI>(); enum St { Patrol, Alert, Chase } St st;
  PlayerController pc; CharacterController cc; GlbModel model; Renderer[] rends; Vector3 lastKnown, wp; Vector3? next; float cool, atk, stag, slow, think, wait, lost, groan, fall; int side, home;
  void OnEnable() { All.Add(this); MapData.Noise += Hear; } void OnDisable() { All.Remove(this); MapData.Noise -= Hear; }
  void Start() { pc = FindObjectOfType<PlayerController>(); cc = GetComponent<CharacterController>(); model = GetComponentInChildren<GlbModel>(); side = Random.value < .5f ? -1 : 1;
   home = MapData.RoomAt(MapData.Tile(transform.position)); groan = Random.Range(2f, 8f); wp = transform.position; if (Kind == Type.Mannequin) { Health = 7; Height = 1.8f; } }
  void Hear(Vector3 p, float r) { if (Dead || Kind != Type.Zombie) return; float d = Vector3.Distance(p, transform.position); if (d < r) { lastKnown = p; st = d < r * .5f ? St.Chase : St.Alert; lost = 0; } }
  bool Seen(float d) { if (rends == null || rends.Length == 0) rends = GetComponentsInChildren<Renderer>(); bool vis = false; foreach (var r in rends) if (r.isVisible) { vis = true; break; }
   return vis && MapData.Los(pc.transform.position, transform.position) && (pc.LightOn || d < 4.5f); }
  void Update() { float dt = Time.deltaTime;
   if (Dead) { if (fall < 1) { fall = Mathf.Min(1, fall + dt * 1.7f); transform.rotation = Quaternion.Euler(-90 * Mathf.SmoothStep(0, 1, fall), transform.eulerAngles.y, 0); } return; }
   if (!pc) return; cool -= dt; stag -= dt; slow -= dt; think -= dt; groan -= dt;
   var to = pc.transform.position - transform.position; to.y = 0; float d = to.magnitude, sp = 0; var target = transform.position;
   if (Kind == Type.Mannequin) { if (!Seen(d) && d < 18 && pc.Health > 0) { sp = 2.7f; target = pc.transform.position; } if (d < 1.25f && cool <= 0) { cool = 1.4f; pc.TakeDamage(20); } }
   else { bool sees = pc.Health > 0 && d < (pc.LightOn ? 16 : 7) && (d < 3.5f || Vector3.Dot(transform.forward, to.normalized) > -.1f) && MapData.Los(transform.position, pc.transform.position);
    if (sees) { st = St.Chase; lastKnown = pc.transform.position; lost = 0; } else if (st == St.Chase && (lost += dt) > 4) st = St.Alert;
    if (st == St.Alert && Vector3.Distance(lastKnown, transform.position) < .9f) { st = St.Patrol; wait = 2.5f; }
    if (st == St.Chase) { target = pc.transform.position; if (d > 3) target += Vector3.Cross(Vector3.up, to.normalized) * side * 1.4f; sp = 1.3f; }
    else if (st == St.Alert) { target = lastKnown; sp = 1f; }
    else { if ((wait -= dt) <= 0) { wait = Random.Range(2f, 6f); wp = RandomPointInRoom(); } target = wp; sp = Vector3.Distance(wp, transform.position) > .6f ? .55f : 0; }
    sp *= (GameManager.I.PowerOn ? 1.15f : 1) * (slow > 0 ? .5f : 1) * (stag > 0 ? 0 : 1);
    if (d < 1.4f && cool <= 0 && pc.Health > 0) { cool = 1.25f; atk = .55f; }
    if (atk > 0) { atk -= dt; sp = 0; if (atk < .27f && atk + dt >= .27f && d < 1.75f) pc.TakeDamage(14); }
    if (d < 13 && groan <= 0) { groan = Random.Range(3.5f, 8f); HorrorAudio.I?.Groan(transform.position); } }
   if (sp > 0) { if (think <= 0) { think = .45f; next = d < 7 && MapData.Los(transform.position, target) ? target : MapData.NextStep(transform.position, target) ?? target; }
    var dir = (next ?? target) - transform.position; dir.y = 0;
    if (dir.sqrMagnitude > .01f) { transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(dir), dt * 6); cc.Move((dir.normalized * sp + Vector3.down) * dt); } }
   if (model) model.SetSpeed(sp); }
  Vector3 RandomPointInRoom() { var R = MapData.Rooms[Mathf.Max(0, home)].R; for (int k = 0; k < 12; k++) { int x = Random.Range(R.xMin, R.xMax), y = Random.Range(R.yMin, R.yMax); if (!MapData.Solid(x, y)) return MapData.W2(x, y); } return transform.position; }
  public void TakeDamage(int dmg, Vector3 at, bool legs) { if (Dead) return; Health -= dmg; stag = .3f; if (legs) slow = 4; st = St.Chase; lastKnown = pc.transform.position; BloodFx.Burst(at); HorrorAudio.I?.Hit(at);
   if (Health <= 0) { Dead = true; GameManager.I.Kills++; cc.enabled = false; if (model) model.SetSpeed(0); } }
 }
 public static class BloodFx {
  public static void Burst(Vector3 at) { var go = new GameObject("Blood"); go.transform.position = at; var ps = go.AddComponent<ParticleSystem>(); var main = ps.main;
   main.startColor = new Color(.5f, 0, .04f); main.startSpeed = 2.6f; main.startLifetime = .7f; main.gravityModifier = 1.4f; main.startSize = .06f;
   var em = ps.emission; em.SetBursts(new[] { new ParticleSystem.Burst(0, 70) }); var sh = ps.shape; sh.shapeType = ParticleSystemShapeType.Sphere; sh.radius = .12f;
   var r = go.GetComponent<ParticleSystemRenderer>(); r.material = new Material(Shader.Find("Sprites/Default")); Object.Destroy(go, 1.2f); }
 }
}
