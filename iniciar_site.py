#!/usr/bin/env python3
"""Servidor local sem cache, sempre na raiz deste projeto; somente biblioteca padrão."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import argparse, json
ROOT = Path(__file__).resolve().parent

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0')
        super().end_headers()

def preflight():
    print('Raiz servida:', ROOT, flush=True)
    for name in ('team.json','media.json','event.json','site-config.json','editor-content.json'):
        try:
            value=json.loads((ROOT/'data'/name).read_text(encoding='utf-8-sig'))
            if not isinstance(value, dict): raise ValueError('esperado objeto JSON')
            print(f'OK data/{name}', flush=True)
            if name == 'team.json':
                if not isinstance(value.get('members'), list): raise ValueError('members precisa ser lista')
                for m in value['members']:
                    if not isinstance(m, dict) or m.get('published') is not True: continue
                    photo=m.get('photo') or {}; path=photo if isinstance(photo,str) else (photo.get('src') or (photo.get('offline') or {}).get('path') or photo.get('offlinePath')) if isinstance(photo,dict) else None
                    if isinstance(photo,dict) and photo.get('published') is False: continue
                    if not path: print('  SEM FOTO:',m.get('name')); continue
                    if not isinstance(path,str): print('  ERRO: caminho não textual'); continue
                    if path.startswith('https://'): print('  FOTO REMOTA (não verificada):',path); continue
                    full=(ROOT/path).resolve()
                    if not path.startswith('assets/') or not full.is_relative_to(ROOT/'assets'): print('  ERRO caminho inválido:', path); continue
                    print('  FOTO EXISTE:' if full.is_file() else '  FOTO NÃO ENCONTRADA:',path,flush=True)
        except Exception as e: print(f'ERRO data/{name}: {e}',flush=True)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8000);parser.add_argument('--bind',default='127.0.0.1');parser.add_argument('--check',action='store_true');args=parser.parse_args()
    preflight()
    if args.check:return
    try:
        with ThreadingHTTPServer((args.bind,args.port),partial(Handler,directory=str(ROOT))) as server:
            print(f'Equipe: http://{args.bind}:{server.server_port}/pages/equipe.html',flush=True)
            print('Ctrl+C para encerrar.',flush=True)
            server.serve_forever()
    except KeyboardInterrupt: pass
    except OSError as e: raise SystemExit(f'Não foi possível iniciar: {e}. Tente --port 8001.')
if __name__=='__main__':main()
