using UnityEngine;
namespace MansaoSombria {
 /// Movimento relativo à câmera, corrida, mira com laser + auto-mira, recarga, dano localizado, cura, lanterna.
 [RequireComponent(typeof(CharacterController))]
 public class PlayerController : MonoBehaviour {
  public float Walk = 2.2f, Run = 4.3f, Health = 100f; public int Ammo = 6, Reserve, Herbs, Pills;
  public bool HasBronze, HasSilver, HasExitKey, HasFuse, LightOn = true;
  public bool Aiming { get; private set; } public bool Reloading => reload > 0; public Vector3 AimDir { get; private set; } = Vector3.forward;
  CharacterController cc; CameraRig rig; Light flash; LineRenderer laser; GlbModel model; float cool, reload, stepT, aimT, vy;
  void Start() { cc = GetComponent<CharacterController>(); rig = FindObjectOfType<CameraRig>(); flash = GetComponentInChildren<Light>(); model = GetComponentInChildren<GlbModel>();
   laser = gameObject.AddComponent<LineRenderer>(); laser.widthMultiplier = .012f; laser.material = new Material(Shader.Find("Sprites/Default")); laser.startColor = laser.endColor = new Color(1, .1f, .05f, .8f); laser.positionCount = 2; laser.enabled = false;
   GameManager.I.LoadCheckpoint(this); }
  void Update() {
   if (Health <= 0 || GameManager.DocOpen != null || GameManager.PadOpen) return; float dt = Time.deltaTime; cool -= dt; aimT -= dt;
   if (reload > 0 && (reload -= dt) <= 0) { int n = Mathf.Min(6 - Ammo, Reserve); Ammo += n; Reserve -= n; }
   var inp = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical")); if (inp.sqrMagnitude > 1) inp.Normalize();
   Aiming = (Input.GetMouseButton(1) || aimT > 0) && reload <= 0; bool run = Input.GetKey(KeyCode.LeftShift) && !Aiming;
   var yaw = Quaternion.Euler(0, rig ? rig.YawRef : transform.eulerAngles.y, 0); var move = yaw * new Vector3(inp.x, 0, inp.y);
   float speed = move.magnitude * (run ? Run : Aiming ? 1.5f : Walk) * (Health < 30 ? .85f : 1f);
   vy = cc.isGrounded ? -1f : vy - 9.8f * dt; cc.Move((move.normalized * speed + Vector3.up * vy) * dt);
   if (rig && rig.Mode == CameraRig.CamMode.First) transform.rotation = Quaternion.Euler(0, rig.Yaw, 0);
   else if (Aiming) { var t = AutoAim(); var dir = t ? t.transform.position - transform.position : rig ? Quaternion.Euler(0, rig.Yaw, 0) * Vector3.forward : transform.forward; dir.y = 0;
    if (dir.sqrMagnitude > .01f) transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(dir), dt * 14); }
   else if (move.sqrMagnitude > .01f) transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(move), dt * 10);
   if (speed > .1f && (stepT -= dt * speed / 2.2f) <= 0) { stepT = .5f; HorrorAudio.I?.Footstep(transform.position, run); MapData.MakeNoise(transform.position, run ? 8 : 3); }
   if (model) model.SetSpeed(speed);
   if (Input.GetMouseButtonDown(0) || Input.GetKeyDown(KeyCode.Space)) Shoot();
   if (Input.GetKeyDown(KeyCode.R)) Reload(); if (Input.GetKeyDown(KeyCode.E)) Interact(); if (Input.GetKeyDown(KeyCode.H)) Heal();
   if (Input.GetKeyDown(KeyCode.F)) { LightOn = !LightOn; if (flash) flash.enabled = LightOn; }
   UpdateLaser(); }
  EnemyAI AutoAim() { EnemyAI best = null; float bs = 1e9f; var fw = rig ? Quaternion.Euler(0, rig.Yaw, 0) * Vector3.forward : transform.forward;
   foreach (var e in EnemyAI.All) { if (e.Dead) continue; var d = e.transform.position - transform.position; d.y = 0; float dist = d.magnitude, ang = Vector3.Angle(fw, d);
    if (dist > 18 || ang > (rig && rig.Mode == CameraRig.CamMode.First ? 6 : 32) || !MapData.Los(transform.position, e.transform.position)) continue; float s = ang * .1f + dist; if (s < bs) { bs = s; best = e; } }
   return best; }
  Vector3 Muzzle => transform.position + Vector3.up * 1.42f + transform.right * .22f + transform.forward * .35f;
  void UpdateLaser() { laser.enabled = Aiming; var t = AutoAim(); var o = Muzzle;
   AimDir = t ? (t.transform.position + Vector3.up * t.Height * .62f - o).normalized : rig ? rig.transform.forward : transform.forward;
   if (flash && rig && rig.Mode != CameraRig.CamMode.First) flash.transform.rotation = Quaternion.LookRotation(Aiming ? AimDir : transform.forward + Vector3.down * .12f);
   if (!laser.enabled) return; float L = Physics.Raycast(o, AimDir, out var h, 25f) ? h.distance : 25f; laser.SetPosition(0, o); laser.SetPosition(1, o + AimDir * L); }
  void Shoot() { if (cool > 0 || reload > 0) return; if (Ammo <= 0) { if (Reserve > 0) Reload(); else GameManager.I.Say("Sem munição! Fuja ou encontre mais."); return; }
   Ammo--; GameManager.I.Shots++; cool = .32f; aimT = 1.6f; Aiming = true; UpdateLaser(); HorrorAudio.I?.Shot(); MapData.MakeNoise(transform.position, 24);
   if (Physics.Raycast(Muzzle, AimDir, out var hit, 30f)) { var e = hit.collider.GetComponentInParent<EnemyAI>(); if (!e) return;
    float k = (hit.point.y - e.transform.position.y) / e.Height; e.TakeDamage(k > .8f ? (e.Kind == EnemyAI.Type.Zombie ? 5 : 3) : k < .38f ? 1 : 2, hit.point, k < .38f);
    if (k > .8f) GameManager.I.Say("Tiro na cabeça!", 1.1f); } }
  public void Reload() { if (reload > 0 || Ammo >= 6 || Reserve <= 0) return; reload = 1.3f; HorrorAudio.I?.Click(); }
  void Interact() { Interactable best = null; float bd = 1.9f;
   foreach (var c in Physics.OverlapSphere(transform.position + Vector3.up, 1.9f, ~0, QueryTriggerInteraction.Collide)) { var i = c.GetComponentInParent<Interactable>(); if (!i) continue;
    float d = Vector3.Distance(c.ClosestPoint(transform.position + Vector3.up), transform.position + Vector3.up); if (d < bd) { bd = d; best = i; } }
   if (best) best.Use(this); else GameManager.I.Say("Nada para usar aqui.", 1.4f); }
  public void TakeDamage(float d) { if (Health <= 0) return; Health -= d; HorrorAudio.I?.Hurt(); BloodFx.Burst(transform.position + Vector3.up * 1.2f);
   if (Health <= 0) { Health = 0; transform.rotation *= Quaternion.Euler(-80, 0, 0); GameManager.I.GameOver(); } }
  public void Heal() { if (Health >= 100) return; if (Herbs > 0) { Herbs--; Health = Mathf.Min(100, Health + 45); } else if (Pills > 0) { Pills--; Health = Mathf.Min(100, Health + 25); } }
 }
}
