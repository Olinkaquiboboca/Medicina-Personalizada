#!/usr/bin/env python3
"""Gera/valida SEO estático sem dependências externas. Execute na raiz ou de qualquer pasta."""
import argparse
import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit, urljoin
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BEGIN = '<!-- SEO:BEGIN (gerado por tools/seo.py) -->'
END = '<!-- SEO:END -->'
BLOCK = re.compile(re.escape(BEGIN) + r'.*?' + re.escape(END) + r'\n?', re.S)
HEAD = re.compile(r'<head\b[^>]*>.*?</head\s*>', re.I | re.S)
TAG = re.compile(r'<title\b[^>]*>.*?</title\s*>|<meta\b[^>]*>|<link\b[^>]*>', re.I | re.S)
ATTR = re.compile(r'''([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))''')
NS = 'http://www.sitemaps.org/schemas/sitemap/0.9'

def read_json(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))

def attrs(tag):
    return {m[0].lower(): next(x for x in m[1:] if x != '') if any(m[1:]) else '' for m in ATTR.findall(tag)}

def old_tag(m):
    tag = m.group(); a = attrs(tag)
    if tag.lower().startswith('<title') or (a.get('name','').lower() in {'description','robots','keywords'} or a.get('name','').lower().startswith('twitter:') or a.get('property','').lower().startswith('og:') or a.get('rel','').lower() in {'canonical','icon'}):
        return ''
    return tag

def esc(value):
    return html.escape(str(value), quote=True)

def meta(key, value, prop=False):
    return f'<meta {"property" if prop else "name"}="{esc(key)}" content="{esc(value)}"/>'

def ref(value): return {'@id':value}

