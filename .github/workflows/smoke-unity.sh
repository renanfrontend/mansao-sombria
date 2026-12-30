#!/usr/bin/env bash
# Abre o build Linux num monitor virtual, entra no jogo pelo menu e tira capturas.
# Falha se o processo cair ou se o log tiver exceção, modelo ou shader ausente.
set -uo pipefail
jogo="$1"; saida="$2"; mkdir -p "$saida"; log="$saida/player.log"
chmod +x "$jogo"
foto() { import -window root "$saida/$1.png" && echo "captura: $1"; }
openbox >/dev/null 2>&1 & # sem gerenciador de janelas o jogo não recebe o foco do teclado
sleep 2
"$jogo" -screen-width 1280 -screen-height 720 -screen-fullscreen 0 -force-glcore -logFile "$log" &
pid=$!
sleep 25; foto 1-menu
xdotool mousemove 640 360; xdotool key Return   # primeiro item sem save: Novo Jogo
sleep 75; foto 2-inicio
xdotool keydown w; sleep 6; xdotool keyup w; sleep 1; foto 3-andando
xdotool key i; sleep 3; foto 4-mochila; xdotool key i; sleep 1
xdotool key Escape; sleep 3; foto 5-pausa; xdotool key Escape; sleep 1
xdotool key v; sleep 3; foto 6-camera
status=0
kill -0 "$pid" 2>/dev/null || { echo "::error::O jogo fechou sozinho"; status=1; }
kill "$pid" 2>/dev/null; wait "$pid" 2>/dev/null
if grep -nE "Exception|GLB não carregou|indisponível|Áudio não carregou" "$log"; then echo "::error::Erros no log do jogo"; status=1; fi
echo "::group::Fim do log do jogo"; tail -n 80 "$log"; echo "::endgroup::"
echo "::group::Miniaturas em base64"
for f in "$saida"/*.png; do echo "IMG $(basename "$f" .png) $(convert "$f" -resize 800x -quality 70 jpg:- | base64 -w0)"; done
echo "::endgroup::"
exit $status
