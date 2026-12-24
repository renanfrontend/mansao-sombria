using System.Collections.Generic;
using UnityEngine;
namespace MansaoSombria {
 /// Mochila (I / botão MOCHILA): 8 espaços, estado de saúde e uso de curas. Pausa o jogo enquanto aberta.
 [RequireComponent(typeof(Inventory))]
 public class BackpackUi : MonoBehaviour {
  struct Slot { public string Name, Detail; public System.Action Use; }
  PlayerController player; Inventory inventory;
  readonly List<Slot> slots = new List<Slot>();
  void Awake() { player = GetComponent<PlayerController>(); inventory = GetComponent<Inventory>(); }

  void OnGUI() {
   if (!GameManager.BagOpen) return;
   inventory.Sync(player); Collect(); Ui.Begin();
   const float W = 560, H = 420, CellW = 126, CellH = 118, Gap = 8;
   var box = new Rect((Ui.W - W) / 2f, (Ui.H - H) / 2f, W, H); Ui.Panel(box);
   string condition = inventory.Condition(player.Health);
   GUI.Label(new Rect(box.x + 20, box.y + 14, 300, 34), "MOCHILA", Ui.Text(26, TextAnchor.MiddleLeft, Ui.Paper, true));
   GUI.Label(new Rect(box.xMax - 260, box.y + 14, 240, 34), $"{condition}   {inventory.SlotsUsed}/{Inventory.MaxSlots}",
    Ui.Text(16, TextAnchor.MiddleRight, condition == "DANGER" ? Ui.Blood : Ui.Muted));
   for (int i = 0; i < Inventory.MaxSlots; i++) {
    var cell = new Rect(box.x + 16 + i % 4 * (CellW + Gap), box.y + 62 + i / 4 * (CellH + Gap), CellW, CellH);
    Ui.Fill(cell, new Color(Ui.Sepia.r, Ui.Sepia.g, Ui.Sepia.b, .35f)); Ui.Fill(Ui.Inset(cell, 1), new Color(.08f, .065f, .05f));
    if (i < slots.Count) DrawSlot(cell, slots[i]); }
   if (GUI.Button(new Rect(box.center.x - 80, box.yMax - 62, 160, 42), "FECHAR")) GameManager.BagOpen = false;
   Ui.End(); }

  static void DrawSlot(Rect r, Slot s) {
   GUI.Label(new Rect(r.x + 6, r.y + 8, r.width - 12, 40), s.Name, Ui.Text(14, TextAnchor.UpperCenter, Ui.Paper, true));
   GUI.Label(new Rect(r.x + 6, r.y + 48, r.width - 12, 20), s.Detail, Ui.Text(13, TextAnchor.MiddleCenter, Ui.Muted));
   if (s.Use != null && GUI.Button(new Rect(r.x + 14, r.yMax - 42, r.width - 28, 34), "USAR")) s.Use(); }

  void Collect() { slots.Clear(); var p = player;
   Put(true, "Pistola", $"{p.Ammo}/6");
   Put(p.Reserve > 0, "Munição", $"x{p.Reserve}", p.Ammo < 6 && !p.Reloading ? p.Reload : (System.Action)null);
   Put(p.Herbs > 0, "Erva medicinal", $"x{p.Herbs}", p.Health < 100 ? () => p.UseHerb() : (System.Action)null);
   Put(p.Pills > 0, "Analgésicos", $"x{p.Pills}", p.Health < 100 ? () => p.UsePills() : (System.Action)null);
   Put(p.HasFuse, "Fusível", "gerador"); Put(p.HasBronze, "Chave de Bronze", "");
   Put(p.HasSilver, "Chave de Prata", ""); Put(p.HasExitKey, "Chave da Saída", ""); }
  void Put(bool has, string itemName, string detail, System.Action use = null) {
   if (has) slots.Add(new Slot { Name = itemName, Detail = detail, Use = use }); }
 }
}
