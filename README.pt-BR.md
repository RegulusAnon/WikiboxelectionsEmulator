# Wikibox Elections Emulator

[English](README.md) · **Português (BR)** · [Español](README.es.md) · [Français](README.fr.md) · [Русский](README.ru.md)

**▶ Abrir o emulador:** [https://regulusanon.github.io/WikiboxelectionsEmulator/pt/](https://regulusanon.github.io/WikiboxelectionsEmulator/pt/) — roda no navegador, sem instalar nada.

Editor visual de **infoboxes eleitorais no estilo Wikipédia** (Vector 2022, Vector clássico, MonoBook e modo escuro), 100% client-side: HTML + CSS + JavaScript puro, sem backend, sem dependências externas e sem build.

Powered by Pantheon Team

## Emulador online (GitHub Pages)

O emulador é publicado pelo GitHub Pages diretamente a partir deste repositório (branch `main`, pasta raiz). Cada push na `main` atualiza o site em um ou dois minutos.

| Idioma | Link |
|---|---|
| Automático (idioma do navegador) | [https://regulusanon.github.io/WikiboxelectionsEmulator/](https://regulusanon.github.io/WikiboxelectionsEmulator/) |
| Português (BR) | [https://regulusanon.github.io/WikiboxelectionsEmulator/pt/](https://regulusanon.github.io/WikiboxelectionsEmulator/pt/) |
| English | [https://regulusanon.github.io/WikiboxelectionsEmulator/en/](https://regulusanon.github.io/WikiboxelectionsEmulator/en/) |
| Español | [https://regulusanon.github.io/WikiboxelectionsEmulator/es/](https://regulusanon.github.io/WikiboxelectionsEmulator/es/) |
| Français | [https://regulusanon.github.io/WikiboxelectionsEmulator/fr/](https://regulusanon.github.io/WikiboxelectionsEmulator/fr/) |
| Русский | [https://regulusanon.github.io/WikiboxelectionsEmulator/ru/](https://regulusanon.github.io/WikiboxelectionsEmulator/ru/) |

## Recursos

- **Modelos:** primeiro turno (candidatos ilimitados), segundo turno, projeção de votos/pesquisa, **primárias**, **parlamentar** (tabela de partidos por câmara), **referendo** e projeto do zero.
- **3 formatos de infobox** (Geral → Formato da infobox), escolhidos automaticamente pelo tipo de eleição:
  - *Candidatos* — `{{Infobox election}}` (presidencial e primárias: delegados, disputas vencidas, linhas centrais "N delegados em disputa / M necessários").
  - *Tabela de partidos* — `{{Infobox legislative election}}`: uma ou mais câmaras, cada uma com cadeiras em disputa, maioria (automática), comparecimento e tabela Partido | Líder | Votos | % | Cadeiras | +/– (o +/– é calculado a partir das cadeiras anteriores).
  - *Referendo* — `{{Infobox referendum}}`: pergunta, opções (Sim/Não ou mais), ícones ✔/✘, válidos/nulos/total/comparecimento e barra de resultado com marcador de 50% (ou outro limiar).
- **Preview ao vivo** fiel ao visual da Wikipédia, com tabela de resultados no estilo `{{Election box}}` e moldura opcional de artigo.
- **Controle total dos campos:** nome, datas (1 ou 2 turnos), país, bandeira, tipo, eleição anterior/seguinte, eleitores, comparecimento, brancos, nulos, abstenção, maioria, swing, cadeiras, votos eleitorais, vice, coligação, cargo anterior, campos e linhas personalizadas, "antes/depois da eleição", mapas e múltiplas imagens.
- **Cálculos automáticos** (porcentagens, totais, comparecimento, abstenção, maioria) que podem ser substituídos manualmente.
- **Aparência:** cores, fonte, tamanhos, alinhamento, largura, candidatos por linha, formato/proporção/borda das fotos, barra de cor do partido.
- **Exportação:** PNG (1×–4×, fundo transparente ou branco), SVG, HTML com CSS embutido, wikitexto e JSON.
- **Biblioteca** de cores de partidos (Brasil, EUA, Reino Unido, França, Espanha, Portugal, Alemanha, Rússia, Argentina, México + paleta neutra), bandeiras embutidas e envio de partidos/bandeiras próprios (importar/exportar biblioteca).
- **Desfazer/Refazer**, novo, abrir/salvar, autosave no navegador, arrastar e soltar um `.json` para abri-lo.
- **5 idiomas completos:** Português (BR), English, Español, Français, Русский — interface e rótulos da box. O idioma da box pode ser diferente do da interface.

## Estrutura

```
/
├── index.html          ← raiz: detecta o idioma do navegador (ou ?lang=xx)
├── pt/index.html       ← versão em português
├── en/index.html       ← versão em inglês
├── es/index.html       ← versão em espanhol
├── fr/index.html       ← versão em francês
├── ru/index.html       ← versão em russo
├── css/app.css         ← estilo da interface do editor
├── js/
│   ├── i18n.js         ← todas as traduções (interface + rótulos da box)
│   ├── render.js       ← gera o HTML/CSS das caixas (preview e exportações)
│   ├── state.js        ← modelo de dados, desfazer/refazer, autosave
│   ├── templates.js    ← os modelos prontos
│   ├── library.js      ← cores de partidos e bandeiras
│   ├── editor.js       ← painel de edição
│   ├── export.js       ← PNG, SVG, HTML, wikitexto, JSON
│   └── app.js          ← layout, barra de ferramentas, janelas, atalhos
├── README*.md          ← este arquivo em 5 idiomas
└── .nojekyll           ← faz o GitHub Pages servir os arquivos como estão
```

As páginas de idioma têm poucas linhas: definem `window.WBE_LANG` e carregam os mesmos arquivos de `css/` e `js/`. Não há código duplicado — corrigir algo em `js/` corrige todos os idiomas.

Domínio próprio: em **Settings → Pages → Custom domain**. Subdomínios por idioma (ex.: `pt.seudominio.com`) também funcionam: publique cada pasta como um site separado, copie `css/` e `js/` junto e, na página, troque `window.WBE_BASE` para `'./'` e os caminhos `../` por `./`.

## Usar offline / localmente

Basta abrir `index.html` (ou `pt/index.html` etc.) no navegador — não é preciso servidor. Os scripts são clássicos (não módulos ES), justamente para funcionar via `file://`.

## Idiomas

- A seleção fica no canto superior direito; cada botão leva à pasta do idioma.
- A raiz escolhe nesta ordem: `?lang=xx` → último idioma usado → idioma do navegador → português.
- O projeto em edição é preservado ao trocar de idioma (autosave local).
- Em **Geral → Idioma da box** é possível gerar a infobox/wikitexto em outro idioma, independente da interface.

**Adicionar um idioma:** copie o bloco `D.en` em `js/i18n.js` (e o complemento `Object.assign(D.en, …)` mais abaixo), traduza, adicione o código em `WBE.LANGS`, `WBE.LANG_NAMES`, `WBE.LANG_HTML` e em `WBE.LOCALES` (`js/render.js`), e crie a pasta `xx/index.html` copiando uma das existentes com `window.WBE_LANG = 'xx'`.

## Observações sobre a exportação

- **PNG/SVG** são gerados com `<foreignObject>` (sem bibliotecas). Imagens externas só entram se o servidor delas permitir CORS; para garantir, use **Enviar** (a imagem vira parte do projeto). O Safari pode bloquear o PNG; nesse caso use Chrome/Firefox/Edge ou exporte em SVG.
- **Wikitexto** usa os nomes de parâmetros da Wikipédia em inglês (`nominee1`, `colour1`, `popular_vote1`, `1blank`/`1data1`, `delegate_count1`, `party1`/`leader1`/`seats1`/`last_election1`, `yes`/`no`/`electorate` …). Eleições com candidatos exportam `{{Infobox election}}` + `{{Election box …}}`; parlamentares exportam `{{Infobox legislative election}}` + uma wikitable de resultados por câmara; referendos exportam `{{Infobox referendum}}` + `{{Referendum}}`. Outras Wikipédias têm predefinições próprias (Info/Eleição, Ficha de elección, Infobox Élection…), então pode ser preciso adaptar os nomes; rótulos e números já saem no idioma da box. Imagens precisam estar no Wikimedia Commons: preencha o campo "Nome do arquivo no Commons (wikitexto)" de cada imagem. A infobox da Wikipédia aceita até 9 candidatos; a tabela `{{Election box}}` inclui todos.
- As cores de partidos embutidas são aproximações e podem ser ajustadas.

## Atalhos

`Ctrl+Z` desfazer · `Ctrl+Y` / `Ctrl+Shift+Z` refazer · `Ctrl+S` salvar JSON · `Ctrl+O` abrir · `Ctrl+E` exportar · `Esc` fecha janelas · `Ctrl + roda do mouse` zoom no preview.

## Formatação nos campos de texto

`'''negrito'''` · `''itálico''` · `[[Artigo|texto]]` (cor de link) · `<br>` ou Enter para quebrar linha.

---

Powered by Pantheon Team
