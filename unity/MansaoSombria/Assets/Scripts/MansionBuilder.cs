using UnityEngine;
namespace MansaoSombria {
 /// Constrói a mansão inteira por código (mesma planta da versão web).
 /// Coloque este script + GameManager num GameObject vazio e aperte Play.
 public class MansionBuilder : MonoBehaviour {
  static readonly string[] Map={
"########################################","#......#........#..........#...........#",
"#......#........#..........#...........#","#......D........S..........E...........#",
"#......#........#..........#...........#","#......#........#..........#...........#",
"###.####################################","#......................................#",
"#......................................#","####.#######.#########.##########.######",
"#..........#.........#..........#......#","#..........#.........#..........#......#",
"#..........D.........#..........#..G...#","#..........#.........#..........#......#",
"#..........#.........#..........#......#","######.#########.#########.########.####",
"#......................................#","#......................................#",
"#....########....########....########..#","#....#......#....#......#....#......#..#",
"#....#......#....#......#....#......#..#","#....D......#....S......#....#......#..#",
"#....#......#....#......#....#......#..#","########################################"};
  const float T=1.6f;
  Material wall, floor, wood, brass;
  Vector3 W(int x,int y)=>new Vector3((x-20+.5f)*T,0,(y-12+.5f)*T);
  GameObject Box(Vector3 pos,Vector3 size,Material m,string name="Box"){
    var go=GameObject.CreatePrimitive(PrimitiveType.Cube); go.name=name;
    go.transform.position=pos; go.transform.localScale=size; go.GetComponent<Renderer>().material=m; return go; }
  void Awake(){
    wall=new Material(Shader.Find("Standard")){color=new Color(.24f,.2f,.21f)};
    floor=new Material(Shader.Find("Standard")){color=new Color(.29f,.18f,.11f)};
    wood=new Material(Shader.Find("Standard")){color=new Color(.29f,.17f,.09f)};
    brass=new Material(Shader.Find("Standard")){color=new Color(.79f,.66f,.42f)};
    Box(new Vector3(0,-.05f,0),new Vector3(40*T,.1f,24*T),floor,"Floor");
    Box(new Vector3(0,3.45f,0),new Vector3(40*T,.1f,24*T),wall,"Ceiling");
    for(int y=0;y<Map.Length;y++)for(int x=0;x<Map[y].Length;x++){ char c=Map[y][x]; var p=W(x,y);
      if(c=='#') Box(p+Vector3.up*1.7f,new Vector3(T,3.4f,T),wall,"Wall");
      else if(c=='D'||c=='S'||c=='E'){ var pivot=new GameObject("Door"+c); pivot.transform.position=p+new Vector3(-T/2,0,0);
        var panel=Box(p+Vector3.up*1.45f,new Vector3(T,2.9f,.14f),c=='S'?brass:wood,"DoorPanel");
        panel.transform.SetParent(pivot.transform,true);
        var it=pivot.AddComponent<Interactable>();
        it.Type=c=='D'?Interactable.Kind.DoorBronze:c=='S'?Interactable.Kind.DoorSilver:Interactable.Kind.DoorExit; }
      else if(c=='G'){ var gen=Box(p+Vector3.up*.9f,new Vector3(1.3f,1.8f,.9f),brass,"Generator");
        gen.AddComponent<Interactable>().Type=Interactable.Kind.Generator; } }
    // Itens
    Item(2,10,Interactable.Kind.BronzeKey); Item(12,2,Interactable.Kind.Fuse);
    Item(36,13,Interactable.Kind.SilverKey); Item(23,3,Interactable.Kind.ExitKey);
    Item(8,8,Interactable.Kind.Ammo); Item(2,13,Interactable.Kind.Herb); Item(2,5,Interactable.Kind.Note);
    // Jogador + lanterna
    var player=new GameObject("Player"); player.transform.position=W(3,3)+Vector3.up*.1f;
    player.AddComponent<CharacterController>(); player.AddComponent<PlayerController>();
    var camGo=new GameObject("Main Camera"); camGo.tag="MainCamera"; camGo.AddComponent<Camera>(); camGo.AddComponent<AudioListener>();
    var lightGo=new GameObject("Flashlight"); lightGo.transform.SetParent(player.transform);
    lightGo.transform.localPosition=new Vector3(0,1.6f,.2f);
    var spot=lightGo.AddComponent<Light>(); spot.type=LightType.Spot; spot.range=26; spot.spotAngle=52;
    spot.intensity=55; spot.color=new Color(1f,.89f,.69f); spot.shadows=LightShadows.Soft;
    RenderSettings.ambientLight=new Color(.08f,.09f,.11f);
    RenderSettings.fog=true; RenderSettings.fogColor=Color.black; RenderSettings.fogDensity=.045f;
    // Inimigos reserva (troque pelos GLB importados — ver README)
    foreach(var (x,y) in new[]{(17,8),(30,8),(13,16),(25,16),(35,12),(20,20)}){
      var e=GameObject.CreatePrimitive(PrimitiveType.Capsule); e.name="Enemy";
      e.transform.position=W(x,y)+Vector3.up*1f; e.transform.localScale=new Vector3(.72f,1f,.72f);
      e.GetComponent<Renderer>().material=new Material(Shader.Find("Standard")){color=new Color(.22f,.25f,.17f)};
      e.AddComponent<CharacterController>(); e.AddComponent<EnemyAI>(); }
  }
  void Item(int x,int y,Interactable.Kind kind){
    var go=GameObject.CreatePrimitive(PrimitiveType.Sphere); go.name=kind.ToString();
    go.transform.position=W(x,y)+Vector3.up*1f; go.transform.localScale=Vector3.one*.32f;
    go.GetComponent<Renderer>().material=brass; go.AddComponent<Interactable>().Type=kind; }
 }
}