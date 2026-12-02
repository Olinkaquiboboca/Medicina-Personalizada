# Enquadramento de imagens por JSON

## Uso rápido — equipe

Edite `data/team.json`, dentro de `photo` de cada participante. Exemplo com caminho existente:

```json
"photo": {
  "src": "assets/images/equipe/davi-silva.jpeg",
  "alt": "",
  "fit": "cover",
  "position": "50% 30%",
  "published": true,
  "aspectRatio": "1:1",
  "zoom": 1.3
}
```

Salve e recarregue a página. Não é necessário reiniciar o servidor nem modificar a foto original.

| Campo | Comportamento |
|---|---|
| `aspectRatio` | Largura:altura da moldura. `1:1`, `4:5`, `9:16`, `16:9`, `5:7`, `3/2` e números positivos são aceitos. `ratio` é um alias quando `aspectRatio` estiver ausente ou nulo. |
| `aspectRatio: "auto"` | Proporção intrínseca da imagem, após o carregamento. |
| `aspectRatio: ""` ou omitido | Equipe: quadrado; galeria e imagens editoriais: estilo original; miniatura da vitrine: 4:3. |
| `fit: "cover"` | Preenche a moldura, preservando a proporção da foto; pode recortar. |
| `fit: "contain"` | Encaixa toda a foto no quadro antes do zoom; pode deixar margens. |
| `position` | Primeiro valor é horizontal, segundo vertical. `0% 0%` = canto superior esquerdo; `100% 100%` = inferior direito. Também define o ponto de ancoragem da ampliação. |
| `zoom` | Número entre 1 e 5. 1 = enquadramento sem ampliação adicional; 1.25 = 125%; 2 = 200%. |

Para uma equipe com quadros uniformes, mantenha `1:1` para todos e personalize `position` e `zoom` individualmente. Alterar a proporção muda a altura do cartão, não apenas o recorte. `cover` já amplia o necessário para preencher o quadro. Se usar `contain` com zoom acima de 1, parte da imagem pode sair da moldura e margens podem continuar visíveis. A ampliação digital não recupera resolução que não existe na foto.

## Onde funciona

- `data/team.json`: `members[].photo`.
- `data/media.json`: `gallery[]`, `gallerySettings.cover` (inclusive miniatura na vitrine). O visualizador usa a origem original, sem o recorte do cartão.
- `data/editor-content.json`: objetos em `images` e `blocks` de tipo `image`. A proporção explícita ajusta a caixa da imagem, podendo modificar a composição editorial; imagens sem os campos novos mantêm seu layout. Evite recortar figuras científicas.
- Não altera vídeos, pôsteres nativos de vídeo, SVGs inline, fundos CSS nem figuras sem ligação a um registro JSON.

Valores inválidos são ignorados e usam o estilo/padrão aplicável. Não há alteração destrutiva nos arquivos de imagem. O código compartilhado está em `assets/js/image-framing.js`.

## Validação e limites

O navegador disponível bloqueia navegação HTTP por política administrativa. Foi executado um teste de renderização em Chromium com HTML e CSS reais, scripts reais, JSON fornecido via stub de fetch e bytes das fotos locais. O teste não altera o JSON ativo. Foram verificados os 30 cartões, proporções e zoom, valores inválidos, pesquisa, galeria, capa, miniatura, imagens editoriais, blocos e presença do script nas 19 páginas. O teste de integração HTTP também está incluído para executar localmente.

Para reproduzir (com Chromium instalado):

```bash
python3 -m pip install playwright beautifulsoup4
python3 tests/test_framing_offline.py
python3 tests/test_image_framing.py
```

Os testes usam `chromium` do PATH ou o executável indicado na variável `CHROMIUM`. Caso use o navegador distribuído por Playwright, instale-o com `python3 -m playwright install chromium`.

No arquivo original havia 30 integrantes e 15 arquivos JPEG locais; os 15 caminhos sem arquivo foram mantidos. Corrigido o percentual duplicado na primeira foto. Os demais parâmetros existentes, incluindo `contain`, não foram substituídos em massa. O ZIP final contém os arquivos do site, sem o histórico `.git`.
