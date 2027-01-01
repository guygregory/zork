// Serialize the local-space sculpts, preserving the pivot of each joint.
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import fs from 'node:fs'
import path from 'node:path'

const [, , directory, name] = process.argv
const doc = new Document(),
  buf = doc.createBuffer()
const read = (attr, format, ArrayType = Float32Array) => {
  const b = fs.readFileSync(path.join(directory, attr))
  return doc
    .createAccessor()
    .setType(format)
    .setBuffer(buf)
    .setArray(new ArrayType(b.buffer, b.byteOffset, b.byteLength / ArrayType.BYTES_PER_ELEMENT))
}
const primitive = doc
  .createPrimitive()
  .setAttribute('POSITION', read('position', 'VEC3'))
  .setAttribute('NORMAL', read('normal', 'VEC3'))
  .setAttribute('COLOR_0', read('color', 'VEC3'))
  .setIndices(read('indices', 'SCALAR', Uint32Array))
const root = doc.createNode(name).setMesh(doc.createMesh().addPrimitive(primitive))
doc.createScene().addChild(root)
await MeshoptEncoder.ready
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
await doc.transform(
  meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 11 }),
)
await io.write(path.resolve(import.meta.dirname, '../../public/models', name + '.glb'), doc)
