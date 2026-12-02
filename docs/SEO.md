# SEO técnico e compartilhamento

## Publicação

O site é estático (HTML/CSS/JS), sem build obrigatório. Os metadados são escritos diretamente no `<head>` das 19 páginas, sem depender da execução de JavaScript pelos crawlers. Não é necessário instalar dependências para publicar.

A URL `https://olinkaquiboboca.github.io/Medicina-Personalizada/` foi inferida do remoto Git e da configuração `.nojekyll`. O repositório público existe, mas a URL de implantação não pôde ser confirmada durante a auditoria. Confirme em **GitHub → Settings → Pages**. Se for diferente, substitua `site.publicUrl` em `data/site-config.json` pela URL HTTPS completa da raiz do site, incluindo eventual subdiretório. Não use localhost como canonical.

## Manutenção

- `data/site-config.json`: URL pública e nome do site.
- `data/seo.json`: título, descrição de até 155 caracteres, palavras-chave editoriais e tipo de cada página, além da configuração da imagem compartilhada. Palavras-chave são incluídas no JSON-LD; não foi adicionada a antiga meta tag `keywords`, que o Google não usa para ranking.
- `og-image.jpg`: imagem compartilhada em todas as páginas, JPEG de 1200 × 630 px (47.496 bytes). Derivada da ilustração de DNA do NHGRI já presente em `assets/images/nucleos/n01-dna.png`, creditada como domínio público no acervo original. Se substituir, mantenha JPEG 1200 × 630 e menos de 300 KB, atualize o texto alternativo se necessário e, se a plataforma mantiver cache, use um novo nome de arquivo em `data/seo.json`.
- `tools/seo.py`: gerador idempotente usando apenas a biblioteca padrão do Python (3.9+). Ao editar URL, título ou metadados, execute na pasta do projeto:

```bash
python3 tools/seo.py
python3 tools/seo.py --check
python3 tools/test_seo.py
```

O primeiro comando regenera os blocos SEO, sitemap e robots; os outros validam. Faça commit dos HTML gerados, não apenas do JSON. O título da aba e canonical agora são estáticos; as demais personalizações por JSON e os comportamentos do site permanecem como antes. Ao adicionar uma página HTML pública, adicione também sua entrada no arquivo SEO. As descrições foram escritas com base no conteúdo existente, não calculadas a cada carregamento.

## Cobertura

- Título e descrição próprios, canonical absoluto, index/follow, favicon e Open Graph / X Cards em cada página.
- JSON-LD: WebSite, Organization (equipe da mostra), WebPage, AboutPage, CollectionPage, BreadcrumbList, ItemList (índice dos núcleos), Article/LearningResource (10 leituras). Não foram declarados produtos, consultório médico, avaliações, autoria individual ou datas de publicação inexistentes.
- Galeria e vídeos estão vazios no JSON atual. Não há marcação de fotos ou vídeos fictícios. Quando houver conteúdo, revise suas descrições e considere dados VideoObject apenas para vídeos efetivamente disponíveis. Todas as páginas estão indexáveis conforme solicitado; avalie noindex temporário para páginas sem conteúdo se o objetivo mudar.
- A página inicial usa a raiz com `/` como canonical; a página da exposição usa o caminho existente `exposicao/index.html`. O sitemap contém exatamente os 19 canonicals. Não há `lastmod` inventado.
- O `robots.txt` permite rastreamento e referencia o sitemap. Atenção: no GitHub Pages de projeto, ele ficará dentro de `/Medicina-Personalizada/`; robôs interpretam o robots.txt apenas na raiz do host (`https://olinkaquiboboca.github.io/robots.txt`). Caso controle o site raiz do usuário, inclua nele a diretiva Sitemap do projeto. Caso contrário, envie o sitemap diretamente ao Search Console; o arquivo do projeto também estará pronto para uma futura hospedagem na raiz de um domínio.

## Após publicar

1. Abra a URL pública, o `og-image.jpg` e `sitemap.xml` e confirme resposta HTTP 200 sem login.
2. Cadastre uma propriedade de prefixo de URL no Google Search Console e envie `sitemap.xml`. Use a inspeção de URL para a página inicial e os núcleos. A indexação não é imediata nem garantida.
3. Valide o JSON-LD com https://validator.schema.org/ e, para tipos elegíveis, https://search.google.com/test/rich-results. A existência de JSON-LD não garante resultados ricos; tipos educativos nem sempre têm uma apresentação especial na busca. O Google também não oferece nome de site independente para um subdiretório.
4. Teste o compartilhamento real em WhatsApp, LinkedIn e X após publicar. O LinkedIn oferece o Post Inspector (https://www.linkedin.com/post-inspector/). O Instagram não oferece cartões OG em todas as superfícies (feed, stories e mensagens se comportam de forma diferente). Cada serviço decide o formato e pode manter prévias antigas em cache.
5. Antes de ampliar a indexação, confirme autorização para divulgação pública de nomes, retratos de alunos e registros da mostra; SEO não é mecanismo de privacidade.

## Validação local

- 19/19 títulos, descrições e canonicals únicos; descrições <=155 caracteres.
- 19/19 blocos JSON-LD parseáveis, URLs coerentes e sem tags duplicadas.
- 19 páginas servidas por HTTP local no subdiretório equivalente ao GitHub Pages, com sitemap, robots, favicon e imagem acessíveis.
- JPEG conferido com 1200 × 630 px e tamanho de 47.496 bytes.
- Regeneração idempotente e sintaxe do JavaScript modificado verificadas.
- Corpo HTML das 19 páginas idêntico ao ZIP de origem. Não foi executado teste visual completo nem validação de crawlers em produção, pois o domínio publicado não pôde ser acessado.

## Referências técnicas

- https://ogp.me/
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
- https://developers.google.com/crawling/docs/robots-txt/create-robots-txt
- https://developers.google.com/search/docs/appearance/site-names
- https://schema.org/LearningResource
