# Guia de personalização por JSON

Os JSON ativos ficam em `data/`, relativos à pasta onde está `index.html`. Os exemplos em `docs/exemplos/` não são carregados pelo site. Salve o arquivo, recarregue o navegador e confirme a mudança. JSON exige aspas duplas, não aceita comentários e não aceita vírgula após o último item.

## 1. Equipe — `data/team.json`

A lista `members` aceita vários objetos. Exemplo completo em `docs/exemplos/team.json`.

| Campo | Resultado |
|---|---|
| `name`, `role` | Nome e função mostrados no cartão |
| `group` | Agrupa integrantes em seções; vazio significa sem grupo |
| `bio` | Texto breve de apresentação |
| `contributions` | Lista de contribuições exibida abaixo da função |
| `order` | Ordem crescente (o valor omitido equivale a 0) |
| `published` | Deve ser `true` para o cartão aparecer |
| `photo.src` | Caminho local desde a raiz `assets/...` ou URL HTTPS |
| `photo.alt` | Descrição acessível da foto |
| `photo.fit` | `cover` (preenche, pode cortar), `contain` (foto inteira, pode deixar margens), `fill` (pode deformar), `scale-down` ou `none` |
| `photo.aspectRatio` | Proporção largura:altura (`1:1`, `3/4`, `9:16`, `5:7`, `1.25`); vazio usa quadro quadrado; `auto` usa a proporção natural |
| `photo.position` | Alinhamento horizontal e vertical, de 0% a 100%, aceita decimais; também é a origem do zoom |
| `photo.zoom` | Ampliação de 1 a 5; 1 = sem ampliação extra, 1.5 = 150% |
| `photo.published` | `false` oculta a foto, sem ocultar o integrante |

Coloque o arquivo real em `assets/images/equipe/` e indique o caminho, por exemplo `assets/images/equipe/davi.jpg`. Nomes simples são recomendados; espaços e caracteres Unicode também são aceitos. O caminho deve corresponder exatamente ao arquivo, incluindo maiúsculas/minúsculas e extensão. Não use `../` nem caminhos absolutos do seu computador. A forma antiga `photo.offline.path`, `photo.offlinePath` e `photo.cloudinary` continua aceita. Também é aceito `"photo": "assets/images/equipe/davi.jpg"` (sem os atributos de personalização).

As fotos e os integrantes fornecidos foram mantidos. Antes de publicar retratos de estudantes, obtenha as autorizações necessárias. `published: false` oculta a exibição, **não protege** o arquivo em um site estático; não envie dados ou imagens privadas ao repositório público.

## 2. Galeria e vídeos — `data/media.json`

`gallery` contém somente os registros próprios. Um item com `published: true` e `src` válido entra na galeria. O campo `category` cria filtros automaticamente, por exemplo `Pesquisa`, `Preparação`, `Bastidores` e `Feira`. `date` é uma data de exibição textual. `order` ordena as fotos; `alt`, `title`, `description`, `caption` e `credit` são usados no cartão ou visualizador. `credit` pode ser uma string ou objeto com `name`, `license` e `url`.

Os campos `aspectRatio` (ou `ratio`), `fit`, `position` e `zoom` também são aceitos nos itens de `gallery` e na capa. Sem proporção explícita, a galeria conserva o layout original; para recorte previsível, configure uma proporção e `fit: "cover"`. A ampliação no cartão não altera a imagem original aberta no visualizador.

`gallerySettings.cover` pode ser `null` (sem capa) ou um objeto de foto, com `published: true`. A capa opcional é mostrada na galeria e usada preferencialmente como miniatura do link na vitrine. Na ausência de capa, a primeira foto publicada pode servir de miniatura; se não houver fotos, aparece um ícone neutro. Não é necessário duplicar a foto da capa na lista.

`videos` usa o mesmo `src`, `title`, `description`, `order`, `published`, `credit`, com `poster`, `mimeType`, `captions` (`url`, `srclang`, `label`, `default`) e `transcriptUrl` opcionais. `poster` aceita caminho direto ou objeto de mídia. Exemplo completo em `docs/exemplos/media.json`. Para a exibição local, coloque vídeos em `assets/videos/`.

O acervo científico original não deve ser incluído em `gallery`. Foi transferido a `pages/referencias.html#acervo-atlas`; são 58 figuras com os metadados e filtros herdados da RC1. A página Referências permanece a casa das fontes e créditos. O catálogo da galeria não verifica automaticamente a autoria das fotos: é responsabilidade editorial do publicador inserir apenas registros próprios/autorizados.

## 3. Evento — `data/event.json`

`name`, `school`, `class`, `date` (`DD/MM/AAAA`), `time` (`HH:MM`), `location`, `address`, `mapUrl` (HTTPS) e `timezoneOffset` (`-03:00` na Bahia) são campos centrais. A página Informações usa todos; a home usa nome, turma, data, horário, local e escola, inclusive para a contagem regressiva; a Vitrine usa nome e escola. O calendário `.ics` usa data e hora convertidas para UTC a partir do deslocamento. Os valores no HTML ficam como fallback quando o JSON não pode ser carregado. Os textos de rótulo (`Data:`, `Escola:`, etc.) continuam em `editor-content.json`, mas seus valores pertencem exclusivamente a `event.json`.

