#!/usr/bin/python3
import sys
import argparse
from pathlib import Path
import json
import base64
from PySide6.QtCore import QObject,Slot,QUrl,Qt
from PySide6.QtGui import QIcon,QPixmap,QColor,QDesktopServices
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWebEngineCore import QWebEnginePage,QWebEngineProfile,QWebEngineSettings
from PySide6.QtWebChannel import QWebChannel
from PySide6.QtWidgets import QApplication,QMessageBox,QFileDialog
from season import Store, SAVES, DATA, GAME, load_places
from artwork import artwork

HERE=Path(__file__).resolve().parent

class Bridge(QObject):
    def __init__(self,window,root,storage,game):
        super().__init__(window)
        self.window=window
        self.storage=storage
        self.store=Store(root,storage)
        self.art,self.notice=artwork(game,storage)
        try:
            load_places(game)
        except (OSError,ValueError,KeyError):
            self.notice+=' Country editing and free agent creation require a compatible local game. Check --game.'
        if 'hoop_land' in self.art:
            pix=QPixmap()
            pix.loadFromData(base64.b64decode(self.art['hoop_land'].split(',')[1]))
            window.setWindowIcon(QIcon(pix))
    @Slot(bool)
    def dirty(self,state):
        self.window.dirty=state
    @Slot(str,str,result=str)
    def call(self,action,args):
        try:
            params=json.loads(args)
            if action=='boot':res=dict(art=self.art,notice=self.notice,**self.store.scan())
            elif action=='scan':res=self.store.scan()
            elif action=='folder':
                folder=QFileDialog.getExistingDirectory(self.window,'Choose Season Saves or a save slot',str(self.store.root))
                if not folder:res=None
                else:
                    candidate=Store(folder,self.storage)
                    res=candidate.scan()
                    if not res['slots']:raise ValueError('Choose a Season Saves directory containing Save Slot folders.')
                    self.store=candidate
            elif action=='openBackups':
                self.store.storage.mkdir(parents=True,exist_ok=True)
                res=QDesktopServices.openUrl(QUrl.fromLocalFile(str(self.store.storage)))
            elif action=='load':res=self.store.load(**params)
            elif action=='save':res=self.store.save(**params)
            elif action=='history':res=self.store.history()
            elif action=='restore':res=self.store.restore(**params)
            else:raise ValueError('Unknown action')
            return json.dumps({'value':res},separators=(',',':'),allow_nan=False)
        except Exception as e:return json.dumps({'error':str(e) or type(e).__name__})

class LocalPage(QWebEnginePage):
    def acceptNavigationRequest(self,url,kind,main):
        return url==QUrl.fromLocalFile(str(HERE/'index.html'))

class Editor(QWebEngineView):
    dirty=False
    def __init__(self,root,storage,game):
        super().__init__()
        self.setWindowTitle('Hoop Land  •  Season Save Editor')
        self.setMinimumSize(900,640)
        screen=QApplication.primaryScreen().availableGeometry()
        self.resize(min(1390,screen.width()-50),min(950,screen.height()-70))
        self.setContextMenuPolicy(Qt.ContextMenuPolicy.NoContextMenu)
        self.profile=QWebEngineProfile(self)
        self.web=LocalPage(self.profile,self)
        self.web.setBackgroundColor(QColor('#0e1118'))
        self.web.settings().setAttribute(QWebEngineSettings.WebAttribute.LocalContentCanAccessRemoteUrls,False)
        self.setPage(self.web)
        self.channel=QWebChannel(self)
        self.bridge=Bridge(self,root,storage,game)
        self.channel.registerObject('editor',self.bridge)
        self.web.setWebChannel(self.channel)
        self.load(QUrl.fromLocalFile(str(HERE/'index.html')))
    def closeEvent(self,event):
        if self.dirty and QMessageBox.question(self,'Unsaved changes','Discard unsaved changes and quit?',QMessageBox.StandardButton.Discard|QMessageBox.StandardButton.Cancel,QMessageBox.StandardButton.Cancel)!=QMessageBox.StandardButton.Discard:
            event.ignore()
        else:event.accept()

def close_editor(window):
    # A private QWebEngineProfile must outlive its page in PySide.
    from shiboken6 import delete, isValid
    if isValid(window):
        if isValid(window.web):delete(window.web)
        delete(window)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description='Hoop Land season save editor')
    parser.add_argument('--saves',type=Path,default=SAVES)
    parser.add_argument('--game',type=Path,default=GAME)
    parser.add_argument('--storage',type=Path,default=DATA)
    parser.add_argument('--check',action='store_true',help='Run a read-only interface check and exit')
    parser.add_argument('--portable',action='store_true',help='Keep backups and art in a private data folder beside the editor')
    args=parser.parse_args()
    if args.portable:args.storage=HERE.parent/'data'
    app=QApplication([sys.argv[0]])
    app.setApplicationName('Hoop Land Season Editor')
    if sys.platform!='win32':app.setDesktopFileName('HoopLandEditor')
    window=Editor(args.saves,args.storage,args.game)
    window.show()
    status=app.exec()
    close_editor(window)
    sys.exit(status)
