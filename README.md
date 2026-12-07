# Meu caderno

Caderno de notas diárias no estilo OneNote: seções em abas coloridas, uma página por
dia, migração manual de pendentes, prioridades, etiquetas e painel mensal.

Este repositório é a cópia fiel do `Meu caderno.html` original. O CSS e o JavaScript
são os mesmos; o que mudou foi só a organização em arquivos, para dar servidor de
desenvolvimento e build. As telas do projeto e as do arquivo original foram comparadas
pixel a pixel, no computador e no celular, em 13 etapas de uso, e saíram idênticas.

## O que o app faz

**Menus, no topo**

- **Tarefas** — o caderno: abas, páginas por dia, calendário do mês, horários e alarmes.
- **Dash** — os números do mês. As abas e a lista de páginas somem, porque o Dash soma
  todas as seções.

**Abas (seções)**

Cada seção é uma aba com cor própria. Começa com **GE** e **JSL**.

- O **+** no fim das abas cria outra: digite o nome e confirme com **✓** ou Enter.
- Tocar na aba já aberta transforma o nome num campo editável.
- O **×** colado à aba aberta mostra um aviso com "Cancelar" e "Excluir", dizendo
  quantas notas vão junto. Ele não aparece quando resta só uma aba.

**Páginas por dia**

Cada dia é uma página, listada à esquerda no computador e numa faixa acima no celular,
do dia mais recente para o mais antigo. Cada uma mostra quantas notas estão pendentes
ou quantas passaram por ali. Dias anteriores ficam só para consulta.

**Notas**

- A linha de escrita fica no fim da lista. Escreva e aperte **Enter**.
- O círculo conclui a nota: ela fica riscada e desce para o fim.
- O texto é editável direto: toque nele e escreva. Apagar o texto todo remove a nota.
- O **×** apaga a nota.
- O cabeçalho da página mostra o resumo do dia: pendentes, migradas e concluídas.

**Migração manual das pendentes**

Pendentes de dias anteriores não passam sozinhas. Em cada dia atrasado há **Migrar para
hoje** na nota e **Migrar todas** no topo. A nota guarda a data de origem e quantas
vezes foi adiada. Dá para desfazer a última exclusão ou migração pelo toast.

**Prioridade e etiquetas**

Cada nota pode ter prioridade alta, média ou baixa (marcador colorido à esquerda; clique
para ciclar) e etiquetas coloridas que você cria. Acima da lista há filtros por
prioridade e por etiqueta.

**Horário e alarme**

- Na linha de escrita há um campo de horário. Depois de escolher a hora aparece um
  sino: 🔔 ligado, 🔕 desligado.
- Numa nota já criada, o ⏰ define a hora e o chip `⏰ 15:30` abre o seletor de novo. O
  sino liga e desliga o alarme.
- Na hora marcada, uma faixa vermelha aparece no topo com `⏰ 15:30 · texto da nota`,
  toca um bipe triplo a cada 3 segundos, o aparelho vibra e o título da aba alterna
  para "⏰ ALARME!". A faixa tem **Concluir** e **Dispensar**. Vários alarmes podem
  ficar na faixa ao mesmo tempo.
- Havendo alarme pendente hoje, o app pede ao navegador para não apagar a tela.
- O botão **🔊 Testar som**, no alto à direita, libera o áudio e pede permissão de
  notificação. Vale tocar nele uma vez em cada aparelho, principalmente no iPhone.
- O horário fica vermelho quando passa e a nota segue pendente.
- Uma nota criada com uma hora que já passou não toca na hora de ser criada: ela já
  nasce com o alarme daquele dia dado como tocado.

**Limitação do alarme:** com o navegador fechado ou o celular bloqueado, o sistema
pausa a página e o alarme não toca. Uma página web não consegue acionar o despertador
do aparelho. No computador funciona bem, com a aba aberta; no celular, com o app aberto
e a tela acesa.

