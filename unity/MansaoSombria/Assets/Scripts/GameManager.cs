using UnityEngine;
using UnityEngine.SceneManagement;
namespace MansaoSombria {
 public class GameManager : MonoBehaviour {
  public static GameManager I; public bool PowerOn; public int Kills, Shots;
  public bool BronzeOpen, SilverOpen, ExitOpen; float started;
  void Awake(){ I=this; started=Time.time; }
  public void Win(){ Debug.Log($"VOCÊ ESCAPOU em {Time.time-started:0}s, abates {Kills}"); SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex); }
  public void GameOver(){ Debug.Log("VOCÊ MORREU"); SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex); }
 }
}