using UnityEngine;
namespace MansaoSombria {
 /// V alterna 3ª pessoa (ombro, com colisão) → 1ª pessoa → clássica (câmera fixa por cômodo, estilo Alone in the Dark/RE). Q = giro 180°.
 public class CameraRig : MonoBehaviour {
  public enum CamMode { Third, First, Classic } public CamMode Mode; public float Yaw, Pitch;
  public float YawRef => Mode == CamMode.Classic ? classicRef : Yaw; Transform player; float classicRef, turn; int roomKey = -999; Vector3 fixedPos;
  void Start() { var p = FindObjectOfType<PlayerController>(); if (p) { player = p.transform; Yaw = player.eulerAngles.y; } }
  void LateUpdate() { if (!player) return; float dt = Time.deltaTime;
   if (Input.GetKeyDown(KeyCode.V)) { Mode = (CamMode)(((int)Mode + 1) % 3); roomKey = -999; var m = player.GetComponentInChildren<GlbModel>(true); if (m) m.gameObject.SetActive(Mode != CamMode.First);
    GameManager.I.Say("Câmera: " + (Mode == CamMode.Third ? "3ª pessoa" : Mode == CamMode.First ? "1ª pessoa" : "clássica"), 1.3f); }
   if (Input.GetKeyDown(KeyCode.Q)) turn = 180; if (turn > 0) { float s = Mathf.Min(turn, dt * 640); turn -= s; Yaw += s; }
   if (Mode != CamMode.Classic) { Yaw += Input.GetAxis("Mouse X") * 2.2f; Pitch = Mathf.Clamp(Pitch - Input.GetAxis("Mouse Y") * 2f, Mode == CamMode.First ? -65 : -25, Mode == CamMode.First ? 65 : 30); }
   var pc = player.GetComponent<PlayerController>();
   var head = player.position + Vector3.up * (pc ? pc.EyeHeight : 1.62f); var rot = Quaternion.Euler(Pitch, Yaw, 0);
   if (Mode == CamMode.First) transform.SetPositionAndRotation(head, rot);
   else if (Mode == CamMode.Third) { bool aim = Input.GetMouseButton(1);
    var want = head - rot * Vector3.forward * (aim ? 1.85f : 2.9f) + Quaternion.Euler(0, Yaw, 0) * Vector3.right * (aim ? .6f : .48f); var dir = want - head;
    if (Physics.SphereCast(head, .2f, dir.normalized, out var h, dir.magnitude, ~0, QueryTriggerInteraction.Ignore)) want = head + dir.normalized * Mathf.Max(.2f, h.distance - .1f);
    transform.position = Vector3.Lerp(transform.position, want, 1 - Mathf.Pow(.00002f, dt)); transform.rotation = rot; }
   else { var t = MapData.Tile(player.position); int ri = MapData.RoomAt(t);
    if (ri >= 0) { var R = MapData.Rooms[ri].R; int x0 = R.xMin, x1 = R.xMax - 1; if (x1 - x0 > 11) { x0 += (t.x - x0) / 10 * 10; x1 = Mathf.Min(x1, x0 + 9); } int key = ri * 100 + x0;
     if (key != roomKey) { roomKey = key; float best = -1;
      foreach (var c in new[] { new Vector2(x0, R.yMin), new Vector2(x1, R.yMin), new Vector2(x0, R.yMax - 1), new Vector2(x1, R.yMax - 1) }) {
       var p = MapData.W2(c.x + (c.x == x0 ? -.25f : .25f), c.y + (c.y == R.yMin ? -.25f : .25f)) + Vector3.up * (MapData.WallH - .3f); float d = Vector3.Distance(p, player.position); if (d > best) { best = d; fixedPos = p; } } } }
    transform.position = fixedPos; transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(player.position + Vector3.up * 1.1f - fixedPos), 1 - Mathf.Pow(.01f, dt));
    if (Mathf.Abs(Input.GetAxisRaw("Horizontal")) + Mathf.Abs(Input.GetAxisRaw("Vertical")) < .1f) { var d = player.position - fixedPos; classicRef = Mathf.Atan2(d.x, d.z) * Mathf.Rad2Deg; } } }
 }
}
