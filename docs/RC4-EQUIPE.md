# M6 RC4 — Diretório da equipe

## Atualização da RC3
Extraia o ZIP de atualização na raiz da RC3 (onde está index.html) e aceite a substituição dos arquivos. O pacote não contém data/ nem imagens; preserva os integrantes e as fotografias que você já cadastrou. Execute `python3 iniciar_site.py` e acesse `/pages/equipe.html`. Salve o JSON e recarregue a página sempre que editar.

## Layout
- Grade de quatro colunas acima de 1000px, três de 701 a 1000px, duas de 351 a 700px e uma até 350px. Cada pessoa recebe um cartão, inclusive se for a única cadastrada.
- Retratos quadrados por padrão; a foto pode ser configurada com `fit`, `position` e `aspectRatio`. Use a mesma proporção em toda a equipe para uniformidade. `cover` preenche o quadro (pode recortar); `contain` mostra a foto inteira (pode deixar margens). Atualização de enquadramento: aceita qualquer proporção positiva escrita com `:` ou `/`, valor numérico e `auto`; vazio usa `1/1`. `zoom` permite ampliação de 1 a 5. Veja o guia atualizado.
- Sem foto ou com foto oculta, o quadro mostra iniciais. Em caso de erro, exibe iniciais e aviso; o console conserva o caminho problemático.
- Busca por nome, função e grupo, insensível a maiúsculas/minúsculas e acentos. Grupos opcionais; o seletor aparece quando há mais de um grupo. A ordenação original por `order` é mantida dentro de cada grupo. `published: false` oculta o membro.
- `bio` e `contributions` são exibidos em detalhes expansíveis somente quando preenchidos. Não há limite fixo de integrantes. Primeiras quatro imagens carregam imediatamente, as demais sob demanda.
- Nenhum painel técnico na UI, mesmo localmente ou com `?diagnostico=1`. Consulte F12 → Console, `window.mediaDiagnostics` ou `python3 iniciar_site.py --check`.

## Exemplo (adicione outros objetos à lista members)
```json
{
  "members": [
    {
      "name": "Nome do participante",
      "role": "Pesquisa científica",
      "group": "Pesquisa",
      "order": 1,
      "published": true,
      "bio": "",
      "contributions": [],
      "photo": {
        "src": "assets/images/equipe/participante.png",
        "alt": "Retrato do participante",
        "fit": "cover",
        "position": "50% 35%",
        "aspectRatio": "1/1",
        "published": true
      }
    }
  ]
}
```
Não substitua seu JSON real por esse exemplo. Não foram adicionados participantes ou fotografias fictícias à publicação. Os dados de teste são temporários.

## Verificação
Executados neste ambiente: 22 testes Node (DOM simulado e requisições HTTP reais), validação estrutural (19 páginas, 492 textos, 86 imagens, 862 caminhos), seis verificações no Chromium isolado com 30 participantes e imagens SVG sintéticas. As larguras 1440, 900, 390 e 320px foram verificadas; capturas desktop e mobile inspecionadas. O teste de layout utiliza HTML, CSS, fontes e runtimes do projeto, com fetch e imagens substituídos por fixtures locais no harness de teste. Não é um teste de navegação HTTP integral: este foi bloqueado por ERR_BLOCKED_BY_ADMINISTRATOR. A foto original do usuário não foi fornecida; a compatibilidade do nome com emojis continua coberta pela regressão HTTP/DOM.

```bash
node tests/test-config.cjs
python3 tests/validate_project.py
# Opcional, exige Playwright e Chromium instalados:
python3 tests/test_team_layout.py --browser-executable /usr/bin/chromium --screenshots capturas
python3 tests/test_browser.py --browser-executable /usr/bin/chromium
```
