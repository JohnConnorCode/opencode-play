"""Prepare the licensed reference meshes for the browser atlas.

Usage: python3 scripts/build-body-atlas.py /path/to/source-downloads /tmp/body-atlas-build
Inputs and attribution are documented in models/README.md. No runtime dependency.
"""
import csv
import json
import re
import struct
import sys
import zipfile
from pathlib import Path
import numpy as np

source, out = map(Path, sys.argv[1:])
out.mkdir(parents=True, exist_ok=True)
archive = zipfile.ZipFile(source / 'bodyparts.zip')
members = {}
for kind in ['isa', 'part']:
    for row in csv.DictReader(open(source / f'{kind}-members.txt'), delimiter='\t'):
        members.setdefault(row['name'], set()).add(row['element file id'])

scale = 7.8 / (1641.36 + 78.1112)
def normalize(v):
    return np.column_stack(((v[:, 0] + .647) * scale,
                            (v[:, 2] - 781.6244) * scale,
                           -(v[:, 1] + 100.7677) * scale)).astype('<f4')

entries = []
buckets = {}
def add(part, role, name, identifier, vertices, indices):
    assert np.isfinite(vertices).all(), f'Nonfinite coordinates: {identifier}'
    assert indices.size and indices.max() < len(vertices), f'Invalid indices: {identifier}'
    idx = len(entries)
    vertices.astype('<f4').tofile(out / f'{idx}.pos')
    indices.astype('<u4').tofile(out / f'{idx}.idx')
    entries.append(dict(part=part, role=role, name=name, sourceId=identifier,
                        vertices=len(vertices), triangles=len(indices)//3))
    buckets.setdefault(part, []).append(vertices)

def obj(identifier):
    text = archive.read(f'isa_BP3D_4.0_obj_99/{identifier}.obj').decode()
    name = (re.search(r'# English name\s*:\s*(.+)', text) or [None,identifier])[1].strip()
    vertices = np.array([list(map(float, line.split()[1:4])) for line in text.splitlines() if line.startswith('v ')], dtype=np.float32)
    faces = []
    for line in text.splitlines():
        if line.startswith('f '):
            face = [int(p.split('/')[0])-1 for p in line.split()[1:]]
            for i in range(1, len(face)-1): faces.extend([face[0], face[i], face[i+1]])
    return name, normalize(vertices), np.array(faces, dtype=np.uint32)

selections = {
    'brain': ['brain'], 'heart': ['heart'], 'lungs': ['right lung', 'left lung', 'trachea'],
    'stomach': ['stomach', 'esophagus'], 'intestines': ['small intestine', 'large intestine'],
    'liver': ['liver'], 'kidneys': ['kidney', 'left ureter', 'right ureter'],
    'bladder': [], 'pancreas': ['pancreas'], 'spleen': ['spleen'],
    'eyes': ['right eyeball', 'left eyeball'], 'bones': ['bone organ'],
    'muscles': ['muscle organ'], 'skin': ['skin'], 'diaphragm': ['diaphragm'],
    'nerves': ['spinal cord'],
}
extras = {'heart': ['FJ2428','FJ2966','FJ3413','FJ3645'], 'kidneys': ['FJ3144','FJ3146'],
          'eyes': ['FJ1313','FJ1364'], 'nerves': ['FJ1772','FJ1819']}
for part, names in selections.items():
    identifiers = set(extras.get(part, []))
    for name in names: identifiers.update(members.get(name, []))
    for identifier in sorted(identifiers):
        name, vertices, indices = obj(identifier)
        lower = name.lower()
        role = 'outer'
        if part == 'brain' and any(s in lower for s in ['ventricle', 'aqueduct']): continue
        if part == 'heart':
            role = ('chamber' if 'cavity' in lower else 'valve' if any(s in lower for s in ['valve','leaflet','papillary']) else 'vein' if any(s in lower for s in ['vein','sinus']) else 'artery' if 'artery' in lower else 'outer')
        if part == 'lungs':
            if not any(s in lower for s in ['bronch','trachea']): continue
            role = 'airway'
        if part == 'liver':
            if any(s in lower for s in ['vein','artery','tree','duct','tributary','branch']): continue
        if part == 'pancreas' and 'duct' in lower: role = 'duct'
        if part == 'pancreas' and name == 'Pancreas': continue # overlapping aggregate
        if part == 'kidneys' and 'ureter' in lower: role = 'ureter'
        if part == 'stomach' and 'esophagus' in lower: role = 'esophagus'
        if part == 'eyes':
            role = next((s for s in ['sclera','cornea','iris','lens','optic nerve'] if s in lower), '')
            if not role: continue
        if part in ['bones','muscles']:
            if identifier == 'FJ2428' or any(s in lower for s in ['ventricle','atrium','tongue','pharynge','rectus capitis']): continue
            role = 'head' if vertices[:,1].mean() > 2.9 else 'body'
            if 'left' in lower and vertices[:,0].mean() > .4:
                if vertices[:,0].mean() > .9 and vertices[:,1].max() < 1.75: role = 'forearm'
                if 'biceps brachii' in lower: role = 'biceps'
                if 'triceps brachii' in lower: role = 'triceps'
        add(part, role, name, identifier, vertices, indices)

# BodyParts3D contains the bronchial tree, but no lung parenchyma. Use HRA's
# segmented lung surfaces; register each lung to the corresponding reference
# bronchial envelope. The public model note identifies this composite atlas.
blob = (source / 'hra.glb').read_bytes()
json_length = struct.unpack_from('<I', blob, 12)[0]
gltf = json.loads(blob[20:20+json_length])
binary = memoryview(blob)[28+json_length:]
world = {}
def matrix(node):
    if 'matrix' in node: return np.array(node['matrix']).reshape(4,4,order='F')
    x,y,z,w = node.get('rotation', [0,0,0,1])
    m = np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w,0],
                  [2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w,0],
                  [2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y,0],[0,0,0,1.]])
    m[:3,:3] *= node.get('scale',[1,1,1])
    m[:3,3] = node.get('translation',[0,0,0])
    return m
