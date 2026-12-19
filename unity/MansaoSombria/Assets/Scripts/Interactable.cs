using System.Collections;
using System.Collections.Generic;
using UnityEngine;
namespace MansaoSombria {
 /// Itens, documentos, portas (D/S/E), gerador, cofre, relógio e porta da frente — mesma lógica da versão web.
 public class Interactable : MonoBehaviour {
  public enum Kind { BronzeKey, SilverKey, ExitKey, Fuse, Ammo, Herb, Pills, Doc, DoorBronze, DoorSilver, DoorExit, Generator, Safe, Clock, FrontDoor }
  public Kind Type; public int Amount = 6; public string DocId; public char DoorChar; bool opened;
  static readonly List<Interactable> all = new List<Interactable>();
  void OnEnable() => all.Add(this); void OnDisable() => all.Remove(this);
  public void Use(PlayerController p) { var g = GameManager.I;
   switch (Type) {
    case Kind.BronzeKey: p.HasBronze = true; Take("Chave de Bronze"); g.Checkpoint("bronze"); break;
    case Kind.SilverKey: p.HasSilver = true; Take("Chave de Prata"); g.Checkpoint("silver"); break;
    case Kind.ExitKey: p.HasExitKey = true; Take("Chave da Saída"); g.Checkpoint("exitkey"); break;
    case Kind.Fuse: p.HasFuse = true; Take("Fusível"); g.Checkpoint("fuse"); break;
    case Kind.Ammo: int got = Mathf.Max(1, Mathf.RoundToInt(Amount * Difficulty.Current.Ammo));
     p.Reserve += got; Take($"Munição (+{got})"); if (p.Ammo == 0) p.Reload(); break;
    case Kind.Herb: p.Herbs++; Take("Erva medicinal (H para usar)"); break;
    case Kind.Pills: p.Pills++; Take("Analgésicos (H para usar)"); break;
    case Kind.Doc: g.Docs.Add(DocId); GameManager.DocOpen = DocId; gameObject.SetActive(false); break;
    case Kind.DoorBronze: if (p.HasBronze) { g.BronzeOpen = true; OpenAll('D'); } else g.Say("Trancada. Precisa da Chave de Bronze."); break;
    case Kind.DoorSilver: if (!g.PowerOn) g.Say("Fechadura eletrônica sem energia. Ligue o gerador."); else if (p.HasSilver) { g.SilverOpen = true; OpenAll('S'); } else g.Say("Trancada. Precisa da Chave de Prata."); break;
    case Kind.DoorExit: if (p.HasExitKey) { g.ExitOpen = true; OpenAll('E'); g.Checkpoint("door"); g.Say("FUJA pela garagem!"); } else g.Say("A chave está no cofre do escritório."); break;
    case Kind.Generator: if (g.PowerOn) g.Say("O gerador ronca."); else if (p.HasFuse) { p.HasFuse = false; g.SetPower(true); g.Checkpoint("generator"); } else g.Say("Gerador desligado. Falta um fusível."); break;
    case Kind.Safe: if (g.SafeOpen) g.Say("O cofre está vazio."); else GameManager.PadOpen = true; break;
    case Kind.Clock: g.Say("O relógio do corredor parou às 3h15."); break;
    case Kind.FrontDoor: g.Say("A porta da frente não abre. Algo a trancou por fora."); break; } }
  void Take(string n) { GameManager.I.Say("Você pegou: " + n); gameObject.SetActive(false); }
  static void OpenAll(char c) { foreach (var i in all.ToArray()) if (i.DoorChar == c && !i.opened) i.StartCoroutine(i.Swing()); }
  /// Reaplica o estado salvo: some com itens já pegos e abre portas já destrancadas.
  public static void Restore() { var g = GameManager.I; var p = Object.FindObjectOfType<PlayerController>();
   foreach (var i in all.ToArray()) {
    if ((i.Type == Kind.BronzeKey && p.HasBronze) || (i.Type == Kind.SilverKey && p.HasSilver) || (i.Type == Kind.Fuse && (p.HasFuse || g.PowerOn)) || (i.Type == Kind.Doc && g.Docs.Contains(i.DocId))) i.gameObject.SetActive(false);
    if (i.DoorChar != 0 && GameManager.DoorOpen(i.DoorChar) && !i.opened) { i.opened = true; i.transform.Rotate(0, 100, 0); } } }
  IEnumerator Swing() { opened = true; HorrorAudio.I?.Door(transform.position); float a = 0;
   while (a < 100f) { float s = Time.deltaTime * 130f; a += s; transform.Rotate(0, s, 0); yield return null; } }
 }
}
