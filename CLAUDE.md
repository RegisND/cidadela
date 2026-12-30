# Cidadela

App pessoal de visualização e afirmações guiadas por voz. PWA em HTML, CSS e JS puro, sem build, sem dependências e sem servidor, publicado no GitHub Pages. Estrutura dos arquivos, instalação e uso: ver `README.md`.

## Regras

1. **Manter o padrão visual que já está no app.** Neomorfismo, tema escuro (padrão) com mostarda e tema claro.
   - Usar as variáveis do topo de `css/estilo.css` para cores (`--bg`, `--surface`, `--accent`...) e sombras (`--relevo`, `--relevo-btn`, `--afundado`, `--afundado-leve`), sem valores fixos nas telas.
   - Reaproveitar as classes existentes antes de criar novas.
   - Toda mudança visual precisa funcionar nos dois temas (`data-tema` no `<html>`).
2. **A cada mudança, aumentar `VERSAO` no `sw.js`** (ex.: `cidadela-v3` para `cidadela-v4`). Sem isso o celular continua com a versão antiga guardada. Só não precisa quando a mudança é apenas em arquivo que o app não carrega (`README.md`, `CLAUDE.md`).
3. **Não fazer commit nem push sem o usuário pedir.** Um pedido vale só para aquela vez. O Pages publica a partir do repositório, então o push pode colocar a mudança no ar.

## Cuidados no código

- Os scripts são comuns, não módulos: o `index.html` os carrega em ordem, cada um usa funções dos anteriores e o `app.js` vem por último.
- Arquivo novo que o app carrega entra também na lista `ARQUIVOS` do `sw.js`, senão não abre offline.
- Os dados do usuário ficam só no `localStorage` do aparelho. Não mudar chaves ou formato sem manter a leitura dos dados e backups antigos.
- Nunca colocar chave de API no código: o repositório do Pages é público.
