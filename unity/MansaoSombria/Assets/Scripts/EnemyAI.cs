using UnityEngine;
namespace MansaoSombria {
 public class EnemyAI : MonoBehaviour {
  public int Health=3; public float Speed=1.25f; Transform player; float cool;
  Animator anim;
  void Start(){ var p=FindObjectOfType<PlayerController>(); if(p) player=p.transform; anim=GetComponentInChildren<Animator>(); }
  void Update(){ if(!player||Health<=0) return; cool-=Time.deltaTime;
    Vector3 d=player.position-transform.position; d.y=0;
    if(d.magnitude<14f&&d.magnitude>1.1f){
      transform.rotation=Quaternion.Slerp(transform.rotation,Quaternion.LookRotation(d),Time.deltaTime*4f);
      var cc=GetComponent<CharacterController>();
      if(cc) cc.Move(transform.forward*Speed*(GameManager.I.PowerOn?1.18f:1f)*Time.deltaTime);
      else transform.position+=transform.forward*Speed*Time.deltaTime;
      if(anim) anim.SetFloat("Speed",1f);
    } else if(anim) anim.SetFloat("Speed",0f);
    if(d.magnitude<1.3f&&cool<=0){ cool=1.05f; player.GetComponent<PlayerController>().TakeDamage(14f); } }
  public void TakeDamage(int d,Vector3 at){ Health-=d; BloodFx.Burst(at);
    transform.position-=transform.forward*.4f;
    if(Health<=0){ GameManager.I.Kills++; transform.rotation=Quaternion.Euler(-90,transform.eulerAngles.y,0); enabled=false; } }
 }
 public static class BloodFx {
  public static void Burst(Vector3 at){
    var go=new GameObject("Blood"); go.transform.position=at;
    var ps=go.AddComponent<ParticleSystem>(); var main=ps.main;
    main.startColor=new Color(.55f,0,.04f); main.startSpeed=2.6f; main.startLifetime=.7f; main.gravityModifier=1.4f;
    var em=ps.emission; em.SetBursts(new[]{new ParticleSystem.Burst(0,90)});
    var shape=ps.shape; shape.shapeType=ParticleSystemShapeType.Sphere; shape.radius=.12f;
    Object.Destroy(go,1.2f); }
 }
}