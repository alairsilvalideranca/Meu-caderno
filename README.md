# Meu caderno

Caderno digital de notas diárias, com visual de folha pautada. O que fica pendente
num dia passa sozinho para o dia seguinte, sem deixar de aparecer no dia em que foi
escrito.

## O que o app faz

**Menus, no topo**

- **Tarefas** — o caderno em si: abas, páginas por dia, calendário do mês, horários e alarmes.
- **Dash** — os números do mês: quanto foi adicionado, concluído e o que segue pendente.

**Abas (seções)**

Cada aba é uma seção do caderno, com cor própria. Começa com **GE** e **JSL**.

- O **+** no fim das abas cria outra. Confirme com **✓** ou Enter.
- Tocar na aba já aberta transforma o nome em campo editável.
- O **×** da aba aberta pede confirmação antes de apagar a seção e as notas dela. Ele
  não aparece quando resta só uma aba.

**Páginas por dia**

Cada dia é uma página, listada à esquerda no computador e numa faixa acima no celular.
Cada página mostra quantas notas estão pendentes, migradas e concluídas. Dias
anteriores ficam só para consulta.

**Notas**

- Escreva na linha "Adicionar nota…" e toque em **Anotar** (ou Enter).
- Toque no círculo para concluir: a nota fica riscada e desce para o fim da lista.
- Toque no texto de uma nota para editá-lo. O **×** apaga.

**Migração automática das pendentes**

O que não foi concluído aparece na página do dia seguinte, sempre no início da lista,
com a marca `de 03/12` (a data de origem). Na página do dia em que foi escrita, e nos
dias por onde passou, a mesma nota continua visível com a marca `→ dia seguinte`, ali
só para consulta. Quando ela é concluída, risca apenas no dia da conclusão.

**Horário e alarme**

- Na linha de escrita há um campo de horário. Depois de escolher a hora aparece um
  sino: 🔔 ligado, 🔕 desligado.
- Numa nota já criada, o ⏰ define a hora, o horário muda a hora e o sino liga ou
  desliga o alarme.
- Na hora marcada, uma faixa vermelha aparece no topo com o texto da nota, toca um
  bipe a cada 3 segundos, o aparelho vibra e o título da aba alterna para
  "⏰ ALARME!". A faixa tem **Concluir** e **Dispensar**.
- Havendo alarme pendente hoje, o app pede ao navegador para não apagar a tela.
- O botão **🔊 Testar som** libera o áudio e pede permissão de notificação. Vale tocar
  nele uma vez em cada aparelho, principalmente no iPhone.
- O horário fica vermelho quando passa e a nota segue pendente.

**Limitação do alarme:** com o navegador fechado ou o celular bloqueado, o sistema
pausa a página e o alarme não toca. Uma página web não consegue acionar o despertador
do aparelho. No computador funciona bem, com a aba aberta; no celular, com o app
aberto e a tela acesa.

**Tarefas fixas**

O botão 📌, ao lado do campo de horário, marca a nota como fixa antes de anotar: ela
passa a se repetir todo dia, na aba em que foi criada.

- Aparecem no topo de cada dia, com a marca `📌 fixa`, e são concluídas dia a dia.
- Não migram: se você não concluir, ela não vai para o dia seguinte, só reaparece nova
  no dia seguinte.
- O **×** para a repetição a partir de hoje e mantém o histórico dos dias passados.

**Mês inteiro**

Na barra de dias, à esquerda, o botão **📅 Mês inteiro** troca a área principal pelo
calendário do mês, de domingo a sábado, da aba que está selecionada. Cada dia mostra
● pendentes, → migradas e ✓ concluídas, o dia de hoje fica com borda destacada e os
dias futuros ficam apagados. As setas ‹ › trocam de mês e tocar num dia abre a página
dele.

**Dash**

Três cartões com adicionados, concluídos e ainda pendentes no mês, e depois cada aba
separada, com barras de adicionados e concluídos e a contagem de pendentes. As setas
‹ › trocam de mês. As abas ficam escondidas no Dash porque ele soma todas.

"Adicionados" conta as notas pelo dia em que foram criadas, e "concluídos" pelo dia em
que foram marcadas como feitas. Cada tarefa fixa conta 1 adicionada por dia e 1
concluída por dia concluído.

## Onde ficam as notas

Tudo fica no `localStorage` do navegador, em cada aparelho. Não há servidor nem conta,
então o celular e o computador mostram cadernos diferentes.

O app já vem com notas de exemplo nos dias 03/12, 02/12, 01/12 e 30/11, criadas uma
única vez no primeiro acesso, para dar o que ver na migração das pendentes e no
histórico. Para começar do zero, limpe o armazenamento do site no navegador.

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

O `build:single` produz um HTML único, com CSS e JavaScript embutidos. Dá para salvar
esse arquivo no celular e abrir sem servidor nenhum.

## Como o código está organizado

```
index.html            estrutura da pagina
src/main.js           menus, abas e o ciclo de render
src/store.js          dados, persistencia e as regras de migracao
src/dates.js          utilidades de data
src/seeds.js          notas de exemplo do primeiro acesso
src/alarm.js          som, vibracao, notificacao e trava de tela
src/dom.js            helper para criar elementos
src/views/sheet.js    a folha do dia e as notas
src/views/pages.js    a lista de paginas por dia
src/views/calendar.js o calendario do mes
src/views/dash.js     o painel mensal
src/styles.css        todo o visual
```
