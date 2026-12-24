using UnityEngine;
namespace MansaoSombria {
 // Agarrão de zumbi com quick-time: toque rápido (E/espaço/clique/dedo na tela) para escapar
 // antes da mordida. Espelha P.grab do build web (6 toques em 2.3s).
 public class ZombieGrab : MonoBehaviour {
  public int TapsNeeded=6; public float Window=2.3f, BiteDamage=20f;
  /// Agarrão em andamento (só um por vez), lido pelo HUD.
  public static ZombieGrab Current { get; private set; }
  PlayerController target; float timer; int taps;
  public bool Grabbing=>target!=null;
  public float Progress=>Mathf.Clamp01((float)taps/TapsNeeded);
  public float TimeLeft=>Mathf.Clamp01(timer/Window);
  public void Begin(PlayerController p){
   if(Current!=null) return;
   Current=this; target=p; timer=Window; taps=0; p.Grabbed=Window; GameInput.Vibrate(); }
  void End(){ if(target!=null) target.Grabbed=0f; target=null; if(Current==this) Current=null; }
  void Notify(bool escaped){ var ai=GetComponent<EnemyAI>(); if(ai) ai.GrabEnded(escaped); }
  void OnDisable()=>End();
  void Update(){
   if(target==null||GameManager.UiOpen) return;
   if(target.Health<=0){ End(); return; }
   if(GameInput.Struggle){
    taps++; GameInput.Vibrate();
    if(taps>=TapsNeeded){ End(); Notify(true); SlowMotion.Escape(); GameManager.I.Say("Você se soltou! CORRA!",2f); return; } }
   timer-=Time.deltaTime; target.Grabbed=Mathf.Max(target.Grabbed,.1f); // segura o jogador enquanto durar
   if(timer<=0){ var p=target; End(); Notify(false); p.TakeDamage(BiteDamage); if(p.Health>0) GameManager.I.Say("A mordida pegou! Use uma erva.",2.6f); }
  }
 }
}
