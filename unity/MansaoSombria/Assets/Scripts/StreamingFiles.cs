using System;
using System.IO;
using UnityEngine;
namespace MansaoSombria {
 /// URL de um arquivo em StreamingAssets, válida no PC (file:///) e no Android (jar:file://).
 public static class StreamingFiles {
  public static string Url(string folder, string file) {
   var path = Path.Combine(Application.streamingAssetsPath, folder, file);
   return path.Contains("://") ? path : new Uri(path).AbsoluteUri;
  }
 }
}
