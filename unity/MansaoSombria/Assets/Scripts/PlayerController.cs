using UnityEngine;
namespace MansaoSombria {
 /// Movimento relativo à câmera, corrida, agachar em silêncio (C/Ctrl: passos mudos, não acorda
 /// adormecidos), mira com laser + auto-mira (ângulo pela dificuldade), recarga, dano localizado,
 /// cura, lanterna. Dano recebido escala pela dificuldade; agarrão do Açougueiro imobiliza.
 [RequireComponent(typeof(CharacterController))]
 public class PlayerController : MonoBehaviour {
  public float Walk = 2.2f, Run = 4.3f, SneakSpeed = 1.15f, Health = 100f;
  public int Ammo = 6, Reserve, Herbs, Pills;
  public bool HasBronze, HasSilver, HasExitKey, HasFuse, LightOn = true;
  public bool Sneak { get; private set; }
  public float Grabbed; // segundos restantes do agarrão (EnemyAI.Butcher escreve; E/Espaço encurta)
  public float EyeHeight => Mathf.Lerp(1.62f, 1.18f, crouchW);
  public bool Aiming { get; private set; } public bool Reloading => reload > 0;
  public Vector3 AimDir { get; private set; } = Vector3.forward;
  CharacterController cc; CameraRig rig; Light flash; LineRenderer laser; GlbModel model;
  float cool, reload, stepT, aimT, vy, crouchW;
  void Start() { cc = GetComponent<CharacterController>(); rig = FindObjectOfType<CameraRig>();
   flash = GetComponentInChildren<Light>(); model = GetComponentInChildren<GlbModel>();
   laser = gameObject.AddComponent<LineRenderer>(); laser.widthMultiplier = .012f;
   laser.material = new Material(Shader.Find("Sprites/Default"));
   laser.startColor = laser.endColor = new Color(1, .1f, .05f, .8f); laser.positionCount = 2; laser.enabled = false;
   GameManager.I.LoadCheckpoint(this); }
  public void ToggleSneak() { Sneak = !Sneak;
   GameManager.I.Say(Sneak ? "Em silêncio: passos mudos, zumbis adormecidos não acordam." : "Andando normal.", 1.6f); }
  public void Push(Vector3 delta) { if (cc) cc.Move(delta); } // empurrão da investida do Patriarca
  void Update() {
   if (Health <= 0 || GameManager.DocOpen != null || GameManager.PadOpen || GameManager.MenuOpen) return;
   float dt = Time.deltaTime; cool -= dt; aimT -= dt;
   if (reload > 0 && (reload -= dt) <= 0) { int n = Mathf.Min(6 - Ammo, Reserve); Ammo += n; Reserve -= n; }
   if (Input.GetKeyDown(KeyCode.C) || Input.GetKeyDown(KeyCode.LeftControl)) ToggleSneak();
   crouchW = Mathf.Lerp(crouchW, Sneak ? 1f : 0f, 1f - Mathf.Pow(.003f, dt));
   if (cc) { cc.height = Mathf.Lerp(1.8f, 1.25f, crouchW); cc.center = Vector3.up * (cc.height / 2f); }
   if (model) { var p = model.transform.localPosition; model.transform.localPosition = new Vector3(p.x, -.26f * crouchW, p.z); }
   bool grabbed = Grabbed > 0;
   if (grabbed) { Grabbed -= dt;
    if (Input.GetKeyDown(KeyCode.E) || Input.GetKeyDown(KeyCode.Space)) { Grabbed -= .35f; EnemyAI.Butcher?.Struggle(.35f); }
    if (model) model.SetSpeed(0); UpdateLaser(); return; }
   var inp = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
   if (inp.sqrMagnitude > 1) inp.Normalize();
   Aiming = (Input.GetMouseButton(1) || aimT > 0) && reload <= 0;
   bool run = Input.GetKey(KeyCode.LeftShift) && !Aiming && !Sneak;
   var yaw = Quaternion.Euler(0, rig ? rig.YawRef : transform.eulerAngles.y, 0);
   var move = yaw * new Vector3(inp.x, 0, inp.y);
   float speed = move.magnitude * (run ? Run : Aiming ? 1.5f : Sneak ? SneakSpeed : Walk) * (Health < 30 ? .85f : 1f);
   vy = cc.isGrounded ? -1f : vy - 9.8f * dt; cc.Move((move.normalized * speed + Vector3.up * vy) * dt);
   if (rig && rig.Mode == CameraRig.CamMode.First) transform.rotation = Quaternion.Euler(0, rig.Yaw, 0);
   else if (Aiming) { var t = AutoAim();
    var dir = t ? t.transform.position - transform.position
     : rig ? Quaternion.Euler(0, rig.Yaw, 0) * Vector3.forward : transform.forward; dir.y = 0;
    if (dir.sqrMagnitude > .01f) transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(dir), dt * 14); }
   else if (move.sqrMagnitude > .01f) transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(move), dt * 10);
   if (speed > .1f && (stepT -= dt * speed / 2.2f) <= 0) { stepT = .5f;
    if (Sneak) HorrorAudio.I?.QuietStep(transform.position); // sem ruído: MakeNoise não é chamado
    else { HorrorAudio.I?.Footstep(transform.position, run); MapData.MakeNoise(transform.position, run ? 8 : 3); } }
   if (model) model.SetSpeed(speed);
   if (Input.GetMouseButtonDown(0) || Input.GetKeyDown(KeyCode.Space)) Shoot();
   if (Input.GetKeyDown(KeyCode.R)) Reload(); if (Input.GetKeyDown(KeyCode.E)) Interact();
   if (Input.GetKeyDown(KeyCode.H)) Heal();
   if (Input.GetKeyDown(KeyCode.F)) { LightOn = !LightOn; if (flash) flash.enabled = LightOn; }
   UpdateLaser(); }
  EnemyAI AutoAim() { EnemyAI best = null; float bs = 1e9f;
   var fw = rig ? Quaternion.Euler(0, rig.Yaw, 0) * Vector3.forward : transform.forward;
   float lim = (rig && rig.Mode == CameraRig.CamMode.First ? 6f : 32f) * Difficulty.Current.Aim;
   foreach (var e in EnemyAI.All) { if (e.Dead) continue;
    var d = e.transform.position - transform.position; d.y = 0;
    float dist = d.magnitude, ang = Vector3.Angle(fw, d);
    if (dist > 18 || ang > lim || !MapData.Los(transform.position, e.transform.position)) continue;
    float s = ang * .1f + dist; if (s < bs) { bs = s; best = e; } }
   return best; }
  Vector3 Muzzle => transform.position + Vector3.up * (1.42f - .3f * crouchW) + transform.right * .22f + transform.forward * .35f;
  void UpdateLaser() { laser.enabled = Aiming; var t = AutoAim(); var o = Muzzle;
   AimDir = t ? (t.transform.position + Vector3.up * t.Height * .62f - o).normalized
    : rig ? rig.transform.forward : transform.forward;
   if (flash && rig && rig.Mode != CameraRig.CamMode.First)
    flash.transform.rotation = Quaternion.LookRotation(Aiming ? AimDir : transform.forward + Vector3.down * .12f);
   if (!laser.enabled) return;
   float L = Physics.Raycast(o, AimDir, out var h, 25f) ? h.distance : 25f;
   laser.SetPosition(0, o); laser.SetPosition(1, o + AimDir * L); }
  void Shoot() { if (cool > 0 || reload > 0) return;
   if (Ammo <= 0) { if (Reserve > 0) Reload(); else GameManager.I.Say("Sem munição! Fuja ou encontre mais."); return; }
   Ammo--; GameManager.I.Shots++; cool = .32f; aimT = 1.6f; Aiming = true; UpdateLaser();
   HorrorAudio.I?.Shot(); MapData.MakeNoise(transform.position, 24); // tiro acorda adormecidos no raio
   if (Physics.Raycast(Muzzle, AimDir, out var hit, 30f)) {
    var e = hit.collider.GetComponentInParent<EnemyAI>(); if (!e) return;
    float k = (hit.point.y - e.transform.position.y) / e.Height;
    bool head = k > .8f;
    e.TakeDamage(head ? (e.Kind == EnemyAI.Type.Zombie || e.Kind == EnemyAI.Type.Dog ? 5 : 3) : k < .38f ? 1 : 2, hit.point, k < .38f);
    if (head) GameManager.I.Say("Tiro na cabeça!", 1.1f); } }
  public void Reload() { if (reload > 0 || Ammo >= 6 || Reserve <= 0) return; reload = 1.3f; HorrorAudio.I?.Click(); }
  void Interact() { Interactable best = null; float bd = 1.9f;
   foreach (var c in Physics.OverlapSphere(transform.position + Vector3.up, 1.9f, ~0, QueryTriggerInteraction.Collide)) {
    var i = c.GetComponentInParent<Interactable>(); if (!i) continue;
    float d = Vector3.Distance(c.ClosestPoint(transform.position + Vector3.up), transform.position + Vector3.up);
    if (d < bd) { bd = d; best = i; } }
   if (best) best.Use(this); else GameManager.I.Say("Nada para usar aqui.", 1.4f); }
  public void TakeDamage(float d) { if (Health <= 0) return;
   Health -= d * Difficulty.Current.Damage; HorrorAudio.I?.Hurt();
   BloodFx.Burst(transform.position + Vector3.up * 1.2f);
   if (Health <= 0) { Health = 0; transform.rotation *= Quaternion.Euler(-80, 0, 0); GameManager.I.GameOver(); } }
  public void Heal() { if (Health >= 100) return;
   if (Herbs > 0) { Herbs--; Health = Mathf.Min(100, Health + 45); }
   else if (Pills > 0) { Pills--; Health = Mathf.Min(100, Health + 25); } }
 }
}
