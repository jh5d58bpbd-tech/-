# Poly Haven（CC0）の実写スキャンから、明暗の細かさだけを取り出して一枚にまとめる。赤＝石、緑＝森の地面、青＝砂と土
import cv2,numpy as np,sys
D,O=sys.argv[1:3]; S=512
def g(i):
    a=cv2.resize(cv2.cvtColor(cv2.imread(f'{D}/{i}_Diffuse.jpg'),cv2.COLOR_BGR2GRAY),(S,S),interpolation=cv2.INTER_AREA).astype(np.float32); t=np.tile(a,(3,3)); l=cv2.GaussianBlur(t,(0,0),34)[S:2*S,S:2*S]; d=a-l; d=d/(d.std()+1e-6)   # 大きな明暗は抜く（くり返しが見えない）
    return d
R=(g('mossy_rock')*.8+g('asphalt_02')*.8); G=g('forest_leaves_02'); B=g('coast_sand_01')
o=np.stack([np.clip(128+x/x.std()*40,0,255) for x in(B,G,R)],2).astype(np.uint8); cv2.imwrite(O,o,[cv2.IMWRITE_WEBP_QUALITY,72])
