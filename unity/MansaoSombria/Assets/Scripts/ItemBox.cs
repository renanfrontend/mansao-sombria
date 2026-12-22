using UnityEngine;
namespace MansaoSombria {
 // Baú de itens: conteúdo compartilhado entre todos os baús (Resident Evil).
 public class ItemBox : MonoBehaviour {
  public static int Herbs, RedHerbs, MixedHerbs, Pills, InkRibbons, Ammo;
  public void Use(PlayerController p){
   var inv=p.GetComponent<Inventory>(); if(inv==null) return;
   // Guarda excedente quando a mochila está cheia; retira o que couber.
   while(inv.SlotsUsed>Inventory.MaxSlots&&inv.Herbs>0){ inv.Herbs--; Herbs++; }
   while(inv.SlotsUsed<Inventory.MaxSlots&&Herbs>0){ Herbs--; inv.Herbs++; }
   Debug.Log($"Baú: ervas {Herbs}, vermelhas {RedHerbs}, mistas {MixedHerbs}, fitas {InkRibbons}, munição {Ammo}");
  }
 }
}
