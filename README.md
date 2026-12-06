# Meu caderno

Caderno de notas diárias no estilo OneNote: seções em abas coloridas, uma página por
dia e o que fica pendente passando sozinho para o dia seguinte.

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

**Migração automática das pendentes**

O que não foi concluído aparece na página do dia seguinte, no início da lista, com a
data de origem em cor, como `de 03/12`. Na página do dia em que foi escrita, e nos dias
por onde passou, a mesma nota continua visível com a marca `→ dia seguinte`, ali só
para consulta. Ela risca apenas no dia em que for concluída.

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

**Tarefas fixas**

O 📌, ao lado do campo de horário, marca a nota como fixa antes de você apertar Enter:
ela passa a se repetir todo dia, na aba em que foi criada.

- Aparecem no topo de cada dia, com a marca `📌 fixa`, e são concluídas dia a dia.
- Não migram: se você não concluir, ela não vai para o dia seguinte, só reaparece nova
  no dia seguinte.
- O **×** para a repetição a partir de hoje e mantém o histórico dos dias passados.

**Mês inteiro**

O primeiro item da barra de páginas, **📅 Mês inteiro**, troca a área principal pelo
calendário do mês da aba selecionada, de domingo a sábado. Cada dia mostra ● pendentes,
→ migradas e ✓ concluídas; hoje fica com borda colorida e o dia aberto fica destacado.
As setas ‹ › trocam de mês, os dias futuros ficam apagados e tocar num dia abre a
página dele.

**Dash**

Três cartões com adicionados, concluídos e ainda pendentes no mês, e depois cada aba
separada, com o total de pendentes ao lado do nome e barras de adicionados e
concluídos. As setas ‹ › trocam de mês.

"Adicionados" conta as notas criadas no mês, "concluídos" as finalizadas no mês. Cada
tarefa fixa conta 1 por dia.

## Sincronizar entre o celular e o computador

Por padrão o app guarda tudo no navegador de cada aparelho. Ligando o Supabase, ele
passa a pedir login com o Google e guarda o caderno na nuvem, então o que você escreve
no celular aparece no computador, e vice-versa.

Enquanto as variáveis não existirem, o app roda exatamente como antes: sem conta, sem
botão de login e sem nenhuma chamada de rede.

### 1. O projeto no Supabase

O projeto **meu-caderno** (`xszjhhnuwcrwevsetjak`, região São Paulo) já existe, e a
migração `supabase/migrations/0001_caderno.sql` já foi aplicada: a tabela `cadernos`
está criada, com RLS deixando cada pessoa alcançar só a própria linha, e o realtime
ligado.

Para recriar isso em outro projeto, rode o conteúdo daquele arquivo no **SQL Editor** e
pegue o **Project URL** e a **anon public key** em **Project Settings → API**.

### 2. Ligar o login com o Google

O Supabase não traz o Google pronto: as credenciais são criadas no Google Cloud.

1. Em https://console.cloud.google.com/apis/credentials, crie um **OAuth client ID** do
   tipo **Web application**.
2. No campo **Authorized redirect URIs**, cole a URL de callback do seu projeto, que é o
   Project URL com `/auth/v1/callback` no fim:
   `https://xxxxxxxx.supabase.co/auth/v1/callback`
3. Copie o **Client ID** e o **Client secret**.
4. No Supabase, em **Authentication → Providers → Google**, ative e cole os dois.
5. Ainda no Supabase, em **Authentication → URL Configuration**, ponha o endereço do
   site em **Site URL** e também em **Redirect URLs** (o endereço da Vercel, e
   `http://localhost:5731` se quiser testar na sua máquina).

### 3. Apontar o app para o projeto

Localmente, copie `.env.example` para `.env.local` e preencha. Na Vercel, as mesmas
duas variáveis vão em **Settings → Environment Variables**:

```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

A anon key é pública por natureza, ela vai para o navegador de quem abre o app. Quem
protege os dados são as políticas de RLS da migração. A `service_role` key não é usada
em lugar nenhum deste projeto.

### Como a sincronização funciona

O caderno inteiro é um documento JSON, no mesmo formato que já ficava no navegador, e
cada pessoa tem uma linha na tabela. Ao entrar, o app busca o que está na nuvem; se a
conta ainda não tem nada, ele sobe o que estava no aparelho. Cada alteração é gravada
depois de um segundo parado, para uma rajada de edições não virar uma rajada de
requisições, e o outro aparelho recebe a mudança pelo realtime, sem recarregar.

Uma ressalva: a gravação é do caderno inteiro, então editar nos dois aparelhos ao mesmo
tempo e offline faz o último a conectar prevalecer. No uso normal, com os aparelhos
online, o realtime mantém os dois iguais.

O login só funciona com o app hospedado, porque o Google precisa de um endereço de
retorno. Abrindo o `meu-caderno.html` direto do disco, o app continua no modo de sempre,
salvando só naquele navegador.

## Onde ficam as notas

Tudo fica no `localStorage` do navegador, na chave `caderno:v2`, em cada aparelho. Não
há servidor nem conta, então o celular e o computador mostram cadernos diferentes.

O app vem com notas de exemplo em 03/12/2026, 02/12/2026, 01/12/2026 e 30/11/2026,
criadas uma única vez no primeiro acesso, para dar o que ver na migração das pendentes
e no histórico. Para começar do zero, limpe o armazenamento do site no navegador.

## Abrir sem instalar nada

O arquivo `meu-caderno.html`, na raiz do repositório, é o app inteiro num arquivo só:
CSS e JavaScript embutidos, nenhuma dependência externa. Baixe e abra no Chrome, no
computador ou no celular. As notas ficam salvas no navegador daquele aparelho, e
continuam lá quando você fecha e abre o arquivo de novo.

Ele é gerado por `npm run build:single`; para regerá-lo depois de mexer no código:

```bash
npm run build:single && cp dist-single/index.html meu-caderno.html
```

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
src/styles.css   o <style> do original, sem alteracao
src/app.js       o <script> do original, so reformatado para caber em varias linhas
vite.config.js   servidor de desenvolvimento e os dois builds
```