**Tarefas recorrentes**

Em **Repetir**, escolha diária, dias úteis, mensal (dia X) ou anual. A tarefa aparece
sozinha nos dias certos. O **×** oculta só a ocorrência; **Encerrar série** para a
repetição a partir de hoje.

**Atalhos:** `N` nova tarefa · `←` `→` dias · `/` busca · `?` lista. Não disparam
enquanto você digita num campo.

**Dados:** objeto versionado (`v` + `updatedAt`), backup/import JSON, export CSV e PDF.
Armazenamento isolado em `src/storage.js` (localStorage; a versão web já sincroniza via
Supabase).

**Instalar no Android (Chrome):** abra o site no Chrome → menu **⋮** → **Instalar app**
(ou **Adicionar à tela inicial**). O app é um PWA (manifest + service worker).

**Mês inteiro**

O primeiro item da barra de páginas, **📅 Mês inteiro**, troca a área principal pelo
calendário do mês da aba selecionada. Cada dia mostra o contador de pendentes; hoje
fica em destaque. As setas ‹ › trocam de mês; tocar num dia abre a página. No celular a
grade cabe na tela, sem rolagem lateral.

**Dash**

Taxa de conclusão do mês, concluídas por semana (gráfico SVG), lista **Mais adiadas**
(notas migradas várias vezes) e filtro por caderno ou todos juntos. As setas ‹ › trocam
de mês.

**Tema e busca**

O botão de sol/lua no cabeçalho alterna claro e escuro e lembra a escolha. O campo
**Buscar…** procura texto em todos os dias do caderno aberto.

## Sincronizar entre o celular e o computador

No alto à direita há **Entrar**. Sem entrar, o app funciona como sempre funcionou e
guarda tudo só no navegador daquele aparelho. Entrando, o caderno passa a morar no
Supabase, e o que você escreve no celular aparece no computador na mesma hora.

Ao lado do botão fica o estado em texto: "Notas salvas só neste aparelho", "Salvando…",
"Tudo salvo" ou, sem rede, "Sem conexão. As notas ficam no aparelho".

### Entrar

Com a sincronização ligada, o app abre numa **página de entrada**. Sem conta, o caderno
não aparece. Depois do login, o topo mostra o **nome da pessoa** e o botão **Sair**.

**Por e-mail:** digite o endereço, receba um código de seis dígitos e digite o código. A
sessão fica guardada, então você só faz isso uma vez por aparelho.

**Pelo Google:** o botão só aparece quando o provedor estiver ligado no Supabase. O app
consulta o projeto ao abrir e oferece o que de fato está ativo.

1. Em https://console.cloud.google.com/apis/credentials, crie um **OAuth client ID** do
   tipo **Web application**.
2. Em **Authorized redirect URIs**, cole
   `https://xszjhhnuwcrwevsetjak.supabase.co/auth/v1/callback`.
3. No Supabase, em **Authentication → Providers → Google**, ative e cole o **Client ID**
   e o **Client secret**.
4. Em **Authentication → URL Configuration**, ponha o endereço do site em **Site URL** e
   em **Redirect URLs**, junto com `http://localhost:5731` para testar na sua máquina.

O envio de e-mail usa o servidor de testes do Supabase, limitado a poucas mensagens por
hora. Para uso intenso, configure um SMTP próprio em **Authentication → Emails**.

### O banco

O projeto **meu-caderno** (`xszjhhnuwcrwevsetjak`, região São Paulo) já está de pé, com
a migração `supabase/migrations/0001_caderno.sql` aplicada: a tabela `cadernos`, o RLS
deixando cada conta alcançar só a própria linha, e o realtime ligado.

