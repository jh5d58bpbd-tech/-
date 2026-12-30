# 人物を作り直して、入れて、撮る: mawasu.sh "番号…" 出力名
G=$(git rev-parse --show-toplevel); S=$OKIBA; cd $S/t4; N=(x ame tsuki mori nami yoi ren ena rino); I=""
for n in $1; do I="$I ${N[$n]}"; done
echo $1 | tr ' ' '\n' | xargs -P3 -I{} sh -c 'timeout 170 ../cvv/bin/python tate.py {} ../kami2 > ../log/ta{} 2>&1 || (echo NG {}; tail -3 ../log/ta{})'
for i in $I; do cp $S/kami2/$i.* $G/vasuto-3d/src/people/; done
cd $G/vasuto-tomori && npx vite build --outDir $S/dC --emptyOutDir 2>&1 | grep -i "error\|built"
cd $S; export R=$S/dC; A=($I); (timeout 58 node hakaru/yori.js ${A[@]:0:4} & [ ${#A[@]} -gt 4 ] && timeout 58 node hakaru/yori.js ${A[@]:4}; wait); cvv/bin/python hakaru/yori.py $2 $I
