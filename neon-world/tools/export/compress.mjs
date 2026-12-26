// GLB を meshopt で縮める。使い方: node compress.mjs 入力.glb 出力.glb
// 事前に: npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, resample } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const d = await io.read(process.argv[2]); await d.transform(resample(), meshopt({ encoder: MeshoptEncoder, level: 'high' })); await io.write(process.argv[3], d)
const e = await io.read(process.argv[3]), r = e.getRoot(); console.log(r.listMeshes().flatMap((m) => m.listPrimitives().map((p) => p.getIndices().getCount() / 3)).join('+'), '三角形', r.listAnimations().length, '動き', r.listSkins()[0].listJoints().length, '骨', r.listTextures().map((t) => `${t.getMimeType()} ${t.getSize()}`).join(' '))