## 4. Configuração — `data/site-config.json`

- `site.title`: marca, título da aba (onde constava o título original) e rodapé.
- `site.subtitle`: nota no cabeçalho e subtítulo do rodapé.
- `site.theme`: frase temática na página do projeto.
- `site.publicUrl`: URL HTTPS da raiz pública (incluindo o subdiretório do GitHub Pages). Após alterar, execute `python3 tools/seo.py` para atualizar canonical, Open Graph, Twitter Cards, JSON-LD e sitemap. Veja `docs/SEO.md`.
- `version`: informação de versão, sem efeito visual obrigatório.
- `media.mode`: `auto`, `online`, `offline` ou `local`; `?media=offline` permite escolher modo por página. Cloudinary é opcional; arquivos locais e HTTPS são suficientes. `media.cloudinary` mantém os parâmetros de entrega da versão anterior. Não inclua credenciais privadas.

## 5. Conteúdo editorial — `data/editor-content.json`

`texts`: chave -> texto. Encontre a chave em `MAPA-PARAMETROS.md`. Alterar uma chave existente muda os elementos HTML com `data-edit-key` correspondente. Nem todos os textos complexos dos núcleos foram convertidos em campos: manter explicações ricas, atividades e estruturas semânticas no HTML evita quebrar o material didático. Não crie uma chave arbitrária esperando que um novo elemento seja criado.

`images`: chave -> objeto. Exemplo de substituição (use uma chave existente e arquivo real):

```json
{
  "src": "assets/images/equipe/figura.jpg",
  "alt": "Descrição acessível da figura",
  "caption": "Legenda exibida no visualizador",
  "visibleCaption": "Legenda visível na página (opcional)",
  "visibleCredit": "Crédito visível na figura (opcional)",
  "credit": "Autoria",
  "license": "Licença",
  "sourceUrl": "https://example.org/original",
  "fit": "contain",
  "position": "50% 50%",
  "aspectRatio": "4:3",
  "zoom": 1
}
```

Os quatro parâmetros de enquadramento também funcionam nos objetos de `images` e nos `blocks` de tipo `image`. São opcionais: sem eles, a figura mantém o estilo existente. Em figuras científicas, prefira `contain` e zoom 1 para não ocultar dados, rótulos ou escalas.

`src` nesse arquivo aceita caminhos locais `assets/` (diferentemente da equipe e do catálogo). A substituição também atualiza a origem de ampliação quando existe botão correspondente, e descarta `srcset` antigo quando necessário. `caption` atua no visualizador; `visibleCaption` atua em `figcaption` quando existe `figure`; `visibleCredit` substitui/adiciona um `small` na legenda. Os últimos dois são opcionais e devem ser usados com cuidado: uma legenda complexa pode conter links ou estrutura semântica; preservá-la é preferível a sobrescrevê-la. Atualize **imagem, legenda, crédito, licença e fonte juntos**, e revise o contexto científico. Os créditos antigos existentes em HTML/CSV não são automaticamente reescritos ao substituir uma figura.

`theme`: as seis chaves originais (`paper`, `ink`, `green`, `green2`, `sage`, `mint`) continuam a controlar os tokens legados. As 12 novas chaves `atlasPaper`, `atlasPaperDeep`, `atlasPaperLight`, `atlasInk`, `atlasGreen`, `atlasGreenBright`, `atlasSage`, `atlasSageSoft`, `atlasVermillion`, `atlasAmber`, `atlasLine`, `atlasMuted` controlam os tokens da UI Atlas atual. Valores precisam ser hexadecimais de seis dígitos. Por exemplo, `"atlasGreen": "#183F60"`. Nem todo CSS usa tokens; cores literais e gráficos mantêm suas cores originais. Não se trata de um editor de layout livre.

`blocks`: blocos opcionais de `type` `image`, `video`, `model` ou `iframe`; `slot` precisa corresponder a um `data-media-slot` existente (ver mapa). `src`, `title`, `description`, `alt`, `credit`, `license`, `sourceUrl` e `published` são campos comuns. A galeria não tem mais slot genérico: use `media.json` para registros. Modelos 3D dependem do carregamento externo de model-viewer, e iframes só aceitam domínios explicitamente permitidos.

## 6. Manutenção

`docs/parametros-legados.json` preserva os campos sem vínculo atual e os que passaram a pertencer ao evento/config. Não é carregado pelo runtime. `atlas-port-manifest.json`, `credits/` e `muhahah/data/` são arquivos técnicos ou do Atlas original, não configurações gerais de layout. Ao modificar HTML, preserve os identificadores existentes e rode os testes. O catálogo visual das 58 figuras continua estático, com filtros por núcleo; para modificar seu conteúdo/proveniência de forma segura, edite os registros científicos na página Referências e os créditos pertinentes. Não foi transformado num CRUD por JSON nesta revisão.
