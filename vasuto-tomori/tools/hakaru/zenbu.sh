cd $OKIBA; export R=${1:-$PWD/dB}
(timeout 60 node hakaru/toru.js yuki,aya,neo,matsu,machi & timeout 60 node hakaru/toru.js hoshi,cosmos,oto,cat,ame,tsuki & timeout 60 node hakaru/toru.js mori,nami,ren,ena,rino & wait); cvv/bin/python hakaru/hakaru.py
