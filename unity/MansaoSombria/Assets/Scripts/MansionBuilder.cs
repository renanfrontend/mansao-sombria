using UnityEngine;
namespace MansaoSombria {
 /// Gera a mansão por código a partir de MapData (mesma planta, cômodos, itens e inimigos da versão web)
 /// e instancia personagens/props GLB via glTFast (StreamingAssets/Models). Coloque com GameManager num GameObject e aperte Play.
 public class MansionBuilder : MonoBehaviour {
  Material wall, brick, wood, marble, stone, dark, brass, steel, glass, paper;
  static Material Mat(Color c, float smooth = .15f, bool emit = false) { var m = new Material(Shader.Find("Standard")) { color = c }; m.SetFloat("_Glossiness", smooth);
   if (emit) { m.EnableKeyword("_EMISSION"); m.SetColor("_EmissionColor", c * 1.6f); } return m; }
  static GameObject Box(Vector3 p, Vector3 s, Material m, string n = "Box", Transform parent = null) { var g = GameObject.CreatePrimitive(PrimitiveType.Cube); g.name = n;
   g.transform.position = p; g.transform.localScale = s; g.GetComponent<Renderer>().sharedMaterial = m; if (parent) g.transform.SetParent(parent, true); return g; }
  void Awake() {
   wall = Mat(new Color(.11f, .2f, .19f)); brick = Mat(new Color(.45f, .33f, .28f)); wood = Mat(new Color(.33f, .21f, .12f), .25f); marble = Mat(new Color(.6f, .57f, .54f), .7f);
   stone = Mat(new Color(.3f, .28f, .26f)); dark = Mat(new Color(.12f, .08f, .05f)); brass = Mat(new Color(.79f, .64f, .35f), .75f); steel = Mat(new Color(.35f, .38f, .43f), .6f);
   glass = Mat(new Color(.25f, .35f, .55f), .9f, true); paper = Mat(new Color(.85f, .79f, .64f));
   float T = MapData.T, WH = MapData.WallH;
   foreach (var r in MapData.Rooms) { var a = MapData.W2(r.R.xMin, r.R.yMin); var b = MapData.W2(r.R.xMax - 1, r.R.yMax - 1);
    Box((a + b) / 2 + Vector3.down * .05f, new Vector3(r.R.width * T, .1f, r.R.height * T), r.Floor == "marble" ? marble : r.Floor == "stone" ? stone : wood, "Piso " + r.Name); }
   Box(new Vector3(0, WH + .05f, 0), new Vector3(MapData.W * T, .1f, MapData.H * T), dark, "Teto");
   for (int y = 0; y < MapData.H; y++) for (int x = 0; x < MapData.W; x++) { char c = MapData.Map[y][x]; var p = MapData.W2(x, y);
    if (c == '#') { bool b = false; for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) { int ri = MapData.RoomAt(new Vector2Int(x + dx, y + dy));
       if (ri >= 0) { var n = MapData.Rooms[ri].Name; if (n == "Porão" || n == "Garagem" || n == "Casa de Máquinas") b = true; } }
     Box(p + Vector3.up * WH / 2, new Vector3(T, WH, T), b ? brick : wall, "Parede"); continue; }
    if (MapData.RoomAt(new Vector2Int(x, y)) < 0) Box(p + Vector3.down * .05f, new Vector3(T, .1f, T), wood, "Soleira");
    if (c == 'D' || c == 'S' || c == 'E') { Box(p + Vector3.up * 3.1f, new Vector3(T, .6f, T), wall, "Verga");
     var pivot = new GameObject("Porta " + c).transform; pivot.position = p + new Vector3(0, 0, -T / 2);
     Box(p + Vector3.up * 1.4f, new Vector3(.1f, 2.8f, T - .04f), c == 'S' ? steel : c == 'D' ? wood : dark, "Folha", pivot);
     var it = pivot.gameObject.AddComponent<Interactable>(); it.DoorChar = c; it.Type = c == 'D' ? Interactable.Kind.DoorBronze : c == 'S' ? Interactable.Kind.DoorSilver : Interactable.Kind.DoorExit; }
    else if (c == 'G') Box(p + Vector3.up * .6f, new Vector3(1.5f, 1.2f, 1f), steel, "Gerador").AddComponent<Interactable>().Type = Interactable.Kind.Generator; }
   // Porta da frente (trancada), cofre (0315), relógio parado às 3h15, lareira, janelas com luar
   Box(MapData.W2(1, 3) + new Vector3(-T / 2 + .08f, 1.38f, 0), new Vector3(.1f, 2.75f, 1.8f), dark, "Porta da frente").AddComponent<Interactable>().Type = Interactable.Kind.FrontDoor;
   Box(MapData.W2(24.5f, 1) + new Vector3(0, .55f, -T / 2 + .42f), new Vector3(.9f, 1.1f, .8f), steel, "Cofre").AddComponent<Interactable>().Type = Interactable.Kind.Safe;
   Box(MapData.W2(6.4f, 6) + new Vector3(0, 1.25f, T / 2 + .25f), new Vector3(.7f, 2.5f, .4f), dark, "Relógio").AddComponent<Interactable>().Type = Interactable.Kind.Clock;
   Box(MapData.W2(4.5f, 1) + new Vector3(0, 1.3f, -T / 2 + .32f), new Vector3(2.6f, .14f, .62f), marble, "Lareira");
   Light("Lareira", MapData.W2(4.5f, 1) + new Vector3(0, .75f, 0), 9, 2.2f, new Color(1, .48f, .16f), true);
   foreach (var x in new[] { 2f, 11.5f, 13.7f, 21.5f, 31f, 35f }) Box(MapData.W2(x, 1) + new Vector3(0, 1.8f, -T / 2 + .02f), new Vector3(1.3f, 2.1f, .02f), glass, "Janela");
   // Janelas dos corredores (cães zumbis e corvo da Sobrevivência v3): norte olhando p/ +z, sul p/ -z.
   foreach (var x in new[] { 20f, 35f }) { var w = Box(MapData.W2(x, 7) + new Vector3(0, 1.8f, -T / 2 + .02f), new Vector3(1.3f, 2.1f, .02f), glass, "Janela"); w.transform.rotation = Quaternion.Euler(0, 0, 0); }
   foreach (var x in new[] { 2f, 17f }) { var w = Box(MapData.W2(x, 17) + new Vector3(0, 1.8f, T / 2 - .02f), new Vector3(1.3f, 2.1f, .02f), glass, "Janela"); w.transform.rotation = Quaternion.Euler(0, 180, 0); }
   foreach (var p in new[] { new Vector2(3.6f, 3.2f), new Vector2(20, 7.5f), new Vector2(12, 3), new Vector2(20, 16.5f) }) Light("Chandelier", MapData.W2(p.x, p.y) + Vector3.up * (WH - .75f), 12, 1.6f, new Color(1, .72f, .4f), false);
   // Itens e documentos (mesmas posições da web)
   Item(2.1f,4.6f,Interactable.Kind.Doc,doc:"note");Item(1.4f,10.9f,Interactable.Kind.BronzeKey);Item(8f,7.7f,Interactable.Kind.Ammo,amount:6);Item(9f,13.4f,Interactable.Kind.Herb);Item(11.9f,3.5f,Interactable.Kind.Fuse);Item(12.4f,3.75f,Interactable.Kind.Doc,doc:"d1");Item(18f,17.2f,Interactable.Kind.Ammo,amount:6);Item(37.3f,13.4f,Interactable.Kind.SilverKey);Item(28.3f,13.4f,Interactable.Kind.Herb);Item(31.2f,21.5f,Interactable.Kind.Ammo,amount:8);Item(16.9f,12.15f,Interactable.Kind.Doc,doc:"d2");Item(19f,19.75f,Interactable.Kind.Doc,doc:"d3");Item(20.6f,3.1f,Interactable.Kind.Doc,doc:"carta");Item(29.6f,11f,Interactable.Kind.Doc,doc:"jornal");Item(7.6f,22.2f,Interactable.Kind.Pills);Item(31.2f,19.7f,Interactable.Kind.Pills);Item(14.5f,20.5f,Interactable.Kind.Ammo,amount:6);
   // Jogador (Soldier GLB) + lanterna + câmera (CameraRig) + áudio
   var player = new GameObject("Jogador"); player.transform.SetPositionAndRotation(MapData.W2(2.4f, 3) + Vector3.up * .1f, Quaternion.Euler(0, 90, 0));
   var cc = player.AddComponent<CharacterController>(); cc.height = 1.8f; cc.radius = .34f; cc.center = Vector3.up * .9f;
   Model(player.transform, "soldier.glb", 1.8f, true, new Color(.4f, .38f, .32f));
   var fl = Light("Lanterna", Vector3.zero, 32, 4.6f, new Color(1, .96f, .88f), true); fl.type = LightType.Spot; fl.spotAngle = 57; fl.shadows = LightShadows.Soft;
   fl.transform.SetParent(player.transform, false); fl.transform.localPosition = new Vector3(.15f, 1.4f, .3f);
   player.AddComponent<PlayerController>();
   player.AddComponent<Inventory>().InkRibbons = 0; // sem máquina de escrever na planta do Unity, a fita não ocupa espaço
   player.AddComponent<BackpackUi>();
   gameObject.AddComponent<TouchControls>(); gameObject.AddComponent<SlowMotion>(); gameObject.AddComponent<NoirHud>();
   var cam = new GameObject("Main Camera") { tag = "MainCamera" }; var c0 = cam.AddComponent<Camera>(); c0.nearClipPlane = .05f; c0.fieldOfView = 62;
   cam.AddComponent<AudioListener>(); cam.AddComponent<CameraRig>(); cam.AddComponent<HorrorAudio>(); cam.AddComponent<SurvivalDirector>(); cam.AddComponent<SepiaEffect>();
   RenderSettings.ambientLight = new Color(.05f, .06f, .08f); RenderSettings.fog = true; RenderSettings.fogMode = FogMode.ExponentialSquared; RenderSettings.fogColor = new Color(.02f, .03f, .05f); RenderSettings.fogDensity = .055f;
   // Inimigos: zumbis (Sketchfab) e manequins (Xbot) — mesma lista da web
   var spawns = new[] { ('z', 17f, 7.5f), ('z', 30f, 8f), ('z', 13f, 16.5f), ('z', 25f, 16.5f), ('z', 37f, 11f), ('z', 22f, 20.5f), ('z', 23f, 4.2f), ('m', 9f, 16.5f), ('m', 34f, 19.8f) };
   for (int idx = 0; idx < spawns.Length; idx++) { var (t, x, y) = spawns[idx]; // idx 0/2/4/6 = adormecidos (SLEEP)
    var e = new GameObject(t == 'z' ? "Zumbi" : "Manequim"); e.transform.position = MapData.W2(x, y) + Vector3.up * .1f;
    var ec = e.AddComponent<CharacterController>(); ec.height = 1.8f; ec.radius = .34f; ec.center = Vector3.up * .9f;
    if (t == 'z') Model(e.transform, "zombie.glb", 1.85f, false, new Color(.55f, .55f, .5f)); else Model(e.transform, "xbot.glb", 1.8f, false, new Color(.85f, .7f, .6f), "idle", "walk", "run");
    var ai = e.AddComponent<EnemyAI>(); ai.Kind = t == 'z' ? EnemyAI.Type.Zombie : EnemyAI.Type.Mannequin; ai.Index = idx; }
   // Props GLB reais (Sketchfab/Khronos) com colisão aproximada
   Prop("car.glb", 33, 3, 95, 4.6f, 0, 0, new Vector3(2, 1.4f, 4.6f)); Prop("living-room.glb", 25.6f, 12, 90, 5.2f, 0, 0, new Vector3(2.2f, 1, 4.6f));
   Prop("sofa.glb", 4.5f, 3.5f, 180, 2.3f, 0, 0, new Vector3(2.3f, 1, 1)); Prop("corset.glb", 8.8f, 10.9f, -30, 0, 1.7f); Prop("camera.glb", 18, 1.6f, 35, 0, 1.7f);
   Prop("haunted-house.glb", 14.5f, 4.3f, 0, 1.1f, 0, .95f); Prop("lantern.glb", 11.1f, 3.4f, 0, 0, .55f, .82f); Prop("skull.glb", 20.5f, 22.2f, -17, 0, .28f, .9f);
   foreach (var (x, y, r) in new[] { (14.7f, 11.2f, 0f), (16f, 11.2f, 0f), (17.3f, 11.2f, 0f), (14.7f, 12.8f, 180f), (16f, 12.8f, 180f), (17.3f, 12.8f, 180f) }) Prop("chair.glb", x, y, r, 0, 1.05f);
   Box(MapData.W2(16, 12) + Vector3.up * .8f, new Vector3(4.6f, .07f, 1.3f), dark, "Mesa de jantar"); }
  Light Light(string n, Vector3 p, float range, float i, Color c, bool on) { var l = new GameObject(n).AddComponent<Light>(); l.type = LightType.Point; l.range = range; l.intensity = i; l.color = c; l.transform.position = p; l.enabled = on; return l; }
  void Item(float tx, float ty, Interactable.Kind k, string doc = null, int amount = 6) { var g = GameObject.CreatePrimitive(PrimitiveType.Sphere); g.name = k + (doc ?? "");
   g.transform.position = MapData.W2(tx, ty) + Vector3.up * .35f; g.transform.localScale = Vector3.one * (k == Interactable.Kind.Doc ? .22f : .28f);
   g.GetComponent<Renderer>().sharedMaterial = k == Interactable.Kind.Doc ? paper : brass; g.GetComponent<Collider>().isTrigger = true;
   var it = g.AddComponent<Interactable>(); it.Type = k; it.DocId = doc; it.Amount = amount; }
  void Model(Transform parent, string file, float h, bool flip, Color fb, string idle = "Idle", string walk = "Walk", string run = "Run") {
   var holder = new GameObject("Modelo").transform; holder.SetParent(parent, false);
   var f = GameObject.CreatePrimitive(PrimitiveType.Capsule); f.name = "Fallback"; Destroy(f.GetComponent<Collider>()); f.transform.SetParent(holder, false);
   f.transform.localPosition = Vector3.up * h / 2; f.transform.localScale = new Vector3(.6f, h / 2, .6f); f.GetComponent<Renderer>().sharedMaterial = Mat(fb);
   var m = holder.gameObject.AddComponent<GlbModel>(); m.File = file; m.Height = h; m.Flip = flip; m.Idle = idle; m.Walk = walk; m.Run = run; }
  void Prop(string file, float tx, float ty, float rot, float width, float height = 0, float y = 0, Vector3 col = default) {
   var g = new GameObject(file); g.transform.SetPositionAndRotation(MapData.W2(tx, ty) + Vector3.up * y, Quaternion.Euler(0, rot, 0));
   var m = g.AddComponent<GlbModel>(); m.File = file; m.Width = width; m.Height = height > 0 ? height : 1;
   if (col != default) { var b = g.AddComponent<BoxCollider>(); b.size = col; b.center = Vector3.up * col.y / 2; } }
 }
}
