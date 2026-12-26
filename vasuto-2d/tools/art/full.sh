cd /tmp/claude-0/s/068880560709/scratchpad/v2
for n in eki syo oku; do ../bv/bin/python $n.py ${n}_f 100 28 >r/$n.log 2>&1; done
for k in 1 2 3; do ../bv/bin/python dan.py d$k d${k}_f 100 24 >r/d$k.log 2>&1; done; echo fin >r/fin
