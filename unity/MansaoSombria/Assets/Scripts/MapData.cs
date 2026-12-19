using UnityEngine;
namespace MansaoSombria {
 /// Planta única, idêntica à versão web (js/game.js): 40x24 tiles de 1,6 m, cômodos e navegação em grade.
 public static class MapData {
  public const float T=1.6f, WallH=3.4f; public const int W=40, H=24;
  public static readonly string[] Map={"########################################","#......#........#..........#...........#","#......#........#..........#...........#","#......D........S..........E...........#","#......#........#..........#...........#","#......#........#..........#...........#","###.####################################","#......................................#","#......................................#","####.#######.#########.##########.######","#..........#.........#..........#......#","#..........#.........#..........#......#","#..........D.........#..........#..G...#","#..........#.........#..........#......#","#..........#.........#..........#......#","######.#########.#########.########.####","#......................................#","#......................................#","#....########....########....##.#####..#","#....#......#....#......#....#......#..#","#....#......#....#......#....#......#..#","#....D......#....S......#....#......#..#","#....#......#....#......#....#......#..#","########################################"};
  public struct Room{public string Name,Floor;public RectInt R;public Room(string n,int x0,int y0,int x1,int y1,string f){Name=n;Floor=f;R=new RectInt(x0,y0,x1-x0+1,y1-y0+1);}}
  public static readonly Room[] Rooms={new Room("Saguão",1,1,6,5,"marble"),new Room("Biblioteca",8,1,15,5,"wood"),new Room("Escritório",17,1,26,5,"wood"),
   new Room("Garagem",28,1,38,5,"stone"),new Room("Corredor Norte",1,7,38,8,"wood"),new Room("Quarto Oeste",1,10,10,14,"wood"),new Room("Sala de Jantar",12,10,20,14,"marble"),
   new Room("Sala de Estar",22,10,31,14,"wood"),new Room("Casa de Máquinas",33,10,38,14,"stone"),new Room("Corredor Sul",1,16,38,17,"wood"),new Room("Cozinha",6,19,11,22,"marble"),
   new Room("Porão",18,19,23,22,"stone"),new Room("Quarto de Rafael",30,19,35,22,"wood"),new Room("Ala Sul",1,18,4,22,"wood"),new Room("Ala Sul",13,18,16,22,"wood"),
   new Room("Ala Sul",25,18,28,22,"wood"),new Room("Ala Sul",37,18,38,22,"wood")};
  public static Vector3 W2(float x,float y)=>new Vector3((x-W/2f+.5f)*T,0,(y-H/2f+.5f)*T);
  public static Vector2Int Tile(Vector3 p)=>new Vector2Int(Mathf.FloorToInt(p.x/T+W/2f),Mathf.FloorToInt(p.z/T+H/2f));
  public static int RoomAt(Vector2Int t){for(int i=0;i<Rooms.Length;i++)if(Rooms[i].R.Contains(t))return i;return -1;}
  public static bool Solid(int x,int y){if(x<0||y<0||x>=W||y>=H)return true;char c=Map[y][x];if(c=='#'||c=='G')return true;
   if(c=='D'||c=='S'||c=='E')return !GameManager.DoorOpen(c);return false;}
  public static bool Los(Vector3 a,Vector3 b){int n=Mathf.CeilToInt(Vector3.Distance(a,b)/.3f);for(int i=1;i<n;i++){var t=Tile(Vector3.Lerp(a,b,(float)i/n));if(Solid(t.x,t.y))return false;}return true;}
  static readonly int[] DX={1,-1,0,0,1,1,-1,-1},DY={0,0,1,-1,1,-1,1,-1},prev=new int[W*H],queue=new int[W*H];
  /// BFS 8-vizinhos sem cortar quinas; devolve o centro do próximo tile (null = sem caminho).
  public static Vector3? NextStep(Vector3 from,Vector3 to){var s=Tile(from);var g=Tile(to);if(s==g)return null;
   int si=s.y*W+s.x,gi=g.y*W+g.x;if(si<0||gi<0||si>=W*H||gi>=W*H||si==gi)return null;
   for(int i=0;i<prev.Length;i++)prev[i]=-1;int h=0,t=0;queue[t++]=si;prev[si]=si;
   while(h<t){int c=queue[h++];if(c==gi)break;int cx=c%W,cy=c/W;
    for(int k=0;k<8;k++){int nx=cx+DX[k],ny=cy+DY[k];if(nx<0||ny<0||nx>=W||ny>=H)continue;int n=ny*W+nx;
     if(prev[n]!=-1||Solid(nx,ny)||(DX[k]!=0&&DY[k]!=0&&(Solid(cx+DX[k],cy)||Solid(cx,cy+DY[k]))))continue;prev[n]=c;queue[t++]=n;}}
   if(prev[gi]==-1)return null;int cur=gi;while(prev[cur]!=si)cur=prev[cur];return W2(cur%W,cur/W);}
  /// Ruído (tiro, corrida, passos): inimigos no raio escutam.
  public static event System.Action<Vector3,float> Noise;public static void MakeNoise(Vector3 p,float r)=>Noise?.Invoke(p,r);
 }
}
