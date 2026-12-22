using UnityEngine;
namespace MansaoSombria {
 // Máquina de escrever: salvar consome 1 fita de tinta (Resident Evil clássico).
 // Pontos no web: Biblioteca e Sala de Estar, ao lado dos baús.
 public class SaveTypewriter : MonoBehaviour {
  public void Use(PlayerController p){
   var inv=p.GetComponent<Inventory>();
   if(inv==null||inv.InkRibbons<=0){ Debug.Log("Sem fita de tinta. Encontre outra para salvar."); return; }
   inv.InkRibbons--;
   PlayerPrefs.SetFloat("ms-hp",p.Health);
   PlayerPrefs.SetInt("ms-ink",inv.InkRibbons);
   PlayerPrefs.SetInt("ms-herbs",inv.Herbs);
   PlayerPrefs.SetInt("ms-red",inv.RedHerbs);
   PlayerPrefs.SetInt("ms-mixed",inv.MixedHerbs);
   PlayerPrefs.SetString("ms-pos",p.transform.position.x+","+p.transform.position.z);
   PlayerPrefs.Save();
   Debug.Log("Progresso salvo na máquina de escrever. Fitas restantes: "+inv.InkRibbons);
  }
 }
}
