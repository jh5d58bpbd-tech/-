import sys; from PIL import Image
H='/home/user/-/'
for i in sys.argv[1:]: Image.open(H+f'vasuto-3d/src/people/{i}_kami.webp').resize((1024,1024),Image.LANCZOS).save(H+f'vasuto-tomori/src/usu/{i}_kami.webp',quality=86,method=5,exact=True)
