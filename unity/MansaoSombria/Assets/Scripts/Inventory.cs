using UnityEngine;
namespace MansaoSombria {
 // Mochila estilo Resident Evil clássico: 8 espaços, grupos empilham em 1 espaço.
 // Espelha o módulo RE do build web (js/game.js?v=re1).
 public class Inventory : MonoBehaviour {
  public const int MaxSlots=8;
  public int Herbs, RedHerbs, MixedHerbs, Pills, InkRibbons=1, ReserveAmmo;
  public bool HasMedallion, HasFuse;
  public int WeaponsOwned=1, KeysOwned;
  public int SlotsUsed{
   get{ int n=WeaponsOwned+KeysOwned;
    if(Herbs>0)n++; if(RedHerbs>0)n++; if(MixedHerbs>0)n++;
    if(Pills>0)n++; if(InkRibbons>0)n++; if(ReserveAmmo>0)n++;
    if(HasFuse)n++; if(HasMedallion)n++; return n; } }
  /// PlayerController é a fonte da verdade dos itens; a mochila espelha para contar espaços.
  public void Sync(PlayerController p){
   Herbs=p.Herbs; Pills=p.Pills; ReserveAmmo=p.Reserve; HasFuse=p.HasFuse;
   KeysOwned=(p.HasBronze?1:0)+(p.HasSilver?1:0)+(p.HasExitKey?1:0); }
  public bool CanTakeNewGroup(bool alreadyStacked)=>alreadyStacked||SlotsUsed<MaxSlots;
  public bool CombineHerbs(){ // verde + vermelha = mista (cura total)
   if(Herbs<=0||RedHerbs<=0) return false;
   Herbs--; RedHerbs--; MixedHerbs++; return true; }
  public bool UseMixedHerb(PlayerController p){
   if(MixedHerbs<=0||p.Health>=100f) return false;
   MixedHerbs--; p.Health=100f; return true; }
  public string Condition(float hp)=>hp>55f?"FINE":hp>25f?"CAUTION":"DANGER";
 }
}
