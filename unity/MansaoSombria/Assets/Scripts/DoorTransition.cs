using System.Collections;
using UnityEngine;
namespace MansaoSombria {
 // Transição de porta estilo Resident Evil clássico: tela preta, porta abrindo
 // em primeira pessoa com rangido, depois o próximo cômodo. No web é o
 // overlay #doorFx (CSS 3D) disparado ao destrancar e ao atravessar portas.
 public class DoorTransition : MonoBehaviour {
  public static DoorTransition I;
  public GameObject DoorPanel; // painel 3D da porta diante da câmera
  public AudioSource Creak;
  bool busy;
  public bool Busy=>busy;
  void Awake(){ I=this; if(DoorPanel) DoorPanel.SetActive(false); }
  public void Play(float seconds=1.45f){ if(!busy) StartCoroutine(Run(seconds)); }
  IEnumerator Run(float seconds){
   busy=true; Time.timeScale=0f;
   if(DoorPanel){ DoorPanel.SetActive(true); DoorPanel.transform.localRotation=Quaternion.identity; }
   if(Creak) Creak.Play();
   float t=0f;
   while(t<seconds){ t+=Time.unscaledDeltaTime;
    if(DoorPanel) DoorPanel.transform.localRotation=
      Quaternion.Euler(0,-82f*Mathf.SmoothStep(0,1,t/seconds),0);
    yield return null; }
   if(DoorPanel) DoorPanel.SetActive(false);
   Time.timeScale=1f; busy=false;
  }
 }
}
