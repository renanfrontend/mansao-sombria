// Câmera lenta noir: sépia, vinheta e grão de filme (pipeline Built-in).
Shader "Hidden/MansaoSombria/SepiaNoir" {
 Properties { _MainTex ("Imagem", 2D) = "white" {} _Intensity ("Intensidade", Range(0, 1)) = 0 _Seed ("Semente do grão", Float) = 0 }
 SubShader {
  Cull Off ZWrite Off ZTest Always
  Pass {
   CGPROGRAM
   #pragma vertex vert_img
   #pragma fragment frag
   #include "UnityCG.cginc"
   sampler2D _MainTex;
   float _Intensity, _Seed;
   fixed4 frag (v2f_img i) : SV_Target {
    fixed4 c = tex2D(_MainTex, i.uv);
    float l = dot(c.rgb, float3(0.30, 0.59, 0.11));
    l = saturate((l - 0.02) * 1.35);
    float3 sepia = l * float3(1.12, 0.86, 0.58);
    float2 d = (i.uv - 0.5) * 1.5;
    sepia *= saturate(1.15 - dot(d, d));
    float grain = frac(sin(dot(i.uv + _Seed, float2(12.9898, 78.233))) * 43758.5453) - 0.5;
    sepia += grain * 0.07;
    return fixed4(lerp(c.rgb, saturate(sepia), _Intensity), c.a);
   }
   ENDCG
  }
 }
 Fallback Off
}
