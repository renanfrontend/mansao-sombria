using UnityEngine;
namespace MansaoSombria {
 [RequireComponent(typeof(CharacterController))]
 public class PlayerController : MonoBehaviour {
  public float Speed=3.4f, Health=100f; public int Ammo=6, Reserve, Herbs;
  public bool HasBronze, HasSilver, HasExitKey, HasFuse;
  CharacterController cc; Camera cam; float yaw, pitch, cool;
  void Start(){ cc=GetComponent<CharacterController>(); cam=Camera.main;
    if(cam){ cam.transform.SetParent(transform); cam.transform.localPosition=new Vector3(0,1.62f,0); } }
  void Update(){
    float mx=Input.GetAxis("Horizontal"), mz=Input.GetAxis("Vertical");
    yaw+=Input.GetAxis("Mouse X")*2.2f; pitch=Mathf.Clamp(pitch-Input.GetAxis("Mouse Y")*2.2f,-70,70);
    transform.rotation=Quaternion.Euler(0,yaw,0);
    if(cam) cam.transform.localRotation=Quaternion.Euler(pitch,0,0);
    Vector3 move=(transform.right*mx+transform.forward*mz);
    if(move.magnitude>1) move.Normalize();
    cc.Move((move*Speed+Vector3.down*2f)*Time.deltaTime);
    cool-=Time.deltaTime;
    if(Input.GetKeyDown(KeyCode.Space)||Input.GetMouseButtonDown(0)) Shoot();
    if(Input.GetKeyDown(KeyCode.E)) Interact();
    if(Input.GetKeyDown(KeyCode.F)) { var f=GetComponentInChildren<Light>(); if(f) f.enabled=!f.enabled; }
  }
  void Shoot(){ if(cool>0) return; cool=.34f;
    if(Ammo<=0){ if(Reserve>0){ int t=Mathf.Min(6,Reserve); Ammo=t; Reserve-=t; } return; }
    Ammo--; GameManager.I.Shots++;
    if(Physics.Raycast(cam.transform.position,cam.transform.forward,out var hit,25f)){
      var e=hit.collider.GetComponentInParent<EnemyAI>(); if(e) e.TakeDamage(1,hit.point); } }
  void Interact(){ if(Physics.Raycast(cam.transform.position,cam.transform.forward,out var hit,2.6f)){
      var i=hit.collider.GetComponentInParent<Interactable>(); if(i) i.Use(this); } }
  public void TakeDamage(float d){ Health-=d; if(Health<=0) GameManager.I.GameOver(); }
  public void Heal(){ if(Herbs>0&&Health<100){ Herbs--; Health=Mathf.Min(100,Health+45); } }
 }
}