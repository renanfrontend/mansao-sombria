using UnityEngine;
namespace MansaoSombria {
 // Agarrão de zumbi com quick-time: toque rápido (E/espaço/toque) para escapar
 // antes da mordida. Espelha P.grab do build web (6 toques em 2.3s).
 public class ZombieGrab : MonoBehaviour {
  public int TapsNeeded=6; public float Window=2.3f, BiteDamage=20f;
  PlayerController target; float timer; int taps;
  public bool Grabbing=>target!=null;
  public void Begin(PlayerController p){ target=p; timer=Window; taps=0;
   Debug.Log("ELE TE AGARROU! Toque rápido para escapar."); }
  void Update(){
   if(target==null) return;
   if(Input.GetKeyDown(KeyCode.E)||Input.GetKeyDown(KeyCode.Space)||
      Input.GetMouseButtonDown(0)||Input.touchCount>0&&Input.GetTouch(0).phase==TouchPhase.Began){
    taps++; Handheld.Vibrate();
    if(taps>=TapsNeeded){ Debug.Log("Você se soltou! CORRA!"); target=null; return; } }
   timer-=Time.deltaTime;
   if(timer<=0){ target.TakeDamage(BiteDamage); Debug.Log("A mordida pegou! Use uma erva."); target=null; }
  }
 }
}
