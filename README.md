# Medicina personalizada — M6 RC4 (diretório da equipe)

Revisão incremental da M6 RC1 enviada. O site permanece estático, sem backend, e o conteúdo didático dos dez núcleos e do Atlas original foi preservado. A galeria agora é reservada aos registros da equipe e da feira; as 58 figuras do acervo científico encontram-se em **Fontes e créditos**.

## Como executar no Ubuntu

Abra o terminal na pasta extraída (aquela que contém `index.html`):

```bash
python3 iniciar_site.py
```

Acesse `http://localhost:8000/`. Não abra `index.html` diretamente com `file://`, pois o navegador pode bloquear a leitura dos JSON. Para atualizar, salve o JSON e recarregue a página (Ctrl+Shift+R se necessário). Para o GitHub Pages, publique também os arquivos JSON e as mídias locais. Não é necessário compilar ou instalar pacotes.

## Diretório da equipe

A RC4 apresenta cartões responsivos, busca e grupos opcionais. Consulte `docs/RC4-EQUIPE.md`. O JSON da RC3 permanece compatível.

## Onde editar

- `data/team.json`: equipe e retratos.
- `data/media.json`: fotografias, capa opcional da galeria e vídeos.
- `data/event.json`: informações da feira.
- `data/site-config.json`: título, subtítulo, tema, URL pública e modo de mídia.
- `data/editor-content.json`: textos, imagens, cores e blocos de mídia vinculados ao HTML.

Leia `docs/GUIA-PERSONALIZACAO.md` para exemplos completos, `docs/MAPA-PARAMETROS.md` para encontrar uma chave, e `docs/AUDITORIA.md` para o diagnóstico e limites. Os modelos de JSON em `docs/exemplos/` são exemplos **não publicados**; não substitua todo um arquivo sem preservar os seus registros reais.

## Testes de manutenção (opcionais)

```bash
python3 tests/validate_project.py
node tests/test-config.cjs
```

A verificação estrutural usa a biblioteca padrão de Python. O teste de lógica usa Node.js (sem dependências npm). O layout de 30 participantes foi verificado em Chromium isolado, com dados de teste; a navegação HTTP integral foi bloqueada por política administrativa. Consulte docs/RC4-EQUIPE.md.

## Enquadramento das imagens por JSON

Consulte [o guia rápido de enquadramento](docs/ENQUADRAMENTO-IMAGENS.md) para ajustar proporção, preenchimento, posição e zoom.

## SEO e compartilhamento

Metadados estáticos nas 20 páginas, imagem `og-image.jpg`, `robots.txt` e `sitemap.xml`. Consulte [docs/SEO.md](docs/SEO.md) para confirmar a URL pública e atualizar os metadados.

## Revista Científica Estud+

O destaque está na página inicial (`#revista-destaque`). O leitor fica em `revista/index.html`; PDF original, páginas WebP e controles estão em `assets/revista/`. Não há dependências externas.

A checagem global de SEO possui duas limitações já existentes no ZIP: `og-image.jpg` excede 300 KB e o HTML de verificação do Google não faz parte da lista de páginas editoriais. Ambos foram preservados.
