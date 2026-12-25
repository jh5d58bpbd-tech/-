# uc.js の3枚から、人の所だけを切り出して並べる → out/s2.png
from PIL import Image
a=[Image.open(f'uc_phone2_{n}.png').convert('RGB') for n in('mioF','tomo','tsu')];w,h=a[0].size
c=[a[0].crop((int(w*.2),int(h*.38),int(w*.85),h)),a[1].crop((int(w*.25),int(h*.3),int(w*.75),int(h*.9))),a[2].crop((int(w*.2),int(h*.3),int(w*.85),h))];H=900;c=[i.resize((i.width*H//i.height,H)) for i in c];I=Image.new('RGB',(sum(i.width for i in c),H));x=0
for i in c: I.paste(i,(x,0));x+=i.width
I.save('out/s2.png')
