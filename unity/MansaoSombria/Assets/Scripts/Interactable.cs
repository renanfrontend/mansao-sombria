using UnityEngine;
namespace MansaoSombria {
 public class Interactable : MonoBehaviour {
  public enum Kind { BronzeKey, SilverKey, ExitKey, Fuse, Ammo, Herb, Note, DoorBronze, DoorSilver, DoorExit, Generator }
  public Kind Type; public int Amount=6;
  public void Use(PlayerController p){ var g=GameManager.I;
    switch(Type){
      case Kind.BronzeKey: p.HasBronze=true; Destroy(gameObject); break;
      case Kind.SilverKey: p.HasSilver=true; Destroy(gameObject); break;
      case Kind.ExitKey: p.HasExitKey=true; Destroy(gameObject); break;
      case Kind.Fuse: p.HasFuse=true; Destroy(gameObject); break;
      case Kind.Ammo: p.Reserve+=Amount; Destroy(gameObject); break;
      case Kind.Herb: p.Herbs++; Destroy(gameObject); break;
      case Kind.Note: Debug.Log("Bilhete: a chave de bronze está no quarto oeste."); Destroy(gameObject); break;
      case Kind.DoorBronze: if(p.HasBronze){ g.BronzeOpen=true; Open(); } break;
      case Kind.DoorSilver: if(g.PowerOn&&p.HasSilver){ g.SilverOpen=true; Open(); } break;
      case Kind.DoorExit: if(p.HasExitKey){ g.ExitOpen=true; Open(); } break;
      case Kind.Generator: if(p.HasFuse){ p.HasFuse=false; g.PowerOn=true; } break;
    } }
  void Open(){ StartCoroutine(Swing()); }
  System.Collections.IEnumerator Swing(){ float a=0;
    while(a<105f){ float s=Time.deltaTime*130f; a+=s; transform.Rotate(0,-s,0); yield return null; }
    var c=GetComponent<Collider>(); if(c) c.enabled=false; }
 }
}