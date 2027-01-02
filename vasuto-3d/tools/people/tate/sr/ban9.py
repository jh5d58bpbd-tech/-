# 体の布の絵：そでや糸巻きに隠れた所を、同じ絵の布でうめる → ../t4/ban9_{f,s,b}.png
import cv2,numpy as np
R=lambda v:cv2.resize(cv2.imread(f'I9_{v}.png')[160:4960],(2000,2400),interpolation=cv2.INTER_AREA)
yy,xx=np.mgrid[0:2400,0:2000].astype(np.float32); ux,uy=xx/2,yy/2
rm=lambda a,x,y:cv2.remap(a,(x*2).astype(np.float32),(y*2).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def box(x0,y0,x1,y1,s=9): m=((ux>x0)&(ux<x1)&(uy>y0)&(uy<y1)).astype(np.float32); return cv2.GaussianBlur(m,(0,0),s)[...,None]
mix=lambda a,b,w:(a*(1-w)+b*w).astype(np.uint8)
# 前：糸巻き・鈴・房は別の立体。帯は反対がわ、白い前だれは下の布から
f=R('f'); g=mix(f,rm(f,1000-ux,uy),box(520,352,614,498)); g=mix(g,rm(f,ux,712+(uy-496)*.36),box(556,496,614,632)); lo=rm(f,np.where(ux<500,np.clip(ux,290,392),np.clip(ux,608,710)),706+np.abs(700-uy)*.35)
w=np.maximum(box(0,425,397,706),box(604,425,1000,706)); g=mix(g,lo,w); cv2.imwrite('../t4/ban9_f.png',g)
# 横：そでの下の布
s=R('s'); V=cv2.imread('o9vn.png'); k_=V.shape[0]/1200.; lo=cv2.remap(V,((110+np.clip((ux-395)/345,0,1)*500)*k_).astype(np.float32),((335+np.clip((uy-345)/420,0,1)*320)*k_).astype(np.float32),cv2.INTER_CUBIC) # 後ろから見た絵の、ひだの布
kon=rm(s,486+10*np.sin(ux/9.),300+((uy*.5)%90)); b=rm(R('b'),np.clip(405+(ux-470)*.35,405,445),235+np.clip(uy-200,0,230)*.6)
g=mix(s,lo,box(425,432,1000,752,16)); g=mix(g,b,box(478,196,1000,432)); g=mix(g,b,box(400,352,1000,432)); cv2.imwrite('../t4/ban9_s.png',g)
b=R('b'); lo=rm(b,np.where(ux<500,np.clip(ux,320,392),np.clip(ux,608,680)),712+np.abs(706-uy)*.35); g=mix(b,lo,np.maximum(box(0,440,388,708),box(612,440,1000,708))); cv2.imwrite('../t4/ban9_b.png',g)
cv2.imwrite('../ev/x9.jpg',cv2.resize(np.hstack([cv2.imread(f'../t4/ban9_{v}.png')[:,360:1640] for v in 'fsb']),(1920,1200)))
