import os
import sys
import runpy
from pathlib import Path

root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
if '--check' not in sys.argv[1:]:
    runpy.run_path(str(root/'editor.py'),run_name='__main__')
    raise SystemExit

# Diagnostic only. Render the picker and read a league without writing a save.
import argparse
import tempfile
from editor import QApplication,Editor,SAVES,GAME,Qt,close_editor
from PySide6.QtCore import QTimer,qVersion
from season import CITIES
parser=argparse.ArgumentParser()
parser.add_argument('--check',action='store_true')
parser.add_argument('--game',type=Path,default=GAME)
parser.add_argument('--saves',type=Path,default=SAVES)
parser.add_argument('--storage',type=Path)
opts=parser.parse_args()
app=QApplication([sys.argv[0]])
with tempfile.TemporaryDirectory() as tmp:
    win=Editor(opts.saves,Path(tmp),opts.game)
    win.setAttribute(Qt.WidgetAttribute.WA_DontShowOnScreen)
    win.show()
    print('Bundled Python',sys.version.split()[0],'Qt',qVersion(),flush=True)
    print('Local graphics and font',len(win.bridge.art),'Countries',len(CITIES),flush=True)
    if win.bridge.notice:print(win.bridge.notice,flush=True)
    probe="""(()=>{
        if(typeof library==='undefined'||!library||busy)return 'waiting';
        if(dialog.open)return 'error';
        if(!D){
           if(!document.querySelector('.slots'))return 'waiting';
           const list=library.slots.flatMap(s=>s.files.filter(f=>!f.error).map(f=>[s.name,f.file,!!f.logo]));
           if(!list.length)return 'ready (no leagues)';
           const entry=list.find(x=>x[2])||list[0];
           slot=entry[0]; handle('load:'+entry[1]);return 'waiting'
        }
        if(info.logo&&!document.querySelector('.badge.leagueMark')?.naturalWidth)return 'waiting';
        if(D.players.length&&!document.querySelector('.hero img')?.naturalWidth)return 'waiting';
        return 'ready (league loaded, '+D.players.length+' players, custom logo '+Boolean(info.logo)+')'
    })()"""
    def done(value):
        if value=='waiting':
            QTimer.singleShot(180,check)
        else:
            print('Interface:',value,flush=True)
            app.exit(0 if str(value).startswith('ready') else 1)
    def check():win.web.runJavaScript(probe,0,done)
    QTimer.singleShot(500,check)
    QTimer.singleShot(35000,lambda:app.exit(2))
    result=app.exec()
    win.close()
    close_editor(win)
    app.processEvents()
sys.exit(result)
