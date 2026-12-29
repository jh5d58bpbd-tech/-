# 作り直した人物を入れて、顔を測る: bash ireta.sh id id…
S=$OKIBA; for i in $@; do cp $S/kamiout/$i.* $(git rev-parse --show-toplevel)/vasuto-3d/src/people/; done
cd $(git rev-parse --show-toplevel)/vasuto-tomori && npx vite build 2>&1 | grep -i "built\|error"; rm -rf $S/dB; cp -r dist $S/dB; cd $S; export R=$S/dB
timeout 80 node hakaru/toruk.js $(echo $@ | tr ' ' ','); cd hakaru; ../cvv/bin/python kao2.py $@
