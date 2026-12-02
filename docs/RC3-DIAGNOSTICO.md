# RC3 — Diagnóstico e reprodução

## Atualização sem perder personalizações

O ZIP de correção contém somente os dois runtimes JS, a página de equipe (uma mensagem de carregamento adicionada), o inicializador, documentação e testes. Ele não contém `data/` nem fotografias. Se você alterou manualmente o HTML da equipe, preserve essa edição e faça a integração da linha `data-team-load-status` manualmente. A versão completa usa os dados originais da RC2, não os seus arquivos modificados localmente.

1. Pare o servidor anterior (Ctrl+C).
2. Extraia a correção na pasta que já contém `index.html`, `data/` e `assets/`, aceitando a substituição de arquivos.
3. Execute `python3 iniciar_site.py`. O terminal imprime a raiz real e a existência de cada retrato local publicado. `python3 iniciar_site.py --check` só verifica os arquivos e encerra. Se a porta estiver ocupada, use `--port 8001` e o endereço mostrado.
4. Abra `http://127.0.0.1:8000/pages/equipe.html` (ajuste a porta se necessário). Não abra o HTML diretamente. A partir da RC4 sem painel, os dados técnicos ficam no console (F12 → Console, `window.mediaDiagnostics`).
5. Mude temporariamente o nome em `data/team.json` para `TESTE RC3`, salve e recarregue. Se o nome mudar, o JSON chegou à UI. Se a foto não carregar, veja o erro e o caminho no console. O `src` é relativo à raiz do projeto, não à pasta `pages/` ou `data/`.
6. O nome `assets/images/equipe/CLIPA 🥵🥶.png` é válido. Maiúsculas/minúsculas e extensão devem ser exatas no Ubuntu. Não coloque aspas extras ou `%20` no valor: o runtime codifica o caminho literal. O campo `photo.published` precisa não ser false, e o integrante precisa ter `published: true`.

O diagnóstico `OK — HTTP 200` prova leitura e parsing do JSON, não o carregamento da foto. `OK — largura × altura px` só aparece após o evento `load` do elemento img. Erros de foto não removem o integrante. Se `window.mediaDiagnostics` não existe, confira a pasta servida e se o JS está ativo. O estado `editor-content.json: true` prova execução do runtime, não que toda chave arbitrária tem efeito.

## Testes

- `python3 tests/validate_project.py` verifica chaves, caminhos e acervo (para a versão distribuída; imagens externas/customizadas podem exigir adaptação do validador).
- `node tests/test-config.cjs`: lógica com DOM simulado e integração HTTP real, em dados temporários. Reproduz a mudança de nome em disco, URL Unicode e falha de imagem/JSON. Não verifica CSS computado ou visibilidade real.
- Teste opcional em navegador real: instale Playwright num ambiente virtual (`python3 -m venv .venv`, `source .venv/bin/activate`, `pip install playwright`, `playwright install chromium`), depois execute `python3 tests/test_browser.py`. Alternativamente use `--browser-executable /usr/bin/chromium` se disponível. O teste copia o projeto para uma pasta temporária; não altera seus arquivos. Ele valida foto decodificada, elementos visíveis, nome após reload, erro explícito, galeria, data e imagem da vitrine. No ambiente de desenvolvimento a navegação Chromium foi bloqueada (`ERR_BLOCKED_BY_ADMINISTRATOR`); esse teste está fornecido, não aprovado.

## Limites

O site tem parâmetros vinculados a componentes específicos. Não há edição arbitrária do layout nem atualização automática sem reload. Não recebemos a fotografia original nem a cópia local editada do usuário, portanto não foi possível determinar se o problema remanescente era cache, pasta incorreta, arquivo ausente, configuração ou outra falha. O servidor local não usa cache; a hospedagem pública permanece estática. O Atlas legado em `muhahah/` possui dados independentes e não foi reescrito.
