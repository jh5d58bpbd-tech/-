# 25㎡ワンルーム（仮プラン）の3Dと静止画

```
python3 textures.py 4.5   # 素材と景色（Poly Haven CC0、要ネット）
python3 plan.py           # 平面図
python3 render.py         # 静止画 昼夜8枚（--draft で試し描き）
python3 walk.py bake      # 3Dの照明を焼く（約20分）
DAY=0.17 NIGHT=0.075 python3 walk.py export
python3 walk.py pack      # 単体HTML
```
パース本体（perse_handoff）と perse_kit が要る。部屋の形は studio.py。
