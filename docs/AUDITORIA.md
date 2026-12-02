# Auditoria RC1 → RC2

Base: ZIP `Medicina-Personalizada-M6-RC1-publicacao(1).zip`.

## Constatações na RC1

- 19 páginas HTML principais; Atlas independente em `muhahah/` fora da contagem.
- `editor-content.json`: 660 chaves de texto (492 associadas, 168 órfãs), 80 chaves de imagem (55 associadas, 25 órfãs), seis tokens de tema. Quatro chaves de legenda no HTML do núcleo 05 não estavam cadastradas no JSON.
- O catálogo da equipe já reconhecia `photo.offline.path`, `photo.offlinePath` e `photo.cloudinary`, além de grupos e contribuições, mas o arquivo distribuído tinha somente nome, função, ordem e publicação. Um `photo.src` intuitivo não era lido.
- `media.json` estava vazio. As 58 figuras na galeria eram independentes do catálogo, porque estavam no HTML. A capa e a miniatura da galeria também usavam imagem científica.
- O título/subtítulo/tema/URL de `site-config.json` não eram aplicados; o script só usava `media`.
- `event.json` alimentava Informações, mas data, hora, local e contagem regressiva da home estavam fixos no HTML/JS.
- `theme` escrevia os tokens antigos, enquanto a UI Atlas usava tokens `--atlas-*`. `caption` não atualizava a legenda visível; botões e imagens com a mesma chave eram tratados igualmente. `fonte` em certos registros não era reconhecido como `sourceUrl`.

## Alterações

- 492 chaves de texto e 86 chaves de imagem ativas, com correspondência integral nos dois sentidos; quatro novas legendas cadastradas, 31 novas associações de imagem líquidas sobre as 55 antigas (33 adicionadas e 2 removidas da galeria/vitrine). Quatro chaves textuais passaram a ter autoridade no evento/config, uma foi retirada com a capa científica; os parâmetros legados permanecem arquivados.
- 18 tokens de cor (6 antigos + 12 Atlas), propriedades adicionais de legenda/crédito, ajuste e posição de imagem. O runtime opera sobre a imagem real e seu botão de ampliação.
- Equipe: campos explícitos de foto, bio, grupo, contribuições, ordem, publicação e enquadramento. Compatibilidade com catálogo anterior.
- Galeria: somente catálogo de registros próprios, filtros por categoria, data e capa opcional. A vitrine não usa mais micrografia para representar a galeria.
- Acervo: 58 entradas científicas originais preservadas em Fontes e créditos, com visualizador e filtros. Não duplica a foto de capa já presente na coleção.
- Centralização dos campos de evento e configuração; contagem e calendário passam a considerar o deslocamento horário informado.
- Nenhuma foto pessoal nova ou fictícia foi publicada. O Atlas original `muhahah/` foi mantido sem alterações.

## Validação efetivamente realizada

`python3 tests/validate_project.py`: valida JSON, correspondência dos campos e caminhos locais, presença e posição do lightbox e contagem de figuras. `node tests/test-config.cjs`: 10 casos de lógica em DOM simulado, incluindo equipe, compatibilidade de caminhos legados, galeria, filtros, vídeos, evento e configuração, atualização de imagem/visualizador e tokens CSS. `node --check` em todos os 12 scripts principais. Os testes usam dados artificiais somente em memória; não modificam os JSON publicados.

**Limitação:** tentativa de abrir Chromium retornou `ERR_BLOCKED_BY_ADMINISTRATOR`; não houve navegação/renderização real, teste de screenshots, responsividade real, reprodução de vídeo, serviço Cloudinary ou publicação GitHub Pages. Os testes em DOM simulado não comprovam o layout nem interações reais. Recomenda-se validar as páginas Equipe, Galeria, Referências, Home e Informações em desktop e celular antes da publicação. A revisão não inclui uma auditoria científica completa dos núcleos nem revalidação das licenças de todas as figuras.
