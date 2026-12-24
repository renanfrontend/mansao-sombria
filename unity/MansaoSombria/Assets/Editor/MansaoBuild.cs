using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;
using UnityEngine.Rendering;
namespace MansaoSombria {
 /// Builds de teste em Builds/ (fora do Git), pelo menu ou em batchmode:
 /// Unity -batchmode -quit -projectPath unity/MansaoSombria -buildTarget Android -executeMethod MansaoSombria.MansaoBuild.BuildAndroid -logFile -
 public static class MansaoBuild {
  const string AppId = "com.ralabs.mansaosombria", Output = "Builds";

  [MenuItem("Mansão Sombria/Build/APK Android (teste)")]
  public static void BuildAndroid() {
   var android = NamedBuildTarget.Android;
   PlayerSettings.SetApplicationIdentifier(android, AppId);
   PlayerSettings.SetScriptingBackend(android, ScriptingImplementation.IL2CPP);
   PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
   PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel24;
   PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.Android, false);
   PlayerSettings.SetGraphicsAPIs(BuildTarget.Android, new[] { GraphicsDeviceType.OpenGLES3, GraphicsDeviceType.Vulkan });
   EditorUserBuildSettings.androidBuildSubtarget = MobileTextureSubtarget.ASTC;
   EditorUserBuildSettings.buildAppBundle = false;
   Build(BuildTarget.Android, BuildTargetGroup.Android, "Android/MansaoSombria.apk"); }

  [MenuItem("Mansão Sombria/Build/Windows 64 bits (teste)")]
  public static void BuildWindows() => Build(BuildTarget.StandaloneWindows64, BuildTargetGroup.Standalone, "Windows/MansaoSombria.exe");

  /// Usado pelo CI para abrir o jogo num monitor virtual e tirar capturas.
  [MenuItem("Mansão Sombria/Build/Linux 64 bits (teste)")]
  public static void BuildLinux() => Build(BuildTarget.StandaloneLinux64, BuildTargetGroup.Standalone, "Linux/MansaoSombria.x86_64");

  static void Build(BuildTarget target, BuildTargetGroup group, string file) {
   PlayerSettings.companyName = "RA Labs"; PlayerSettings.productName = "Mansão Sombria";
   // Paisagem nos dois sentidos, nunca retrato.
   PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
   PlayerSettings.allowedAutorotateToLandscapeLeft = PlayerSettings.allowedAutorotateToLandscapeRight = true;
   PlayerSettings.allowedAutorotateToPortrait = PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
   MansaoSceneSetup.Create(); // garante assets, shaders e cenas atualizados

   var path = Path.Combine(Output, file); Directory.CreateDirectory(Path.GetDirectoryName(path));
   var summary = BuildPipeline.BuildPlayer(new BuildPlayerOptions {
    scenes = Array.ConvertAll(Array.FindAll(EditorBuildSettings.scenes, s => s.enabled), s => s.path),
    locationPathName = path, target = target, targetGroup = group, options = BuildOptions.None }).summary;
   if (summary.result != BuildResult.Succeeded) // a exceção faz o batchmode sair com código de erro
    throw new BuildFailedException($"Build {target}: {summary.result}, {summary.totalErrors} erro(s).");
   Debug.Log($"Build pronto: {Path.GetFullPath(path)} ({summary.totalSize / 1048576f:0.0} MB em {summary.totalTime:mm\\:ss})"); }
 }
}
