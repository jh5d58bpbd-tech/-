# 四つ足を通しで：番号 高さ 形のスクリプト 倍率
cd /tmp/claude-0/s/068880560709/scratchpad; P=cvv/bin/python; set -e -o pipefail
$P n9/$3.py $1 2>&1 | grep -v WARN | tail -3; $P n9/yokw.py $1; $P n9/bake.py $1 | grep 届
$P n9/look3.py $1 head $2 $4 2>/dev/null; cp ev/P.jpg ev/L.jpg; $P n9/look3.py $1 head .86 380 2>/dev/null; cp ev/P.jpg ev/Q.jpg; $P n9/out.py $1 /home/user/-/vasuto-3d/src/people | tail -1
$P -c "
import cv2,numpy as np
cv2.imwrite('ev/F.jpg',np.vstack([cv2.imread('ev/L.jpg'),cv2.imread('ev/Q.jpg')]))"
