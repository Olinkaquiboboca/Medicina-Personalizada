#!/usr/bin/env python3
"""Teste independente do gerador: HTML, JSON-LD, URLs, sitemap e HTTP local."""
import json, threading, tempfile, unittest
from collections import Counter
from functools import partial
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen
from xml.etree import ElementTree as ET
from seo import ROOT, build, read_json, NS

class Head(HTMLParser):
    def __init__(self, source):
        super().__init__(); self.inside=False; self.title=False; self.ld=False
        self.titles=[]; self.schemas=[]; self.meta={}; self.links={}; self.counts=Counter(); self.feed(source)
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='head': self.inside=True
        if not self.inside: return
        if tag=='title': self.title=True; self.titles.append('')
        elif tag=='meta' and (a.get('name') or a.get('property')):
            k=a.get('name') or a.get('property'); self.meta[k]=a.get('content'); self.counts[k]+=1
        elif tag=='link':
            k=a.get('rel'); self.links[k]=a.get('href'); self.counts['link:'+str(k)]+=1
        elif tag=='script' and a.get('type')=='application/ld+json': self.ld=True; self.schemas.append('')
    def handle_startendtag(self,tag,attrs): self.handle_starttag(tag,attrs)
    def handle_endtag(self,tag):
        if tag=='head': self.inside=False
        if tag=='title': self.title=False
        if tag=='script': self.ld=False
    def handle_data(self,data):
        if self.title: self.titles[-1]+=data
        if self.ld: self.schemas[-1]+=data

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

class SEO(unittest.TestCase):
    def setUp(self):
        self.base=read_json('data/site-config.json')['site']['publicUrl'].rstrip('/')+'/'
        self.pages=read_json('data/seo.json')['pages']; self.image=read_json('data/seo.json')['image']
    def test_metadata(self):
        titles=[]; descs=[]; canonicals=[]
        for path,m in self.pages.items():
            with self.subTest(path=path):
                p=Head((ROOT/path).read_text()); canonical=self.base+('' if path=='index.html' else path)
                self.assertEqual(len(p.titles),1); self.assertEqual(len(p.schemas),1)
                self.assertEqual(p.links['canonical'],canonical); self.assertEqual(p.counts['link:canonical'],1)
                self.assertTrue((ROOT/path).parent.joinpath(p.links['icon']).is_file())
                expected={'description':m['description'],'robots':'index, follow','og:title':p.titles[0],'og:description':m['description'],'og:url':canonical,'og:type':'article' if m.get('educational') else 'website','og:locale':'pt_BR','og:site_name':read_json('data/site-config.json')['site']['title'],'og:image':self.base+self.image['path'],'og:image:secure_url':self.base+self.image['path'],'og:image:type':self.image['type'],'og:image:width':str(self.image['width']),'og:image:height':str(self.image['height']),'twitter:card':'summary_large_image','twitter:title':p.titles[0],'twitter:description':m['description'],'twitter:image':self.base+self.image['path']}
                for k,v in expected.items(): self.assertEqual(p.meta[k],v,k); self.assertEqual(p.counts[k],1,k)
                self.assertTrue(p.meta['og:image:alt']); self.assertEqual(p.meta['twitter:image:alt'],p.meta['og:image:alt']); self.assertLessEqual(len(p.meta['description']),155)
                schema=json.loads(p.schemas[0]); self.assertEqual(schema['@context'],'https://schema.org'); graph=schema['@graph']; ids={n['@id']:n for n in graph}; self.assertEqual(len(ids),len(graph)); self.assertEqual(ids[canonical+'#webpage']['url'],canonical)
                self.assertEqual(ids[canonical+'#webpage']['description'],m['description'])
                self.assertEqual(ids[self.base+'#website']['@type'],'WebSite')
                if m.get('educational'): self.assertIn('LearningResource',ids[canonical+'#article']['@type'])
                if path!='index.html': self.assertEqual(ids[canonical+'#breadcrumb']['itemListElement'][-1]['item'],canonical)
                titles+=p.titles; descs.append(p.meta['description']); canonicals.append(canonical)
        self.assertEqual(len(set(titles)),len(self.pages)); self.assertEqual(len(set(descs)),len(self.pages))
        locs=[n.text for n in ET.parse(ROOT/'sitemap.xml').findall(f'.//{{{NS}}}loc')]
        self.assertEqual(locs,canonicals); self.assertEqual(len(set(locs)),len(self.pages))
        self.assertIn('Sitemap: '+self.base+'sitemap.xml',(ROOT/'robots.txt').read_text())
    def test_idempotence(self):
        for path,content in build().items(): self.assertEqual((ROOT/path).read_text(),content,path)
    def test_http_subpath(self):
        with tempfile.TemporaryDirectory() as tmp:
            mount=Path(tmp)/'Medicina-Personalizada'; mount.symlink_to(ROOT,target_is_directory=True)
            with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=tmp)) as server:
                thread=threading.Thread(target=server.serve_forever,daemon=True); thread.start()
                try:
                    root=f'http://127.0.0.1:{server.server_port}/Medicina-Personalizada/'
                    for path in self.pages:
                        with urlopen(root+('' if path=='index.html' else path),timeout=5) as response:
                            self.assertEqual(response.status,200); self.assertEqual(len(Head(response.read().decode()).schemas),1)
                    with urlopen(root+self.image['path']) as response:
                        self.assertEqual(response.headers.get_content_type(),'image/jpeg'); data=response.read(); self.assertTrue(data.startswith(b'\xff\xd8')); self.assertLess(len(data),300000)
                    for path in ['sitemap.xml','robots.txt','favicon.ico']:
                        with urlopen(root+path) as response: self.assertEqual(response.status,200); response.read()
                finally: server.shutdown(); thread.join()

if __name__=='__main__': unittest.main(verbosity=2)
