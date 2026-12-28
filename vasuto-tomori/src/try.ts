import { L } from './look'
import { View } from './view'
import { makeTown } from './town'
import { makeLand } from './land'
import { SKIN } from './place'
import { noiseTexture } from '@hito/world/noise'
import { Vector3 } from 'three'
L.uNz.value = noiseTexture(); const v = new View(document.querySelector('canvas')!), i = +location.hash.slice(1), t = i ? makeLand(i - 1).P : makeTown(); t.skin ??= SKIN; v.scene.add(t.root); t.show(true); v.shade(t.cx, t.cz, i ? 74 : 42, t.skin)
Object.assign(window, { v, t, L, shot: (x: number, y: number, z: number, far = 1, pitch = 0.8) => { v.far = far; v.pitch = pitch; const p = new Vector3(x, y, z); (L.uMan.value as Vector3).copy(p); v.look(p, -1); v.draw(0) }, tri: t.b.p.length / 9 + t.f.b.p.length / 9, ok: 1 })
