# Cidadela

App pessoal de visualização e afirmações guiadas por voz, com base em quatro crenças estoicas. Roda inteiro no navegador: sem login, sem servidor, sem custo. Os dados ficam só no aparelho em que você usa.

## Estrutura

```
app-estoico/
├── index.html              página única; carrega os scripts em ordem e mostra erro na tela se algum falhar
├── manifest.webmanifest    nome, ícones e cores do app instalado (PWA)
├── sw.js                   service worker: guarda os arquivos para abrir offline
├── css/estilo.css          padrão neomórfico dos sistemas SPU; temas escuro e claro nas variáveis do topo
├── icons/                  ícones 192 e 512 (e versão "maskable" para Android)
└── js/
    ├── app.js              rotas e todas as telas
    ├── armazenamento.js    leitura e gravação no localStorage, backup
    ├── datas.js            dia de hoje, sequência de dias, sessão pendente, calendário
    ├── afirmacoes.js       as 4 crenças e a geração de afirmações por templates
    ├── gerador-ia.js       integração com IA (desligada; leia o comentário do topo)
    ├── roteiros.js         passos das sessões da manhã e da noite
    └── voz.js              leitura em voz alta (Web Speech API)
```

## Rodar no computador

O jeito mais rápido é dar duplo clique no `index.html`. Tudo funciona, menos o modo offline e a instalação, que precisam de um endereço http.

Para testar como no celular, rode um servidor local dentro da pasta:

```
cd app-estoico
python -m http.server 8080
```

Depois abra `http://localhost:8080` no Chrome. Se o app tiver sido aberto antes por esse endereço e aparecer uma versão antiga, aperte Ctrl+Shift+R.

Os scripts são comuns (não módulos) e carregados em ordem no `index.html`: cada arquivo da pasta `js/` usa funções dos anteriores, e o `app.js` vem por último.

## Instalar no celular Android

O Chrome só instala um PWA servido por HTTPS. O caminho grátis mais simples é publicar a pasta:

**Opção A: GitHub Pages**
1. Crie um repositório no GitHub (no plano grátis, o Pages exige repositório público; o código não tem nenhum dado seu, porque os dados ficam no celular).
2. Envie o conteúdo da pasta `app-estoico` para a raiz do repositório.
3. No repositório: Settings > Pages > Source: "Deploy from a branch", branch `main`, pasta `/ (root)`. Salve.
4. Em um ou dois minutos o endereço aparece ali, no formato `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

**Opção B: Netlify Drop**
1. Entre em app.netlify.com/drop e arraste a pasta `app-estoico`.
2. Crie a conta grátis para o endereço não expirar.

**No celular:**
1. Abra o endereço no Chrome.
2. Toque no menu ⋮ e em "Instalar app" (ou "Adicionar à tela inicial"). Em Ajustes > Instalar no celular também pode aparecer um botão direto.
3. Abra pelo ícone. Ele funciona offline depois da primeira abertura.
4. Na primeira sessão, toque em ▶ para liberar a voz. Se a voz soar robótica, no Android vá em Configurações > Sistema > Idiomas > Saída de texto para fala e escolha o "Google" com português do Brasil; em Ajustes do app dá para escolher a voz.

## Coisas importantes

- **Tema:** o botão no topo alterna entre escuro e claro e lembra a escolha (mesma chave `spu_tema` dos outros apps).

- **Backup:** limpar os dados do Chrome apaga tudo. Use Ajustes > Exportar backup de vez em quando. O backup também serve para levar os dados de um aparelho para outro.
- **Atualizar o app:** depois de mudar qualquer arquivo, aumente `VERSAO` no `sw.js` (ex.: `cidadela-v2`). Senão o celular continua com a versão guardada.
- **Lembretes:** a tela inicial sempre mostra a sessão pendente. As notificações (Ajustes > Lembretes) só disparam com o app aberto ou recém-minimizado, porque sem servidor o navegador não agenda notificação com o app fechado. Para lembrete garantido, crie dois alarmes no relógio do Android nos mesmos horários.
- **IA:** a geração usa templates locais. Para ligar a IA, veja o comentário no topo de `js/gerador-ia.js`. A chave nunca vai no código do app.

## Testes

A lógica de datas, sequência, afirmações e roteiros foi testada em Node, e um teste de fumaça percorreu todas as telas (onboarding, afirmações, sessão completa, pensamento, quedas, histórico e ajustes). A voz real e a instalação só dá para testar no celular.