A URL e a chave publicável estão em `src/sync.js`, versionadas de propósito: elas vão
parar no navegador de quem abre o app de qualquer jeito, e quem protege as notas é o
RLS, não o sigilo da chave. A `service_role`, essa sim secreta, não é usada em lugar
nenhum deste projeto. Para apontar para outro projeto, defina `VITE_SUPABASE_URL` e
`VITE_SUPABASE_ANON_KEY` — em `.env.local` na sua máquina, ou nas variáveis de ambiente
da hospedagem; elas têm precedência sobre os valores do código.

### Como funciona por dentro

O caderno inteiro é um documento JSON, no mesmo formato que já ficava no navegador, e
cada pessoa tem uma linha na tabela. Ao entrar, o app busca o que está na nuvem; se a
conta ainda não tem nada, ele sobe o que estava no aparelho. Cada alteração é gravada
depois de um segundo parado, para uma rajada de edições não virar uma rajada de
requisições, e o outro aparelho recebe a mudança pelo realtime, sem recarregar.

Uma ressalva: a gravação é do caderno inteiro, então editar nos dois aparelhos ao mesmo
tempo e offline faz o último a conectar prevalecer. Com os dois online, o realtime
mantém tudo igual.

## Onde ficam as notas

Sem entrar numa conta, tudo fica no `localStorage` do navegador, na chave `caderno:v2`,
em cada aparelho — então o celular e o computador mostram cadernos diferentes. Entrando,
o caderno passa a ser o mesmo nos dois.

O app começa vazio, só com as seções **GE** e **JSL**. Para zerar de novo no navegador,
limpe o armazenamento do site — com a conta logada, o caderno da nuvem volta a valer.

## Abrir sem instalar nada

O arquivo `meu-caderno.html`, na raiz do repositório, é o app inteiro num arquivo só:
CSS e JavaScript embutidos, nenhuma dependência externa. Baixe e abra no Chrome, no
computador ou no celular. As notas ficam salvas no navegador daquele aparelho, e
continuam lá quando você fecha e abre o arquivo de novo.

Esse arquivo não tem conta nem sincronização: o build de arquivo único desliga a opção
e o bundler descarta o SDK do Supabase inteiro, então ele continua sendo o app offline
de sempre, em 28 kB e sem nenhuma chamada de rede.

Ele é gerado por `npm run build:single`; para regerá-lo depois de mexer no código:

```bash
npm run build:single && cp dist-single/index.html meu-caderno.html
```

## Publicar na Vercel

O `vercel.json` já traz o que ela precisa saber, então a importação do repositório
funciona sem mexer em nada: build `npm run build`, saída em `dist/`.

O app sincroniza sem nenhuma variável de ambiente, porque o projeto do Supabase está
no código. Defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em
**Settings → Environment Variables** só se quiser apontar para outro projeto.

Depois do primeiro deploy, pegue o endereço e acrescente no Supabase, em
**Authentication → URL Configuration**, em **Site URL** e em **Redirect URLs**. Isso só
é necessário para o login com o Google; o login por código de e-mail funciona em
qualquer endereço.

## Rodar localmente

Requer Node.js 20 ou mais novo.

```bash
npm install
npm run dev
```

O servidor sobe em `http://localhost:5731`.

## Gerar os arquivos de produção

```bash
npm run build          # site estatico em dist/
npm run build:single   # dist-single/index.html, um arquivo so
npm run preview        # serve o conteudo de dist/ em http://localhost:5732
```

O `build:single` produz um HTML único, com CSS e JavaScript embutidos, equivalente ao
`Meu caderno.html` original. Dá para salvar esse arquivo no celular e abrir sem
servidor nenhum.

## Arquivos

```
index.html       a mesma estrutura do arquivo original
src/styles.css   o <style> do original, mais o painel de entrada
src/app.js       o <script> do original, reformatado, mais a area da conta
src/sync.js      login e sincronizacao pelo Supabase
supabase/        a migracao que cria a tabela, o RLS e o realtime
vite.config.js   servidor de desenvolvimento e os dois builds
vercel.json      build e cabecalhos para a hospedagem na Vercel
```