def visit(index, parent):
    world[index] = parent @ matrix(gltf['nodes'][index])
    for child in gltf['nodes'][index].get('children',[]): visit(child, world[index])
for index in gltf['scenes'][gltf.get('scene',0)]['nodes']: visit(index,np.eye(4))
def accessor(index):
    a = gltf['accessors'][index]; view = gltf['bufferViews'][a['bufferView']]
    dtype = {5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]
    width = {'SCALAR':1,'VEC3':3}[a['type']]
    offset = view.get('byteOffset',0)+a.get('byteOffset',0)
    result = np.frombuffer(binary, dtype=dtype, count=a['count']*width, offset=offset)
    return result.reshape(-1,width) if width>1 else result
for side, indices, target in [
    ('left',range(855,868),[[.08,1.30,-.38],[.62,2.60,.34]]),
    ('right',range(871,886),[[-.57,1.25,-.37],[.03,2.57,.34]])]:
    chunks = []
    for index in indices:
        node = gltf['nodes'][index]
        if 'mesh' not in node or 'hilum' in node['name']: continue
        for p in gltf['meshes'][node['mesh']]['primitives']:
            v = accessor(p['attributes']['POSITION'])
            v = np.einsum('ij,kj->ki',world[index],np.column_stack((v,np.ones(len(v)))))[:,:3]
            chunks.append((node,v,accessor(p['indices']).astype(np.uint32)))
    all_v = np.concatenate([v for _,v,_ in chunks]); lo,hi = all_v.min(0),all_v.max(0)
    # HRA world coordinates are X/Y/Z; Y is height. No axis permutation.
    target_lo,target_hi = np.array(target)
    for node,v,idx in chunks:
        v = (v-lo)/(hi-lo)*(target_hi-target_lo)+target_lo
        add('lungs','outer',node['extras']['label'],f'HRA:{node["name"]}',v,idx)

bladder_chunks = []
for index in [665,666,671,672]:
    node=gltf['nodes'][index]
    for p in gltf['meshes'][node['mesh']]['primitives']:
        v=accessor(p['attributes']['POSITION'])
        v=np.einsum('ij,kj->ki',world[index],np.column_stack((v,np.ones(len(v)))))[:,:3]
        bladder_chunks.append((node,v,accessor(p['indices']).astype(np.uint32)))
all_v=np.concatenate([v for _,v,_ in bladder_chunks]);lo,hi=all_v.min(0),all_v.max(0)
_,reference,_=obj('FJ3149');target_lo,target_hi=reference.min(0),reference.max(0)
for node,v,idx in bladder_chunks:
    v=(v-lo)/(hi-lo)*(target_hi-target_lo)+target_lo
    add('bladder','outer',node['extras']['label'],f'HRA:{node["name"]}',v,idx)

meta = dict(parts={}, source='BodyParts3D 4.0 + Human Reference Atlas', entries=entries)
for part, chunks in buckets.items():
    v = np.concatenate(chunks); lo,hi=v.min(0),v.max(0)
    meta['parts'][part] = dict(min=lo.tolist(),max=hi.tolist(),center=((lo+hi)/2).tolist(),size=(hi-lo).tolist())
json.dump(meta,open(out/'source.json','w'))
print(f'Prepared {len(entries)} reference meshes; {sum(e["triangles"] for e in entries):,} source triangles.')
