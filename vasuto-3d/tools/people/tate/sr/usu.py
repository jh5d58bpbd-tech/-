import sys; from PIL import Image
H='/home/user/-/'
for i in sys.argv[1:]: (lambda q:q.resize((1024,q.height//2),Image.LANCZOS))(Image.open(H+f'vasuto-3d/src/people/{i}_kami.webp')).save(H+f'vasuto-tomori/src/usu/{i}_kami.webp',quality=86,method=5,exact=True)