def build():
    site=read_json('data/site-config.json')['site']; cfg=read_json('data/seo.json'); pages=cfg['pages']; image=cfg['image']
    base=site['publicUrl'].strip().rstrip('/')+'/'
    u=urlsplit(base)
    if u.scheme!='https' or not u.hostname or u.query or u.fragment or u.username or u.password or not u.path.endswith('/'):
        raise ValueError('site.publicUrl deve ser uma URL HTTPS pública, sem query ou fragmento.')
    name=site['title']; site_id=base+'#website'; publisher_id=base+'#equipe'; image_url=urljoin(base,image['path'])
    if not (ROOT/image['path']).is_file() or (ROOT/image['path']).stat().st_size>=300_000:
        raise ValueError('Imagem de compartilhamento ausente ou >= 300 KB.')
    if set(pages) != {p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*.html') if not any(part.startswith('.') for part in p.relative_to(ROOT).parts)}:
        raise ValueError('data/seo.json deve listar exatamente todas as páginas HTML públicas.')
    def canonical(path): return base if path=='index.html' else urljoin(base,path)
    website={'@type':'WebSite','@id':site_id,'url':base,'name':name,'description':pages['index.html']['description'],'inLanguage':'pt-BR','publisher':ref(publisher_id)}
    publisher={'@type':'Organization','@id':publisher_id,'name':'Equipe da mostra científica','url':canonical('pages/equipe.html')}
    output={}
    for path,m in pages.items():
        description=m['description']; url=canonical(path); page_id=url+'#webpage'; edu=m.get('educational',False)
        title=f'{m["title"]} · {name}' if path!='index.html' else f'{name} · {m["title"]}'
        if not 0<len(description)<=155: raise ValueError(f'Descrição inválida: {path}')
        page={'@type':m['type'],'@id':page_id,'url':url,'name':title,'description':description,'isPartOf':ref(site_id),'inLanguage':'pt-BR','primaryImageOfPage':{'@type':'ImageObject','url':image_url,'width':image['width'],'height':image['height']},'keywords':m['keywords']}
        graph=[website,publisher,page]
        if path!='index.html':
            trail=[('index.html','Início')]
            if edu: trail.append(('exposicao/index.html','Exposição digital'))
            elif path.startswith('pages/') and path not in {'pages/vitrine.html','pages/referencias.html'}: trail.append(('pages/vitrine.html','Mostra científica'))
            trail.append((path,m['name']))
            crumb={'@type':'BreadcrumbList','@id':url+'#breadcrumb','itemListElement':[{'@type':'ListItem','position':i,'name':label,'item':canonical(p)} for i,(p,label) in enumerate(trail,1)]}
            page['breadcrumb']=ref(crumb['@id']); graph.append(crumb)
        if edu:
            article={'@type':['Article','LearningResource'],'@id':url+'#article','headline':m['title'],'description':description,'inLanguage':'pt-BR','mainEntityOfPage':ref(page_id),'isPartOf':ref(site_id),'publisher':ref(publisher_id),'image':image_url,'keywords':m['keywords'],'learningResourceType':'Leitura ilustrada'}
            page['mainEntity']=ref(article['@id']); graph.append(article)
        if path=='exposicao/index.html':
            items=[p for p in pages if pages[p].get('educational')]
            listing={'@type':'ItemList','@id':url+'#nucleos','itemListElement':[{'@type':'ListItem','position':i,'url':canonical(p),'name':pages[p]['name']} for i,p in enumerate(items,1)]}
            page['mainEntity']=ref(listing['@id']); graph.append(listing)
        og={'title':title,'description':description,'type':'article' if edu else 'website','url':url,'site_name':name,'locale':'pt_BR','image':image_url,'image:secure_url':image_url,'image:type':image['type'],'image:width':image['width'],'image:height':image['height'],'image:alt':image['alt']}
        tw={'card':'summary_large_image','title':title,'description':description,'image':image_url,'image:alt':image['alt']}
        schema=json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False,indent=2).replace('<','\\u003c')
        lines=[BEGIN,f'<title>{esc(title)}</title>',meta('description',description),meta('robots','index, follow'),f'<link rel="canonical" href="{esc(url)}"/>',f'<link rel="icon" href="{esc("../"*path.count("/")+"favicon.ico")}" type="image/x-icon"/>',*[meta('og:'+k,v,True) for k,v in og.items()],*[meta('twitter:'+k,v) for k,v in tw.items()],'<script type="application/ld+json">',schema,'</script>',END]
        block='\n'.join(lines)+'\n'
        source=(ROOT/path).read_text(encoding='utf-8')
        def replace_head(match):
            head=match.group()
            if BLOCK.search(head): return BLOCK.sub(lambda _:block,head,count=1)
            head=TAG.sub(old_tag,head)
            # Insert after the viewport, keeping charset and other head data intact.
            viewport=next((m for m in TAG.finditer(head) if attrs(m.group()).get('name')=='viewport'),None)
            if viewport is None: raise ValueError(f'Viewport ausente em {path}')
            i=viewport.end(); return head[:i]+'\n'+block+head[i:].lstrip('\n')
        new,count=HEAD.subn(replace_head,source,count=1)
        if count!=1: raise ValueError(f'Head ausente: {path}')
        output[path]=new
    ET.register_namespace('',NS)
    sitemap=ET.Element(f'{{{NS}}}urlset')
    for path in pages:
        node=ET.SubElement(sitemap,f'{{{NS}}}url'); ET.SubElement(node,f'{{{NS}}}loc').text=canonical(path)
    ET.indent(sitemap,space='  ')
    output['sitemap.xml']='<?xml version="1.0" encoding="UTF-8"?>\n'+ET.tostring(sitemap,encoding='unicode')+'\n'
    output['robots.txt']='User-agent: *\nAllow: /\n\nSitemap: '+base+'sitemap.xml\n'
    return output

def main():
    parser=argparse.ArgumentParser(description=__doc__); parser.add_argument('--check',action='store_true'); args=parser.parse_args()
    try:
        output=build(); stale=[]
        for path,content in output.items():
            f=ROOT/path
            if not f.is_file() or f.read_text(encoding='utf-8')!=content:
                stale.append(path)
                if not args.check: f.write_text(content,encoding='utf-8')
        if args.check and stale: raise ValueError('Arquivos desatualizados: '+', '.join(stale))
        print(f'OK: {len(output)-2} páginas, sitemap.xml e robots.txt; '+('sem divergências' if args.check else f'{len(stale)} arquivos atualizados'))
    except (ValueError,KeyError,OSError) as exc:
        print(f'ERRO: {exc}',file=sys.stderr); return 1
    return 0

if __name__=='__main__': raise SystemExit(main())
