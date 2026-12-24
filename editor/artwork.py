"""Use the user's locally installed textures. The index contains offsets only."""
import base64
import hashlib
import json
from pathlib import Path
import re
import struct
from urllib.parse import unquote
from PySide6.QtCore import QBuffer, QIODevice, Qt
from PySide6.QtGui import QImage,QImageReader

INDEX=Path(__file__).with_name('art-index.json')

def _logo_file(slot,reference):
    """Map a save's Windows/Proton reference to this save tree only."""
    if not isinstance(reference,str) or not reference or len(reference)>4096:return
    path=unquote(reference.strip()).replace('\\','/')
    if path.lower().startswith('file:///'):path=path[8:]
    if '://' in path or path.startswith('//') or '\0' in path:return
    parts=[p for p in path.split('/') if p not in ('','.')]
    if '..' in parts or not parts:return
    root=slot
    for i,part in enumerate(parts):
        if part in ('Workshop Images','Custom Logos','Cached Images'):
            root=slot.parent.parent/part
            parts=parts[i+1:]
            break
        if part==slot.name:
            parts=parts[i+1:]
            break
    else:
        if path.startswith('/') or re.match(r'^[A-Za-z]:',path):return
    if not parts or root.is_symlink() or root.is_junction():return
    if any(':' in part for part in parts):return
    file=root.joinpath(*parts).resolve()
    if file.is_relative_to(root) and file.is_file():return file

def league_logo(slot,d):
    """Decode only bounded local images. Never pass a save URL to WebEngine."""
    refs=(d.get('logoURL'),d.get('meta',{}).get('slot',{}).get('logoURL'))
    for ref in refs:
        try:
            file=_logo_file(slot,ref)
            if not file or file.stat().st_size>8*1024*1024:continue
            reader=QImageReader(str(file))
            reader.setDecideFormatFromContent(True)
            if bytes(reader.format()) not in (b'png',b'jpeg',b'webp'):continue
            size=reader.size()
            if size.isEmpty() or max(size.width(),size.height())>4096:continue
            im=reader.read()
            if im.isNull():continue
            if max(im.width(),im.height())>256:
                im=im.scaled(256,256,Qt.AspectRatioMode.KeepAspectRatio,Qt.TransformationMode.SmoothTransformation)
            buf=QBuffer()
            buf.open(QIODevice.OpenModeFlag.WriteOnly)
            if im.save(buf,'PNG'):
                return 'data:image/png;base64,'+base64.b64encode(buf.data()).decode()
        except (OSError,ValueError,RuntimeError):
            continue
    return ''

def bundle_slice(game,manifest,start,end):
    blob=(game/'Hoop Land_Data/data.unity3d').read_bytes()
    if hashlib.sha256(blob).hexdigest()!=manifest['digest']:
        raise ValueError('The installed art bundle has changed.')
    from lz4.block import decompress
    def expand(data,n):return decompress(data,uncompressed_size=n)
    size,n=struct.unpack_from('>II',blob,38)
    info=expand(blob[64:64+size],n)
    offset=(64+size+15)&~15
    position=0
    raw=bytearray()
    for i in range(int.from_bytes(info[16:20],'big')):
        n,size,flags=struct.unpack_from('>IIH',info,20+10*i)
        if position+n>start:
            chunk=blob[offset:offset+size]
            block=expand(chunk,n) if flags&63 else chunk
            raw.extend(block[max(0,start-position):end-position])
        position+=n
        offset+=size
        if position>=end:break
    if len(raw)!=end-start:raise ValueError('Incomplete game bundle.')
    return raw

def read_art(game):
    manifest=json.loads(INDEX.read_text())
    catalog=manifest['assets']
    limit=max(v[0]+(v[1] if len(v)==2 else v[1]*v[2]*v[3]) for v in catalog.values())
    raw=bundle_slice(game,manifest,0,limit)
    result={}
    for k,v in catalog.items():
        if k=='pixel':
            data=raw[v[0]:v[0]+v[1]]
            mime='font/ttf'
        else:
            start,w,h,bpp=v
            data=bytes(raw[start:start+w*h*bpp])
            fmt=QImage.Format.Format_RGBA8888 if bpp==4 else QImage.Format.Format_RGB888
            im=QImage(data,w,h,w*bpp,fmt).flipped()
            buff=QBuffer()
            buff.open(QIODevice.OpenModeFlag.WriteOnly)
            im.save(buff,'PNG')
            data=bytes(buff.data())
            mime='image/png'
        result[k]='data:'+mime+';base64,'+base64.b64encode(data).decode()
    return result

def artwork(game,storage):
    # Keep a private local cache for continued use after a Steam update.
    path=storage/'local-art-v1.json'
    try:
        result=read_art(game)
    except Exception as exc:
        try:return json.loads(path.read_text()),'Using cached game art.'
        except Exception:return {},str(exc)+' Using a simplified preview.'
    try:
        storage.mkdir(parents=True,exist_ok=True)
        path.write_text(json.dumps(result))
    except OSError:pass
    return result,''
