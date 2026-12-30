# Boop Admin — o que o portal tem hoje

Retrato do portal em produção em <https://admin.deumboop.com.br> (outubro
de 2026). Serve para entender o que existe, como cada parte funciona e o que dá
para otimizar. Os detalhes técnicos estão em [ARQUITETURA.md](ARQUITETURA.md).

Para pedir um ajuste, cite a seção. Exemplo: "2.3: abrir Tarefas em Minhas".

---

## 1. Visão geral

- **Para que serve:** mostrar em poucos segundos o que está atrasado, o que
  vence hoje e na semana, quem é responsável por cada coisa e como andam os
  projetos; guardar num lugar só o que a Boop combinou, decidiu, falou com
  os clientes e recebeu ou pagou; e gerir a empresa pelos números
  (faturamento, MRR, margem, caixa, funil de vendas e metas), todos
  calculados a partir desses registros.
- **Quem entra:** Jabez, Renatha e Léo, com e-mail e senha. Não existe
  cadastro. Uma conta nova só pode ser criada pelo Supabase (seção 4).
- **Sessão:** fica salva no navegador, então não é preciso entrar toda vez.
  "Sair" desconecta só aquele navegador.
- **Menu lateral:** Hoje, Tarefas (com as visões salvas logo abaixo),
  Projetos, Calendário e Reuniões; em **Relacionamento**, Comercial,
  Conteúdo, Clientes e Comunicações; em **Gestão**, Indicadores, Metas, Financeiro,
  Relatórios, Decisões e Processos. No rodapé
  ficam a pessoa logada e, no menu dela, o **Tema** (Claro, Escuro ou
  Sistema, salvo no navegador; sem escolha, vale o do sistema) e o "Sair". O menu pode ser recolhido pelo ícone no
  topo ou com Ctrl/⌘+B, e a escolha fica salva. No celular ele abre pelo
  botão do topo.
- **Busca geral:** "Buscar…" no topo de qualquer tela, ou Ctrl/⌘+K, acha
  tarefas, projetos, reuniões, decisões, comunicações, processos, clientes,
  negócios, lançamentos, posts e ideias de conteúdo e cria qualquer coisa
  (2.14).
- **Visual:** minimalista, em cinzas neutros (preto no tema escuro): uma
  moldura arredondada com grade de pontos, cartões de vidro fosco e, no
  computador, um trilho de ícones só com as telas mais usadas (Hoje, Tarefas,
  Onboarding, Briefing, Estratégia, Conteúdo, Ongoing, Studio, Clientes,
  Calendário e Comunicações); as outras ficam no "Mais".
  O item ativo, o foco e o botão principal brilham no azul da Boop;
  etiquetas e filtros são pílulas. Os títulos usam Poppins, com uma palavra
  de destaque num letreiro de pontos (o nome na saudação do Hoje e do Início
  do portal). O logo é o oficial (o "olhar").
  Vermelho indica atrasado, verde indica concluído e laranja indica em
  andamento ou atenção. Com "reduzir transparência" ou "reduzir movimento"
  no sistema, o vidro vira sólido e as animações somem.
- **Celular:** todas as telas funcionam. As listas e o calendário se
  reorganizam para a tela menor.

## 2. Telas

### 2.1 Login (`/login`)

- Campos de e-mail e senha.
- Mensagens de erro:
  - "E-mail ou senha incorretos."
  - "Muitas tentativas. Aguarde um pouco e tente de novo."
  - "Esta conta não tem acesso ao Boop Admin." (conta sem perfil de equipe
    e sem acesso de cliente)
- Não há "Criar conta" nem "Esqueci minha senha".
- Depois de entrar, a equipe vai para Hoje e uma conta de cliente vai para
  o portal (`/portal`). Quem já está logado e abre `/login` vai para a sua
  tela inicial; uma conta de cliente que abre uma tela da equipe volta para
  o portal.

### 2.2 Hoje (`/hoje`, tela inicial)

**O que mostra**

- Saudação conforme o horário ("Bom dia", "Boa tarde" ou "Boa noite",
  seguida do nome) e a data por extenso.
- Tudo isso num painel de destaque no topo, junto com a alternância
  **Minhas / Todas** e o "Nova tarefa". O padrão é Minhas, e a escolha fica
  salva no navegador por um ano.
- Quatro indicadores, com números grandes no mesmo painel: Atrasadas, Para
  hoje, Esta semana e Concluídas na semana. Clicar em um deles leva à lista correspondente. Atrasadas fica
  vermelho quando o número é maior que zero.
- **Em foco:** os projetos fixados (até quatro). O primeiro vem em destaque
  ("Estruturação da Boop até 31/10"): percentual grande, barra, "X de Y
  tarefas", dias restantes e atrasadas. Os outros aparecem menores, com link
  para o projeto. Esses números contam a equipe toda; no filtro Minhas
  aparece também "suas: X de Y". Para pôr ou tirar um projeto daqui, use o
  alfinete na tela Projetos (2.16).
- **Semana**, menor, abaixo dos projetos: tarefas com prazo nesta semana,
  concluídas sobre o total.
- Listas **Atrasadas**, **Hoje** e **Esta semana**, só com tarefas abertas.
- **Combinados em aberto:** os combinados das reuniões que ainda não viraram
  tarefa (os que viraram já aparecem nas listas), com a reunião de origem e o
  prazo. O checkbox marca como cumprido.
- Na lateral, o painel do dia:
  - **Próxima reunião:** quando, tipo, quantos assuntos já estão na pauta e o
    campo "Algo para discutir?", que adiciona um assunto sem sair da tela.
    "Abrir pauta" leva à reunião;
  - **Revisões de clientes** do mês por fazer (2.13);
  - **Conteúdo:** posts atrasados, os que saem hoje e os que esperam o
    cliente aprovar (até 6; clicar abre o post, 2.26);
  - **Comunicações:** os pedidos de ajuste pendentes, o mais antigo
    primeiro (até 5; clicar abre os pendentes do canal, 2.18), e quantas
    mensagens estão sem ler;
  - **Financeiro em atraso:** quanto há a receber e a pagar vencido, com
    link para o Financeiro (2.20);
  - **Processos para revisar:** os marcados para revisar ou com a revisão
    vencida (até 5, com "Ver todos");
  - **Gestão:** o mês a fechar, contratos terminando, queda prevista do MRR,
    caixa negativo na projeção e negócios com fechamento previsto para os
    próximos 3 dias (ou já passado), cada um com link;
  - **Próximos compromissos:** eventos dos próximos 7 dias (até 5), com link
    para o Calendário. Tarefas não entram nessa lista.
- Quadro sem nada para mostrar não aparece.

**O que dá para fazer:** concluir uma tarefa pelo checkbox, abrir os detalhes
com um clique, criar uma tarefa pelo botão "Nova tarefa" ou pela tecla N,
cumprir um combinado e pôr um assunto na pauta da próxima reunião.

**Regra importante:** os indicadores, as listas, a semana, os combinados e os
processos seguem o filtro Minhas/Todas. No Minhas aparecem os combinados da
pessoa e os da "Equipe", e os processos dela e os sem responsável. Os
projetos em foco (além do "suas: X de Y"), as revisões de clientes, o
financeiro, a gestão e as comunicações não seguem o filtro. O quadro Conteúdo segue: no
Minhas, os posts da pessoa e os sem responsável.

### 2.3 Tarefas (`/tarefas`)

- **Título:** acompanha a pessoa escolhida ("Todas as tarefas", "Minhas
  tarefas", "Tarefas de Leo").
- **Painel de prazos** (logo abaixo do título): as abertas em Atrasadas,
  Hoje, Esta semana, Depois e Sem prazo, com os outros filtros aplicados.
  Clicar num número filtra a lista por aquele prazo; clicar de novo tira.
- **Pessoa:** Todas (padrão), Minhas, Jabez, Renatha ou Léo.
- **Filtros:**
  - Status: Abertas (padrão), A fazer, Fazendo, Concluídas ou Todos os status.
  - Projeto (ou "Sem projeto").
  - Cliente.
  - Área.
  - Prazo: Atrasadas, Hoje, Esta semana, Depois ou Sem prazo.
  - O botão "Limpar filtros" aparece quando algum filtro está ativo.
- **Três modos** (botões ao lado dos filtros):
  - **Lista** (padrão): agrupada em Atrasadas, Hoje, Esta semana, Depois, Sem
    prazo e Concluídas;
  - **Tabela:** uma linha por tarefa com status, prazo, prioridade, projeto,
    cliente e área; clicar no nome da coluna ordena (de novo, inverte);
  - **Quadro:** colunas A fazer, Fazendo e Feito. Arrastar um cartão muda o
    status (soltar em Feito conclui, com "Desfazer"). Feito mostra as
    concluídas nos últimos 14 dias. No quadro, o filtro de status não
    aparece.
- **Visões salvas:** "Salvar visão" guarda os filtros e o modo atuais com um
  nome (ex.: "Velmont", "Minhas atrasadas", "Quadro da semana"). As visões
  ficam logo abaixo dos filtros e no menu lateral, abaixo de Tarefas, e valem para a
  equipe toda. Pelo "⋯" de cada visão dá para renomear e excluir; depois de
  mudar os filtros a partir de uma visão, "Salvar visão" também oferece
  atualizá-la.
- Filtros e modo ficam no endereço da página, então o link pode ser salvo ou
  compartilhado.
- Cada linha da lista mostra:
  - checkbox e título;
  - seta laranja quando a prioridade é alta, e a etiqueta "Fazendo" quando for
    o caso;
  - área, cliente e responsáveis;
  - prazo ("Venceu 24/09", "Hoje", "Amanhã" ou "Sáb, 26/09").
- O cabeçalho resume "X abertas · Y atrasadas".
- Com uma pessoa filtrada, "Nova tarefa" já vem com essa pessoa como
  responsável.
- Quando a lista fica vazia, aparecem atalhos para limpar os filtros ou criar
  uma tarefa.

### 2.4 Detalhes da tarefa (painel lateral)

O painel abre ao clicar em qualquer tarefa, em qualquer tela. Tudo é editado
ali mesmo e salvo na hora.

- **Campos:**
  - título (Enter salva);
  - status: A fazer, Fazendo ou Feito;
  - responsáveis: uma, duas ou as três pessoas ("Todos");
  - prazo: atalhos Hoje e Amanhã, ou o calendário; dá para remover;
  - prioridade: Alta, Normal ou Baixa;
  - área, cliente e projeto (escolher um projeto de cliente leva o cliente
    junto, se a tarefa ainda não tem);
  - descrição (salva ao sair do campo);
  - em projeto de cliente, **Portal**: "O cliente vê esta etapa" e
    **"Precisa da aprovação do cliente"** (marcar deixa a etapa vista pelo
    cliente; ao concluir, ela vai para o cliente aprovar no portal).
- **Aprovação do cliente** (quando a etapa pede aprovação): "Ao concluir…",
  **Esperando o cliente**, **Aprovada por … em …** ou **Ajustes pedidos por
  … em …**, com a nota do cliente. Os ajustes voltam a etapa para Fazendo e
  entram na conversa do projeto como pedido pendente; concluir de novo
  resolve o pedido e manda a etapa de novo para o cliente. Nas listas, a
  etapa esperando o cliente ou com ajustes pedidos ganha uma etiqueta.
- **Entregas para o cliente** (em projeto de cliente): **Enviar arquivo**
  (imagens e PDF até 20 MB, vários de uma vez, na resolução original) e
  **Adicionar link** (Figma, Drive, prévia do site; nome opcional). O cliente
  vê as entregas dentro da etapa, no portal, quando a etapa é vista por ele.
  O X tira a entrega (e o arquivo); excluir a tarefa leva as entregas junto.
- No topo, o projeto da tarefa leva à página dele. No rodapé, quando a
  tarefa nasceu de uma reunião, de uma revisão de cliente, de um processo ou
  de um pedido do cliente, aparece o link para a origem.
- **Atividade:** o histórico da tarefa ("Léo mudou o prazo de 04/10 para
  06/10", "Renatha concluiu") e os comentários. Ctrl/⌘ + Enter envia; cada
  pessoa edita ou apaga os próprios comentários.
- No rodapé aparecem quem criou e quando, e a data de conclusão, se houver.
- "⋯ → Excluir tarefa" apaga a tarefa, com confirmação.

### 2.5 Nova tarefa (janela)

- Abre pelo botão "Nova tarefa" ou pela tecla **N** em qualquer tela (fora de
  um campo de texto).
- Só o título é obrigatório. O responsável padrão é quem está logado, e
  prazo, área, cliente, projeto, prioridade e descrição são opcionais.
- Criada de dentro de um projeto, de um cliente ou com um filtro de projeto,
  a tarefa já vem ligada a ele. Para ela contar no progresso de um projeto,
  escolha o projeto (aqui ou depois, no painel de detalhes).
- **Ctrl/⌘+Enter** salva.

### 2.6 Calendário (`/calendario`)

- **Visões Semana e Mês**, na linha abaixo do título, junto das setas, do
  período e do botão "Hoje", que volta ao período atual. A visão e a data ficam no endereço, então o link pode ser salvo.
- **O que aparece:** tarefas no dia do prazo, eventos de três tipos: Reunião
  (ciano), Evento interno (azul acinzentado) e Entrega (laranja), e os posts
  da Central de Conteúdo no dia de publicação (com a foto ou a inicial do
  cliente; só para ver: clicar abre o post, 2.26). Há uma legenda no topo.
- **Semana:**
  - uma coluna por dia, com o fim de semana sombreado e o dia de hoje
    destacado;
  - o "+" de cada dia cria um evento naquela data;
  - dá para concluir tarefas ali mesmo;
  - no celular a semana vira uma lista por dia.
- **Mês:** mostra até 3 itens por dia, e "+N" abre a lista completa do dia.
  Clicar no dia não cria evento; só o botão "Novo evento" cria.
- **Evento (campos):** título, tipo, data, início e término ou "Dia inteiro",
  "Repetir toda semana", cliente e descrição.
- **Abrir um evento:** mostra os detalhes, com "Editar" e "Excluir". Um evento
  recorrente é editado e excluído como série inteira.
- **Já cadastrada:** a Reunião semanal da Boop, toda segunda às 07:00, sem
  horário de término, a partir de 28/09.

### 2.7 Reuniões (`/reunioes`)

Substitui a antiga tela Segunda (`/segunda` leva para cá). Cada reunião é um
evento do tipo "Reunião" no Calendário (a weekly é o evento semanal de
segunda, 07:00).

- **Próxima reunião em destaque:** quando, tipo (Weekly, cliente ou
  interna), assuntos já na pauta e combinados anteriores em aberto. Tem um
  campo "Algo para discutir?" que adiciona um assunto sem abrir a reunião.
- **Depois dessa:** as próximas (a weekly aparece uma vez só).
- **Histórico por mês:** cada reunião com horário, combinados (e quantos
  seguem em aberto), se tem transcrição e a situação: Encerrada, Em aberto
  (passou e ninguém encerrou), Cancelada ou Sem registro (passou e ninguém
  abriu; dá para registrar depois).
- **Filtro** Todas, Weekly, Clientes ou Internas e **busca** em títulos,
  assuntos, combinados, resumos e transcrições (sem acento: "orcamento" acha
  "orçamento").
- **Nova reunião:** nome, data, horário, repetição e cliente. Cria o evento no
  Calendário e já abre a página da reunião.

### 2.8 Página da reunião (`/reunioes/…`)

- **Assuntos:** o que cada um quer discutir. Qualquer pessoa adiciona antes da
  reunião; durante, marca como discutido.
- **Combinados:** o que ficou decidido, com responsável (uma pessoa ou
  "Equipe") e prazo. **Virar tarefa** cria a tarefa num clique, com o mesmo
  texto, responsável, prazo e cliente; depois disso o combinado mostra o
  status da tarefa, e a tarefa mostra a reunião de origem.
- **Pauta automática:**
  - combinados anteriores da série: todos da última reunião e os mais antigos
    que seguem em aberto (dá para marcar como cumpridos ali);
  - na weekly: progresso dos projetos em foco e, por pessoa, atrasadas, até
    domingo e concluídas desde a última weekly (dá para concluir tarefas
    durante a reunião);
  - com cliente: as tarefas daquele cliente.
- **Decisões:** o que passou a valer nesta reunião (ex.: "fee mínimo de R$
  2.500"). Registradas aqui, já ficam ligadas à reunião e ao cliente e
  aparecem na tela Decisões (2.19).
- **Resumo:** texto livre que salva sozinho.
- **Transcrição:** cole o texto de qualquer ferramenta de transcrição. Fica
  recolhida, com nomes de quem fala em destaque, busca que destaca e navega
  pelos trechos, e botões Copiar e Editar.
- **Encerrar reunião** (a partir do dia dela): guarda a pauta como estava,
  para o histórico. Também dá para reabrir, marcar como cancelada, editar
  data/horário/nome e excluir o registro.
- Setas ao lado dos botões da reunião levam à anterior e à próxima da mesma
  série.
- No celular: antes de encerrar aparecem assuntos, combinados e pauta;
  depois, combinados e resumo primeiro.

### 2.9 Clientes (`/clientes`)

- **Revisões do mês** no topo: quantas já foram feitas, quantas faltam e
  quantas estão atrasadas.
- **Um cartão por cliente ativo:** saúde (Saudável, Atenção, Em risco ou Sem
  avaliação), responsável, frentes de trabalho, situação da revisão do mês
  (Feita, Em andamento, "Até 10/10" ou Atrasada), tarefas abertas e
  atrasadas e o próximo compromisso no Calendário. Clicar abre o cliente.
- **Inativos** ficam recolhidos no fim.
- **Novo cliente:** nome (só ele é obrigatório), responsável da Boop,
  frentes (sugestões como Social media e Tráfego pago, ou escritas à mão),
  cliente desde (mês e ano), contato (nome, e-mail, telefone/WhatsApp),
  revisão mensal (ligada ou não, e o dia do mês em que vence) e
  observações.

### 2.10 Página do cliente (`/clientes/…`)

- **Topo:** quatro números grandes (tarefas abertas e atrasadas, posts
  aguardando o cliente, posts dos próximos 7 dias e a saúde); cada um abre a
  seção que o forma.
- **Seções em abas** (pílulas que ficam presas no topo ao rolar; a aberta vai
  na URL, `?aba=`): **Visão geral** (revisão do mês, Sobre o cliente e Saúde
  mês a mês), **Trabalho** (projetos, tarefas, reuniões e decisões),
  **Conteúdo** (conteúdo com o feed, ideias e o cartão Instagram),
  **Conversas** (canal do cliente, comunicações e acesso ao portal),
  **Documentos** (documentos e arquivos do cliente) e **Financeiro**
  (financeiro e negócios) e **Briefing** (o briefing de onboarding). A
  volta da conexão do Instagram abre Conteúdo; os avisos de briefing no
  sino abrem Briefing. Os cartões de cada seção estão descritos abaixo.
- **Briefing** (aba): antes de liberar, **Liberar briefing** (confere a
  identificação e o prazo de 5 dias úteis). Liberado, o topo mostra em que
  passo está (Não enviado → Em preenchimento → Enviado → Imersão feita →
  Documento enviado → Validado), o % respondido, o prazo (editável enquanto
  aberto), o último acesso do cliente e se as obrigatórias estão completas
  (com a lista do que falta). Botões **Marcar imersão feita** (só com o
  briefing enviado e todas as obrigatórias), **Marcar documento enviado** e
  **Marcar como validado**, e **Voltar** um passo. Embaixo, as respostas por
  bloco, com a pergunta como o cliente viu: resumo da IA em destaque, o
  estado da IA quando não está pronta, escolhas, cards de tom, cores, links,
  datas e arquivos com miniatura, e **Ouvir áudio e ler a transcrição** num
  clique. Puladas ficam em amarelo, "levar pra reunião". Ao lado, a
  **Imersão**: a reunião do calendário com o cliente, a transcrição (colar
  ou **Subir .txt**) e o resumo livre.
  **Preparar antes de liberar** cria o briefing sem liberar (status
  Preparando): o cliente não vê nada e o portal dele segue normal. Em
  qualquer pergunta, **Preencher**/**Editar** abre os mesmos campos do portal
  (upload de arquivos e paleta; sem gravar áudio) e a resposta fica marcada
  **Preenchida pela Boop** — vale preparando, liberado e depois do envio.
  **Liberar briefing** confere a identificação e o prazo, que conta a partir
  daí; **Descartar preparação** tira o briefing e o que foi preenchido. No
  portal, a pergunta preenchida aparece respondida com o selo **A Boop já
  preencheu**, conta para o progresso, para o card "Sua marca" e para as
  obrigatórias, e o cliente **Confirma** ou muda (depois disso a ficha mostra
  "Boop preencheu · cliente revisou"). Etapa preenchida inteira pela Boop
  abre numa revisão só, com **Tá tudo certo**.
  **Análise do briefing** (logo abaixo do topo, na ficha e na central; só a equipe vê): o Claude lê
  o briefing inteiro e entrega **Pontos importantes**, **Leitura do
  posicionamento** (o que é, para quem, contra o quê), **Contradições** entre
  respostas, **Lacunas e respostas vagas** (puladas, sem resposta, vagas e as
  que só repetem o exemplo), **Perguntas para a reunião de imersão** e uma
  primeira proposta de **Pilares de conteúdo** com o porquê. Sai sozinha uns
  minutos depois que o cliente envia (espera as transcrições e os resumos).
  Antes disso, com 60% das obrigatórias respondidas, **Gerar análise agora**
  faz uma leitura parcial. Se as respostas mudarem, aparece **Refazer
  análise**. **Copiar como contexto** copia tudo em texto limpo.
- **Central de briefings** (`/briefing`, no menu Relacionamento), aba
  **Briefings**: todos os briefings numa lista (tabela no computador,
  cartões no celular) com status, % respondido, prazo (atraso em vermelho),
  último acesso, obrigatórias que faltam e o sinal "IA pendente"/"IA
  falhou". Primeiro o que pede ação: enviado esperando a imersão, depois
  atrasado, depois em preenchimento. Filtro por status (e "Pedem ação") e
  busca por nome. Clicar abre o briefing na própria central
  (`/briefing/<cliente>`), igual à aba da ficha, com **Abrir a ficha**.
  Clientes ativos sem briefing aparecem à parte, com **Preparar briefing**.
- **Perguntas do briefing** (aba **Configuração** da central,
  `/briefing/configuracao`, ou **Editar perguntas** na aba): o formulário ativo, igual para todos os
  clientes. Criar, editar, reordenar e desativar blocos (título, descrição,
  tempo) e perguntas (texto, dica, tipo, opções conforme o tipo,
  complementos e obrigatória). Nada é apagado; vale para os briefings novos
  e os em preenchimento, e quem já enviou continua com a pergunta de quando
  respondeu. A identificação (bloco 0) é fixa.
- **Revisão do mês:**
  - **Como está o cliente?** Saudável, Atenção ou Em risco (clicar de novo
    desmarca). A saúde da revisão mais recente vira o selo do cliente.
  - **Checklist** de sete itens: entregas, resultados, relatório, retorno do
    cliente, financeiro, próximo mês e acessos.
  - **Notas da revisão**, que salvam sozinhas.
  - **Próximos passos:** cada um vira uma tarefa do cliente, com
    responsável e prazo, e aparece também em Tarefas.
  - **Concluir revisão** (registra quem e quando) e **Reabrir**.
  - Setas no topo levam aos meses anteriores (dá para registrar um mês que
    passou).
- **Projetos** do cliente (abertos; os concluídos e cancelados recolhidos),
  com progresso e prazo, e **Novo**, já com o cliente.
- **Conteúdo:** quantos posts em cada etapa, os próximos (atrasados
  primeiro), **Post** já com o cliente e "Abrir no Conteúdo", que leva à
  visão central filtrada pelo cliente (2.26).
- **Feed** (no cartão Conteúdo): o preview do Instagram do cliente, as
  primeiras quatro linhas do grid, com o link para o feed inteiro no
  Conteúdo (2.26).
- **Ideias:** o banco de ideias do cliente (as que ainda não viraram post,
  a mais nova primeiro), **Ideia** para guardar uma nova já com o cliente,
  **Virar post** em cada uma e "Abrir no Conteúdo", que leva à visão Ideias
  filtrada pelo cliente (2.26). O rodapé conta quantas já estão no
  cronograma.
- **Documentos do cliente:** os processos com o cliente (persona,
  identidade, estratégia e relatório do mês, briefing, acessos…), **Novo**
  e os atalhos **Novo documento do cliente** com os seis modelos de social
  media: Estudo de persona, Identidade verbal, Identidade visual e
  moodboard, Estratégia de conteúdo do mês, Planejamento de stories e
  Relatório do mês (2.11). O atalho abre o "Novo documento" com o cliente,
  o modelo e o título já escolhidos.
- **Arquivos do cliente:** os arquivos enviados para o cliente (PDF,
  imagem, Word, Excel, PowerPoint, texto, CSV, ZIP ou vídeo MP4, até 25 MB),
  com **Enviar** (nome, tipo, descrição e "O cliente vê no portal", ligado
  por padrão). Cada um abre ou baixa; no menu, **Editar**, **Esconder do
  cliente**/**Mostrar ao cliente** e **Excluir…**. Os visíveis aparecem em
  Documentos no portal (2.27) e o cliente recebe o aviso "Novo documento".
- **Tarefas** do cliente por prazo, com as concluídas nos últimos 30 dias
  recolhidas; **Tarefa** no topo cria uma já com o cliente.
- **Canal do cliente:** os pedidos de ajuste pendentes e as últimas
  mensagens do canal "Alterações – cliente", com **Abrir** (2.18).
- **Comunicações** recentes com o cliente (os registros de contato) e
  **Registrar** (2.18).
- **Reuniões** com o cliente (próximas e recentes) e **Nova reunião**, que já
  vem com o cliente escolhido.
- Na lateral: **Sobre o cliente** (contato com link de e-mail e de
  WhatsApp), **Financeiro** (mensalidade, margem do contrato, fim do
  contrato, o que está em atraso e o recebido no ano, com **Lançar** e o
  link para os lançamentos do cliente nos últimos 12 meses), **Negócios**
  (upsell, renovação ou projeto novo no funil, com **Negócio**), **Saúde
  mês a mês** (seis meses; clicar abre aquela revisão) e **Decisões** sobre
  o cliente.
- **Editar** muda o cadastro. No menu: nova reunião, novo documento do
  cliente, desativar/reativar e excluir (apaga o cadastro, as revisões, as
  comunicações, os posts, com as imagens, as ideias e os arquivos do
  cliente; tarefas,
  projetos, eventos, decisões, lançamentos e processos continuam, sem o
  cliente).
- A Boop (projetos internos) está cadastrada sem revisão mensal.

### 2.11 Processos (`/processos`)

A documentação interna da Boop, no lugar do Notion: processos (passo a
passo), checklists, políticas (regras combinadas) e guias.

- **Comece por aqui:** os documentos fixados, em destaque no topo.
- **Lista por área** (Comercial, Financeiro, Operação, Marca, Tecnologia,
  Clientes e Sem área), com tipo, status (Rascunho, Em vigor ou Revisar),
  cliente, responsável e quando o texto foi editado.
- **Filtros** na lateral (no celular, numa fileira no topo): Todos, Para
  revisar, Rascunhos, cada área e cada cliente que tenha documentos.
- **Busca** no título, no "para que serve" e no texto, sem acento, com o
  trecho encontrado em destaque.
- **Novo documento:** título e um modelo, área e cliente. Começa como
  rascunho. Os modelos ficam em duas abas:
  - **Gerais:** Processo passo a passo, Checklist, Política, Guia,
    Onboarding de cliente ou Em branco;
  - **Do cliente** (os "arquivos" do modelo de social media do Notion):
    **Estudo de persona** (nome fictício, quem é, características, dores,
    sonhos, crenças, conexão com a comunicação e o diário de perguntas),
    **Identidade verbal** (essência, personalidade, tom de voz,
    vocabulário, exemplos), **Identidade visual e moodboard** (logo,
    cores, tipografia, fotografia, moodboard, feed), **Estratégia de
    conteúdo do mês** (objetivo, datas, pilares por intenção, formatos,
    ideias escolhidas, metas), **Planejamento de stories** (ritual diário,
    o que mostrar, cronograma da semana, diferenciais, destaques) e
    **Relatório do mês** (resultados, destaques, o que não funcionou,
    próximos passos e o link do relatório completo). Eles pedem o cliente,
    entram na área Clientes, já vêm com o "para que serve" e sugerem o
    título ("Estudo de persona — Hertmann", "Relatório de outubro de 2026
    — Hertmann"), que dá para mudar. Estratégia e relatório do mês não
    têm revisão periódica; o planejamento de stories pede revisão a cada 3
    meses. Os próximos passos do relatório viram tarefas por **Gerar
    tarefas** (2.12).

  Com um cliente já escolhido (página do cliente ou filtro de cliente),
  a janela abre nos modelos do cliente.
- **Sugestões para documentar:** dez documentos com estrutura pronta
  (Como funciona a Boop, Rotina da weekly, Onboarding de cliente, Aprovação
  de conteúdo, Relatório mensal, Proposta comercial, Faturamento e cobrança,
  Tom de voz, Acessos e ferramentas, Prazos e retrabalho). Com a biblioteca
  vazia, elas são a tela inicial; depois ficam no fim da lista, só as que
  ainda não existem.

### 2.12 Página do processo (`/processos/…`)

- **Título** e **para que serve** (uma frase que aparece na lista), editáveis
  ali mesmo.
- **Editor de blocos**, no estilo do Notion: digite "/" para inserir títulos,
  listas, checklist, tabela, citação, código, separador ou imagem.
  Selecionar um texto mostra a barra de formatação (negrito, cor, link,
  alinhamento). Os blocos podem ser arrastados pela alça à esquerda.
- **Salva sozinho** pouco depois de parar de digitar ("Salvando…" → "Salvo"
  no topo); Ctrl/⌘ + S salva na hora. Fechar a aba com algo não salvo pede
  confirmação.
- **Duas pessoas editando ao mesmo tempo:** se alguém salvou enquanto você
  editava, nada é sobrescrito em silêncio. Aparece um aviso dizendo quem
  salvou e quando, com duas opções: salvar as suas alterações por cima (a
  versão da outra pessoa fica no histórico) ou descartar as suas e carregar a
  da outra pessoa.
- **Imagens:** colar, arrastar ou "/imagem". Ficam guardadas de forma
  privada: o endereço só abre para quem está logado. Fotos grandes são
  reduzidas antes de enviar (limite de 5 MB).
- **Detalhes:** tipo, status, área, cliente (ou nenhum, quando vale para
  todos), responsável e revisão periódica (todo mês, a cada 3 ou 6 meses,
  uma vez por ano ou sem revisão). **Revisado hoje** registra a revisão e o
  documento volta a "Em vigor". Quando a revisão vence, um aviso aparece no
  topo do documento e ele entra em "Para revisar". No celular os detalhes
  começam fechados, numa linha de resumo.
- **Neste documento:** índice das seções (telas grandes); clicar leva até a
  seção.
- **Gerar tarefas:** os itens do checklist viram tarefas, com o mesmo
  responsável, prazo e cliente para todas (dá para ajustar cada uma depois).
  Vêm marcados os itens ainda não feitos no documento. As tarefas aparecem em
  **Tarefas geradas**, com o progresso, e cada tarefa mostra o processo de
  origem. O documento continua como modelo: dá para gerar de novo para o
  próximo cliente.
- **Histórico:** o portal guarda uma versão a cada meia hora de edição e
  sempre que outra pessoa edita. Dá para ver cada versão e **restaurar**; o
  texto atual vai para o histórico, então restaurar pode ser desfeito.
- **Menu (⋯):** fixar em "Comece por aqui", histórico de versões, duplicar
  (a cópia começa como rascunho), copiar link e excluir (apaga também o
  histórico e as imagens; as tarefas geradas continuam).

### 2.13 Revisões na tela Hoje e na weekly

- **Hoje:** "Revisões de clientes" lista as revisões do mês por fazer
  (atrasadas primeiro), com o responsável. Some quando está tudo em dia.
- **Weekly:** enquanto a reunião está aberta, o quadro "Clientes" mostra,
  para cada cliente com revisão mensal, a saúde, a revisão do mês e as
  tarefas abertas e atrasadas. É sempre o estado do momento (não fica
  guardado ao encerrar).
- Numa reunião com cliente, o selo com o nome do cliente leva para a página
  dele.

### 2.14 Busca geral (Ctrl/⌘ + K)

- Abre em qualquer tela pelo **Ctrl/⌘ + K** ou pelo botão **Buscar…** no topo
  (no celular, a lupa). Dentro do editor de processos, Ctrl/⌘ + K cria um
  link; ali, use o botão do topo.
- **Sem digitar nada:** ações rápidas (Nova tarefa, Novo projeto, Nova
  reunião, Novo documento, Novo cliente, Registrar comunicação, Registrar
  decisão, Novo lançamento, Novo negócio, Novo post, Nova ideia de
  conteúdo, Novo objetivo), as visões salvas de Tarefas e atalhos para cada
  tela. A ação leva à tela certa e já abre a janela de criar.
- **Digitando** (a partir de 2 letras, sem acento: "reuniao" acha "reunião"):
  - **Tarefas:** pelo título e pela descrição; as abertas vêm primeiro.
    Abrir leva a Tarefas com o painel da tarefa aberto;
  - **Posts:** pelo título e pela legenda (com o trecho da legenda
    encontrado), inclusive os publicados há muito tempo; os não publicados
    vêm primeiro. Abrir leva ao Conteúdo com o post aberto;
  - **Ideias:** pelo título e pelas notas; as que ainda não viraram post
    vêm primeiro. Abrir leva à visão Ideias do Conteúdo, filtrada pelo
    cliente, com a ideia aberta;
  - **Projetos:** pelo nome e pelo cliente;
  - **Reuniões:** pelo título, pelo cliente, pelos assuntos e combinados e
    pelo resumo e pela transcrição. Das próximas aparece só a próxima de cada
    série; as que já aconteceram aparecem da mais nova para a mais antiga;
  - **Decisões:** pelo título e pelo contexto;
  - **Comunicações:** pelo resumo, pelos detalhes e pelo cliente;
  - **Processos:** pelo título, pelo "para que serve" e, a partir de 3 letras,
    pelo texto inteiro, com o trecho encontrado;
  - **Clientes:** pelo nome (inativos aparecem marcados);
  - **Negócios:** pelo título, pela empresa, pelo contato e pelo cliente;
    abrir leva ao Comercial com o negócio aberto;
  - **Financeiro:** pela descrição dos lançamentos e recorrências.
- Mostra até 6 resultados de cada tipo. ↑ ↓ escolhem, Enter abre, Esc fecha.

### 2.15 Comportamentos gerais

- **Concluir uma tarefa:**
  - contadores e barras atualizam na hora;
  - a tarefa fica riscada no lugar até a página ser recarregada;
  - um aviso oferece "Desfazer" por 4 segundos.
- **Carregando:** aparece um esqueleto da tela, com o título, a descrição e
  o primeiro bloco no mesmo lugar em que a tela vai mostrá-los.
- **Mesmo lugar em toda tela:** o título, a descrição e os botões ficam na
  mesma posição em todas as telas; filtros e modos de ver ficam na linha logo
  abaixo, e o conteúdo começa sempre à mesma distância. Nas páginas de
  dentro (cliente, projeto, reunião), as etiquetas ficam na linha da
  descrição e o "voltar" fica no topo, ao lado do botão do menu ("‹ Clientes").
- **Trocar de tela:** o conteúdo entra com um fade curto (0,2 s); o menu e o
  topo não se mexem. Vale também no portal do cliente (2.27). Mudar filtros ou o modo de ver não anima. Com "reduzir
  movimento" ligado no sistema, a troca é direta.
- **Erro:** "Não foi possível carregar esta tela", com o botão "Tentar de
  novo".
- **Endereço inexistente:** "Página não encontrada".
- **Mudanças de outra pessoa:** aparecem ao navegar ou recarregar. Não há
  atualização em tempo real; a exceção é a conversa aberta em Comunicações
  (e no chat do post), que pergunta ao servidor a cada 4 segundos (2.18).
- **Buscadores:** o portal não é indexado.

### 2.16 Projetos (`/projetos`)

Um projeto junta as tarefas de uma entrega (site da Velmont, identidade
visual da Hertmann) ou de um ciclo interno ("Estruturação da Boop até
31/10", que era o "plano").

- **Em foco:** os projetos abertos com o alfinete ficam juntos num painel
  no topo (são os que aparecem na tela Hoje e na weekly).
- **Cartões por status:** Em andamento, Planejados e Pausados (sem os que
  já estão em foco); Concluídos e cancelados ficam recolhidos no fim. Cada cartão mostra o cliente (ou
  "Interno"), o status, o prazo ("Faltam 24 dias", "Prazo passou há 2
  dias"), o progresso das tarefas, as atrasadas, o responsável e a próxima
  entrega.
- **Filtros:** Todos, Clientes, Internos e Meus (em que a pessoa é a
  responsável).
- **Alfinete:** põe ou tira o projeto do **foco** (tela Hoje e weekly).
- **Novo projeto:** nome, cliente (ou "Interno"), responsável, começo, prazo
  de entrega, status, "em foco", descrição e **tarefas iniciais**:
  - **Começar sem tarefas;**
  - um **modelo da Boop**: Site institucional (15 tarefas), Identidade visual
    (10), Social media — implantação (10), Tráfego pago — implantação (9) ou
    Plano interno (ciclo). Os prazos são contados a partir do começo do
    projeto;
  - **Repetir um projeto:** copia as tarefas de outro projeto, na mesma
    distância do começo;
  - **Checklist de um processo:** cada item vira uma tarefa.
  As tarefas nascem com o responsável do projeto (ou quem criou) e o cliente.

### 2.17 Página do projeto (`/projetos/…`)

- **Cabeçalho:** status, "Em foco", modelo usado, cliente, responsável e
  período. **Tarefa** cria uma tarefa já no projeto; **Editar** muda os
  dados.
- **Menu (⋯):** fixar/tirar do foco, pausar, retomar, concluir, cancelar,
  **Novo projeto a partir deste** (repete as tarefas) e excluir (as tarefas
  ficam sem projeto, ou são excluídas junto, se marcado).
- **Progresso:** percentual, tarefas concluídas, atrasadas, próxima entrega
  e prazo.
- **Tarefas** do projeto em **Lista** (por prazo, com as concluídas
  recolhidas) ou **Quadro**.
- **Atividade:** tudo o que mudou no projeto e nas tarefas, decisões,
  comunicações e lançamentos dele ("Léo mudou o status para Fazendo ·
  'Fechar cronograma'"), com comentários. Tarefas criadas em sequência (um
  modelo, por exemplo) aparecem juntas ("criou 15 tarefas").
- **Aprovação do cliente** (lateral, em projeto de cliente com etapas que
  pedem aprovação): as que esperam o cliente primeiro, depois as com
  ajustes pedidos, as que vão ao cliente ao concluir e as aprovadas, com
  quem respondeu, quando e a nota. Clicar abre a tarefa. Nos modelos de
  site, identidade visual e social media, as etapas de aprovação já vêm
  marcadas.
- **Lateral:** Sobre o projeto (descrição), **Decisões**, **Comunicações**
  (projeto de cliente) e **Financeiro**: receita e custos (recebido/pago de
  quanto previsto), resultado previsto e os lançamentos do projeto.
- Mudar o cliente do projeto leva o cliente novo para as tarefas que estavam
  com o antigo ou sem cliente.

### 2.18 Comunicações (`/comunicacoes`)

A conversa da equipe em canais, como no Slack. O canal "Alterações" de cada
cliente é também a **Comunicação** do portal: o cliente lê e escreve nele,
menos nas mensagens internas.

- **Lista de canais** à esquerda:
  - **Clientes:** todo cliente tem o canal "Alterações – cliente", criado
    sozinho quando o cliente é cadastrado (os que já existiam ganharam o
    deles). O nome acompanha o do cliente; clientes inativos vão para
    "Arquivados";
  - **Canais:** por assunto (ex.: "Financeiro"), só para quem participa.
    **+** cria um canal com nome e participantes;
  - **Conversas:** diretas, entre duas pessoas (uma conversa por par). **+**
    escolhe a pessoa;
  - em cada canal, as **não lidas** (na cor da marca) e os **pedidos de
    ajuste pendentes** (em laranja). A lista se atualiza a cada 15 segundos.
    Com "Arquivados" recolhido, o título do grupo mostra as não lidas e os
    pendentes dos clientes inativos (que também contam na barra lateral).
- **Conversa** à direita: as mensagens por dia, quem escreveu e a hora
  (mensagens seguidas da mesma pessoa ficam juntas). As suas ficam à
  direita, num balão azul-claro, sem foto nem nome; as dos outros, à
  esquerda com foto e nome; os avisos do sistema, no meio. Links clicáveis e
  "(editada)". A conversa aberta se atualiza sozinha a cada 4 segundos e
  marca o canal como lido enquanto a pessoa olha.
- **Escrever:** Enter envia, Shift + Enter quebra a linha. No canal de
  cliente, **Pedido de ajuste** marca a mensagem como pedido (fica
  pendente) e **Interno** deixa a mensagem só para a equipe (o cliente não
  vê no portal nem recebe aviso; a opção continua marcada para as próximas
  mensagens). Um aviso acima do campo lembra que o cliente lê o canal. O
  chat do post e a conversa do projeto têm a mesma opção.
- **Mensagem interna:** aparece com a etiqueta "Interno" e o fundo cinza.
  Quem escreveu troca pelo menu ("Deixar interna" ou "Mostrar ao
  cliente"); virar interna apaga o aviso que o cliente já tinha recebido.
- **Mensagem com post:** o que é escrito no chat do post (2.26) aparece no
  canal do cliente com o cartão do post (capa, título, etapa e data);
  clicar no cartão abre o post.
- **Em cada mensagem** (menu "…"): **Virar tarefa** (título, responsáveis e
  prazo; a tarefa vem com o cliente, o post e o projeto do post),
  **Resolver**/**Reabrir o pedido**, **Marcar como pedido de ajuste** (ou
  "Não é pedido de ajuste"), e **Editar** e **Apagar** nas próprias.
  Concluir a tarefa de um pedido o resolve; reabrir a tarefa o deixa
  pendente de novo.
- **Pendentes** (aba no topo do canal): todos os pedidos de ajuste ainda
  não resolvidos do canal, com o post e a tarefa.
- **Buscar** (lupa): nas mensagens carregadas e nos registros do canal.
- **Registros antigos:** no canal do cliente, as comunicações registradas
  antes (e as que forem registradas) aparecem no fio como itens
  tracejados, no dia em que aconteceram; clicar abre o registro (editar,
  virar tarefa, excluir). **Registrar contato** fica no menu do canal.
- **Menu do canal:** arquivar e desarquivar (canal arquivado não recebe
  mensagem nova); nos canais por assunto, também nome e participantes,
  sair e excluir (com confirmação).
- Sem um canal aberto, a tela mostra os canais com pedidos pendentes e com
  mensagens não lidas.
- A barra lateral mostra quantas mensagens estão sem ler (atualiza a cada
  30 segundos).
- Links: `?canal=<id>` abre um canal, `?cliente=<id>` abre o do cliente e
  `&ver=pendentes` abre os pendentes.
- **No celular, como no WhatsApp:** a tela abre na lista de conversas (a
  mais recente primeiro, com a foto, o nome, a última mensagem, a hora e as
  não lidas; busca pelo nome; filtros Não lidas, Pendentes e Arquivadas; e
  o botão redondo de nova conversa). Tocar abre a conversa em tela cheia,
  com voltar, a foto e o nome no topo; os balões têm a hora dentro e, nas
  suas mensagens, os tiques: ✓ ninguém leu ainda, ✓✓ azul alguém leu. O
  campo fica embaixo e sobe com o teclado; o **+** marca Pedido de ajuste ou
  Interno, e Enter pula linha (envia pelo botão redondo). **Segurar uma
  mensagem** abre as ações (virar tarefa, resolver, editar, apagar, copiar
  o texto) e quem viu. O chat do post, a conversa do projeto e a
  Comunicação do portal funcionam do mesmo jeito.

### 2.19 Decisões (`/decisoes`)

O que a Boop definiu e por quê: preço mínimo, prazo de aprovação, regra com
cliente, escolha de tecnologia num projeto. Diferente de um combinado (que é
uma ação com dono e prazo), a decisão é uma regra que passa a valer.

- **Lista por mês**, com título, contexto (o porquê), data, área, reunião de
  origem, cliente, projeto e quem registrou.
- **Filtros:** Em vigor (padrão), Revogadas ou Todas; área; cliente ou
  projeto; busca no título e no contexto.
- **Nova decisão:** título, contexto, data (padrão: hoje), área, cliente e
  projeto. Abrir uma decisão permite editar, **revogar** (deixa de valer, mas
  fica no histórico), voltar a valer e excluir.
- Também aparecem na reunião (2.8), no cliente e no projeto.

### 2.20 Financeiro (`/financeiro`)

A planilha "Financeiro - Boop" dentro do portal: as mesmas categorias,
contas e premissas, sem ninguém preencher totais à mão. Sete abas, todas com
o botão **Novo lançamento**.

- **Mês** (setas e "Este mês", no painel de destaque do topo):
  - o **Resultado** do mês em número grande (leva ao DRE), com a margem, a
    margem de contribuição e o MRR em pílulas; embaixo, **Receita bruta**
    (recebido e a receber), **Custos e despesas** e **Saldo em conta**
    hoje, cada um levando aos lançamentos;
  - **Em atraso** (no mês atual): o que venceu e não foi recebido ou pago,
    de qualquer mês;
  - **Receitas** e **Despesas** do mês. O checkbox marca recebido/pago com a
    data de hoje (desmarcar desfaz); ao receber, o aviso oferece **Informar
    taxa** do gateway. Cada linha mostra vencimento, cliente, projeto,
    categoria e subcategoria; ⟳ indica que se repete todo mês;
  - **Resultado do mês:** o DRE do mês (receita, imposto, taxas, custos
    diretos, margem de contribuição, custos fixos, outras despesas,
    resultado) e o que fica fora dele (aportes, DAS pago, pró-labore,
    reinvestimentos). Cada linha abre os lançamentos;
  - **Divisão do resultado:** quanto vai para o caixa, para reinvestimento e
    para o pró-labore de cada sócio, e o caixa acumulado em relação ao
    mínimo;
  - **Atenção:** mês a fechar, contratos terminando, queda do MRR, caixa
    negativo previsto, lançamentos a conferir e a alíquota a confirmar.
- **DRE:** os últimos meses ou um ano inteiro; receita bruta, resultado,
  margem de contribuição e resultado médio do período; gráficos de receita
  (recebido × previsto) e de resultado; a tabela mês a mês com a situação de
  cada mês (Fechado, Realizado, Parcial, Previsto) e os percentuais. Clicar
  num valor abre os lançamentos. **Excel** baixa a mesma tabela com
  fórmulas.
- **Projeção:** os próximos 12 meses pelos contratos (até o fim de cada
  um), custos fixos e lançamentos agendados: MRR (6 meses para trás e 12
  para a frente), **caixa acumulado** com a linha do mínimo, **receita
  necessária** para o alvo de pró-labore (quanto falta sobre o MRR) e a
  tabela mês a mês com resultado, divisão e caixa.
- **Contratos e custos:** MRR, clientes com contrato (ticket médio),
  concentração no maior cliente, custos fixos por mês; **margem por
  cliente** (como a aba CLIENTES da planilha) com o fim do contrato; e as
  recorrências por categoria (contratos, custos fixos, custos diretos…),
  com parcelas e valor restantes; as encerradas ficam recolhidas.
- **Lançamentos:** o extrato completo, com filtros (mês ou intervalo,
  categoria, cliente, situação: pago, em aberto, atrasado, pulado; receita
  ou despesa; "a conferir"), busca e totais (bruto, taxas, líquido). Todos
  os "ver de onde vem" do sistema caem aqui, já filtrados.
- **Fechamento:** o mês a fechar com três passos (vencimentos resolvidos,
  lançamentos conferidos, saldo do extrato informado). Fechar trava os
  pagamentos daquele mês; o último mês fechado pode ser reaberto.
- **Parâmetros:** alíquota (e "confirmada com o contador"), caixa mínimo em
  meses de custo fixo, sócios, divisão do resultado, alvo de pró-labore,
  primeiro mês do controle, saldo inicial e aviso de fim de contrato; ao
  lado, o que o sistema calcula (taxa média do gateway, custos fixos, caixa
  mínimo).
- **Novo lançamento:** receita ou despesa, descrição, **categoria** (receita
  de cliente, outras receitas, aporte de sócio, custo direto de cliente,
  custo fixo, outras despesas, imposto, pró-labore, reinvestimento — com a
  explicação de onde entra), valor bruto, vencimento, cliente (obrigatório
  em receita de cliente), projeto, subcategoria (ou frente), já
  recebido/pago (com a **taxa do gateway**), observação e **Repetir todo
  mês** (contrato ou custo fixo, com fim ou número de parcelas).
- **Abrir um mês de recorrência:** as mudanças valem só para aquele mês
  (valor, vencimento, recebido); **Pular este mês** e **Editar a
  recorrência**, que vale para os meses ainda não registrados.
- No **cliente** aparecem mensalidade, margem e fim do contrato; no
  **projeto**, receita, custos e resultado; na tela **Hoje**, o financeiro
  em atraso e o quadro Gestão.
- **Pagamento em atraso:** todo dia às 08:07, o sistema confere as receitas
  de cliente vencidas e não marcadas como recebidas (lançamentos e meses
  das recorrências, a mesma conta do "Em atraso") e avisa a equipe toda no
  sino e no celular no dia seguinte ao vencimento ("Mensalidade (Velmont)
  não foi marcada como recebida · R$ 3.500,00 · venceu ontem") e de novo 7
  dias depois, abrindo os lançamentos atrasados do cliente. Três dias depois
  do vencimento, o cliente recebe um aviso gentil no portal e no celular
  (2.27). Cada aviso sai uma vez por cobrança; pago ou pulado não avisa;
  mudar o vencimento arma os avisos de novo. Na página do cliente, no
  cartão Financeiro, **Avisar o cliente sobre pagamentos em atraso** (ligado
  por padrão): desligado, o cliente continua vendo a aba Financeiro e o
  selo, mas não recebe o aviso nem vê o banner; a equipe é sempre avisada.

### 2.21 Histórico e comentários

- O banco registra sozinho quem criou, mudou ou excluiu tarefas, projetos,
  decisões, comunicações, lançamentos e negócios, e o quê mudou ("mudou o
  prazo de 04/10 para 06/10", "atribuiu a Léo", "deu baixa em 06/10",
  "moveu para Negociação", "ganhou o negócio").
- Mudanças seguidas da mesma pessoa no mesmo item viram uma linha só; voltar
  ao valor original apaga o registro.
- O histórico aparece no painel da tarefa e na página do projeto (com as
  mudanças das tarefas, decisões, comunicações e lançamentos do projeto).
- O negócio tem o próprio histórico, com comentários.
- **Comentários** nas tarefas, nos projetos e nos negócios: Ctrl/⌘ + Enter envia; cada
  pessoa edita e apaga só os seus. O resto do histórico não pode ser
  alterado.
- O histórico começa em 07/10/2026: o que mudou antes disso não aparece.

### 2.22 Comercial (`/comercial`)

O funil de vendas, do lead ao cliente.

- **Cabeçalho:** "Funil comercial" e, na linha de baixo, o resumo: em
  aberto, mensal em potencial, ponderado pela chance, ganhos no mês e
  quantos pedem atenção (em vermelho). Os números completos ficam em
  Indicadores.
- **Alertas** (etiquetas no cartão e na lista): **Atrasado** (a previsão de
  fechamento passou), **Sem contato** (na etapa Lead há 2 dias ou mais) e
  **Parado** (sem nenhuma mudança há 7 dias ou mais), com os dias.
- **Filtros:** busca (negócio, empresa, contato, cliente, frente),
  responsável, origem, **Só com alerta** e **Pré-venda e saída**.
- **Quadro:** uma coluna por etapa (Lead, Em contato, Proposta enviada,
  Negociação, Ganho e Perdido; fechados dos últimos 30 dias), colunas de
  18rem que ocupam a altura da janela e rolam por dentro, sem a barra
  grossa (cabem uns 4 cartões por coluna). A pré-venda (Lead e Em contato) e a saída (Perdido) ficam
  recolhidas numa faixa estreita com a contagem e quantos pedem atenção:
  clicar abre a coluna, "Pré-venda e saída" abre ou recolhe todas, e a
  escolha fica guardada (cookie `boop_comercial_recolhidas`). Cartão
  compacto: título, empresa e contato, a marca (foto do cliente ou
  iniciais), a origem e o valor (o mensal, ou o pontual; "+" quando tem os
  dois), a frente, a chance, os alertas, o responsável, há quantos dias
  mudou e a previsão de fechamento. Arrastar muda a etapa (também para uma
  faixa recolhida); soltar em Perdido pede o motivo; soltar em Ganho abre o
  **Ganhar**. Movimento: as colunas e os cartões entram em cascata, o
  cartão sai inclinado ao arrastar e pousa voando no lugar novo com um anel
  azul, a coluna de destino "respira", a faixa que abre se desdobra e os
  números contam.
  **Lista:** todos, com filtro de situação, a etapa, a origem e os alertas.
- **Negócio:** título, empresa (lead novo) ou cliente da casa, contato
  (nome, e-mail, telefone), origem (indicação, Instagram, site, Google,
  LinkedIn, WhatsApp, prospecção ativa, evento, cliente da casa, outra), frente,
  **valor mensal** e **pontual**, prazo do contrato, etapa, chance de fechar
  (padrão da etapa), responsável, chegada, previsão de fechamento,
  observação, histórico e comentários.
- **Ganhar:** confirma o cliente (existente ou novo, com o contato do
  negócio), o começo, o dia do vencimento e a duração do contrato, a data
  da entrada pontual e o nome do projeto. Num clique o portal cria o
  cliente, o contrato no financeiro, a entrada e o projeto, e o negócio
  passa a apontar para eles.
- **Perder** pede o motivo (preço, escolheu outra agência, sem orçamento
  agora, parou de responder, adiou o projeto, fora do nosso perfil, ou um
  texto livre); **Reabrir** devolve ao funil.
- **Leads do link da bio** (deumboop.com.br/link, ou /jabez e /boop): quem
  preenche nome e WhatsApp antes de abrir a conversa vira um negócio na
  etapa Lead, com a frente escolhida, a origem pela `utm_source` (Instagram
  quando não há UTM), as UTMs em `deals.utm` e um resumo nas notas
  ("Veio pelo link da bio (instagram · bio · jabez). Perfil: …"). O
  responsável é quem cuida das indicações, que recebe o aviso no sino e no
  celular. O mesmo WhatsApp em 24 h não duplica o negócio.

### 2.23 Indicadores (`/indicadores`)

Todos os números da Boop num lugar, calculados dos dados do portal.

- **Período:** mês, trimestre ou ano, com setas; **comparar com** o período
  anterior ou o mesmo período do ano passado. Fica no endereço, então dá
  para salvar ou mandar o link. Período, comparação e áreas ficam juntos no
  painel de destaque do topo.
- **Áreas:** Visão geral, Financeiro (faturamento, MRR, clientes, ticket,
  MRR novo e perdido, custos, resultado, margens, a receber em atraso,
  inadimplência, saldo, caixa em meses, falta para a receita necessária),
  Comercial (leads, propostas, ganhos, taxa de ganho, conversão, MRR e valor
  vendidos, ticket de venda, ciclo, funil ponderado) e Operacional (tarefas
  concluídas, entregas no prazo, atrasadas, projetos ativos, atrasados e
  concluídos, revisões feitas, clientes em risco).
- Cada indicador mostra o valor, a variação (verde quando melhora, vermelho
  quando piora) e a linha dos últimos 12 meses. **Clicar** abre o detalhe:
  a fórmula, o gráfico de 12 meses, as linhas que formam o número e
  **Abrir os dados de origem**.
- Gráficos de cada área (faturamento e resultado por mês, MRR, receita por
  cliente, atrasados por idade, funil, origem dos leads, leads e ganhos,
  fechamentos previstos, tarefas por mês e por pessoa, projetos atrasados)
  e **Pede atenção**.
- Atalhos para o relatório e o Excel do mesmo período.

### 2.24 Metas (`/metas`)

- **Objetivos** com período (este mês, este trimestre, próximo trimestre,
  este ano ou datas livres), área, responsável e descrição. Filtro: Em
  andamento, Próximas, Encerradas, Todas.
- **Resultados-chave:** escolha um indicador do sistema (o progresso se
  atualiza sozinho; alguns aceitam recorte por cliente) ou um valor manual
  (ex.: NPS, atualizado à mão). Meta, base opcional e **sugestões**: manter
  o ritmo dos últimos 3 meses, +20%, e para o MRR a receita necessária.
- No topo, um resumo das metas em andamento: quantos resultados-chave,
  quantos no ritmo, quantos pedem atenção e quantos já foram atingidos.
- Cada resultado mostra o atual e a meta, a barra com a marca do
  **esperado para hoje**, a situação (No ritmo, Atenção, Atrasada,
  Atingida, Não atingida) e, nos financeiros, a previsão para o fim.
- Sem nenhum objetivo, a tela oferece **Começar pela meta de MRR da
  planilha** (R$ 5.000 de MRR).

### 2.25 Relatórios (`/relatorios`)

- Escolha o **período** (mês, trimestre ou ano), a **comparação**, o
  **recorte** (toda a Boop ou um cliente) e o que entra: indicadores, DRE,
  projeção e divisão do resultado, contratos e margem por cliente,
  lançamentos, comercial, operação, metas e Instagram (por cliente: posts
  publicados no período, visualizações, alcance médio, interações e o
  melhor post, pela última leitura de cada post).
- **Ver relatório:** uma página limpa para apresentar ou salvar em PDF
  (**Imprimir ou salvar em PDF** já ajusta para A4 deitado e sai sempre no
  tema claro, em papel branco, mesmo com o escuro ligado).
- **Baixar Excel:** uma aba por seção, com as fórmulas da planilha
  (margens, resultado, totais), as premissas editáveis (mudar a alíquota
  recalcula o DRE) e uma aba "Sobre" com o que cada número significa.

### 2.26 Conteúdo (`/conteudo`)

A Central de Conteúdo: a social media vê os posts de **todos os clientes
juntos**, sem entrar cliente por cliente.

- **Indicadores:** posts nesta semana (e quantos já foram publicados),
  **atrasados** (vermelho quando há algum), **aguardando cliente** e com
  **falta material**. Clicar leva à visão que mostra cada um.
- **Calendário** (mês ou semana, com setas e "Hoje"): cada post mostra a
  foto do perfil do cliente (ou, sem foto, a inicial numa cor que é sempre a
  mesma para aquele cliente), o ícone do formato, a etapa e um ponto
  vermelho (atrasado) ou laranja (falta material). No mês, até 3 posts por
  dia e "+N"; no celular, pontos por dia que abrem a lista. Na semana, o "+" do dia cria um post naquela data.
  Posts sem data ficam em "Sem data de publicação", abaixo.
- **Quadro:** Em produção, Revisão interna, Aguardando cliente, Aprovado,
  Programado e Publicado (este com os últimos 30 dias). Arrastar muda a
  etapa (no celular, mude a etapa dentro do post). Cada cartão mostra o
  cliente, o responsável, o formato, a data, os sinais e as frentes (C, D,
  V) com a cor da situação.
- **7 dias:** os atrasados, hoje, amanhã e os dias seguintes, com o que falta
  em cada frente ("Copy: A fazer · Design: Em revisão").
- **Feed** (`?ver=feed`, com um cliente filtrado; sem cliente, a tela pede
  para escolher um): o preview do perfil do Instagram do cliente. Como é o
  grid real, só o filtro de cliente vale aqui (os outros continuam valendo
  nas outras visões).
  - **Cabeçalho** como o do Instagram: foto, @, número de posts, nome e
    bio. **Editar perfil** troca a foto (salva na hora; a anterior é
    apagada) e o @ e a bio (até 150 caracteres, como no Instagram);
  - **grid de 3 colunas** em 3:4, o formato que o Instagram mostra hoje:
    os fixados primeiro, depois do mais recente para o mais antigo (sem
    data no fim). Entram os posts do Instagram, menos stories. Cada
    quadrado mostra a capa (sem capa, o título num fundo neutro), o ícone
    de carrossel ou vídeo no canto, o alfinete dos fixados e o ponto da
    etapa. Clicar abre o post;
  - **Todos os planejados** × **Só aprovados** (aprovados, programados e
    publicados);
  - **fixar e desafixar** (até 3 por cliente): no computador, pelo
    alfinete que aparece ao passar o mouse; no celular, em "Fixar no topo
    do feed", dentro do post.
- **Filtros** (ficam no endereço, então o link pode ser salvo ou mandado):
  clientes (vários), responsável (Todos, Meus ou uma pessoa), redes,
  formatos e etapas. "Limpar filtros" volta tudo.
- **Ideias** (`?ver=ideias`): o banco de ideias e referências dos
  clientes, como o do Notion. Só o filtro de cliente vale aqui.
  - **cartões** com o cliente, o título, as notas, o formato (se já tiver)
    e o link da referência (abre numa aba nova), a mais nova primeiro;
  - **Virar post** cria o post do cliente já preenchido: título e formato
    da ideia (sem formato, o botão pergunta qual), as notas e o link de
    referência em "Conteúdo/ideia", em produção, sem data e com quem
    converteu como responsável. O post abre em seguida para completar
    (data, frentes, textos) e a ideia passa para **No cronograma**;
  - **No cronograma:** as ideias que já viraram post, com a etapa e a data
    do post e **Ver post**. Se o post for excluído, a ideia volta para a
    lista de ideias;
  - **Nova ideia:** pelo botão ou pela busca geral (Ctrl/⌘ + K → "Nova
    ideia de conteúdo"). Com um só cliente filtrado, ele já vem escolhido;
  - **ideia (janela):** título, notas, cliente, formato ("Ainda não sei"
    vale) e link de referência (sem "https://", o portal completa).
    **Virar post** salva o que mudou antes de criar o post; excluir a
    ideia não apaga o post que nasceu dela.
- **Novo post:** pelo botão, pela busca geral (Ctrl/⌘ + K → "Novo post") ou
  pelo "+" de um dia. Com um só cliente filtrado, ele já vem escolhido.
- **Post (janela):**
  - título, cliente, projeto (os do cliente), formato, etapa, dia e horário
    de publicação, responsável, redes (pelo menos uma) e intenções;
  - **frentes:** a situação de copy, design e vídeo (Não precisa, A fazer,
    Em produção, Falta material, Em revisão, Em alteração, Finalizado). Num
    post novo, vídeo já vem "A fazer" em reels, vídeo e stories e "Não
    precisa" nos outros formatos;
  - **capa e feed:** a capa do post (aparece no feed; no carrossel é só da
    equipe, o cliente vê só os slides) e "Fixar no topo do feed". No
    carrossel, acima dos slides, a prévia "Como fica o carrossel": as imagens
    dos slides uma de cada vez, como o cliente vê. Imagens são reduzidas no navegador antes de enviar (lado maior
    1440 px, WebP ou JPEG) e ficam privadas: só abrem para quem está
    logado. Trocar ou tirar a capa e excluir o post apagam o arquivo
    antigo; uma imagem enviada num post fechado sem salvar também é
    apagada. Vídeo não sobe: continua no link do Drive;
  - **textos conforme o formato:** conteúdo/ideia e orientação de design
    (ou de vídeo) em todos; slides no carrossel (até 20, cada um com texto
    e imagem); roteiro em reels, vídeo e stories; legenda em reels,
    carrossel, vídeo, estático, foto e texto; e o link do Drive (com o
    botão para abrir). Trocar o formato não apaga o texto que ficou
    escondido;
  - **Tarefas das frentes:** as tarefas já ligadas ao post (clicar abre o
    painel da tarefa) e **Gerar tarefas**, que cria uma tarefa por frente
    que ainda falta ("Copy — título do post"), ligada ao post e ao cliente,
    com responsável (o do post, por padrão) e prazo antes da publicação:
    copy 5 dias antes, design e vídeo 3 dias antes, nunca antes de hoje.
    Vêm marcadas as frentes que ainda não têm tarefa. As tarefas aparecem em
    Tarefas, no Hoje e no Calendário como qualquer outra, e o painel delas
    tem "ver post";
  - **excluir** (com confirmação; as imagens são apagadas e as tarefas
    geradas continuam, sem o vínculo);
  - **lateral direita** com duas abas: **Cliente**, o chat do post (o mesmo
    fio do canal do cliente, só as mensagens deste post, com pedido de
    ajuste, virar tarefa e resolver; o número mostra os pendentes; um aviso
    lembra que o cliente lê essa conversa, inclusive o que foi escrito
    antes, e o campo só libera depois que ela carrega) e
    **Interno**, o histórico e os comentários da equipe. No celular, "Post"
    e "Conversa" viram abas no topo.
- **Regra importante:** atrasado é o post cujo dia de publicação já passou
  e que ainda não está programado nem publicado. Falta material é qualquer
  frente com essa situação.

### 2.27 Portal do cliente (`/portal`)

A área em que a pessoa de um cliente entra com a própria conta e vê só o
que é daquele cliente. Mesma lógica visual do admin: **menu lateral** com
Início, Calendário, Feed, Projetos, **Documentos**, **Financeiro**, **Comunicação**,
**Notificações** e **Indicar** (Comunicação e Notificações últimas com o contador de não lidas; no celular, o mesmo menu
recolhível, pelo botão no topo), a troca de cliente no topo do menu (para
quem acompanha mais de um) e, no rodapé, quem está logado, o **Tema**
(Claro, Escuro ou Sistema) e **Sair**. No
post e no projeto aberto, o topo mostra o "voltar".

- **O que o cliente vê:** os posts a partir de "Aguardando cliente"
  (aguardando, aprovado, programado e publicado) e os que voltaram para a
  equipe depois de ele escrever no post, como "Em ajuste". Nada interno:
  ideia, orientação de design, roteiro, frentes, responsável e link do
  Drive ficam de fora. Para o cliente, as etapas aparecem como Para
  aprovar, Em ajuste, Aprovado, Programado e Publicado.
- **Início (painel):** no topo, um painel de destaque com o cliente em
  pílula, a saudação com o nome de quem acessa (em serifada itálica), quantos
  itens esperam a aprovação, uma seta que leva a eles e três números grandes
  (esperando você, projetos em aberto e próximos posts, que levam aos
  quadros); depois, **Esperando você** (posts em "Para aprovar" e as
  etapas de projeto que pedem a aprovação); **Projetos** (os em aberto, até
  quatro, com a porcentagem concluída e "Ver todos"); **Últimas mensagens**
  (as cinco mais novas da conversa com a equipe; a de um post ou projeto
  abre o chat dele, a geral abre a Comunicação); e **Próximos posts** (aprovados e programados nos
  próximos 14 dias, até cinco, com o link para o Calendário). Os posts em
  ajuste continuam no Calendário e no Feed, com a situação "Em ajuste".
- **Calendário:** o mês, de segunda a domingo, com os posts em cada dia
  (ponto da situação e título); setas para mudar de mês e "Hoje". No
  celular, só os dias que têm post, em lista. Os sem data ficam abaixo.
- **Feed:** a prévia do Instagram como na Central de Conteúdo (foto, @,
  número de posts, bio e o grid na mesma ordem, fixados primeiro), só com os
  posts que o cliente vê. Stories não entram.
  O cartão **Instagram** (o mesmo da equipe) fica em cima no celular e, no
  computador, ao lado do feed, com a legenda dos pontos: a própria cliente
  conecta a conta pelo Instagram, sem passar a senha.
- **Post aberto:** a situação, o formato, as redes e a data; as imagens
  dos slides uma de cada vez (a capa só aparece se não houver slide com
  imagem; ela também é a miniatura nesse caso), a legenda e o texto dos slides. Em "Para
  aprovar", **Aprovar** (com comentário opcional; o post vai para
  Aprovado) e **Pedir ajuste** (com o que mudar, obrigatório; o post volta
  para a revisão interna e fica como Em ajuste). Em ajuste, o post é só
  leitura, com um aviso. Ao lado, a **conversa com a equipe**: o mesmo fio
  do canal "Alterações" do cliente, só deste post, que atualiza sozinho
  a cada 10 segundos; Enter envia e Shift+Enter quebra a linha. A aprovação
  e o pedido de ajuste entram no fio, marcados.
- **Projetos:** os projetos do cliente (menos os cancelados), cada um com
  a situação, o modelo, quanto já foi feito (todas as tarefas contam, como
  no admin), o prazo e a próxima etapa. O **projeto aberto** mostra o
  andamento e, ao lado, as **etapas** que a equipe marcou como "o cliente
  vê" (feita, próxima, em andamento ou a fazer, com a data, e as
  **entregas** da etapa: imagens em miniatura, PDFs e links, que abrem numa
  aba nova) e a **conversa
  do projeto**, no mesmo canal "Alterações" do cliente, marcada com o
  projeto. A etapa que a equipe concluiu e espera a aprovação aparece com
  **Aprovar** (comentário opcional) e **Pedir ajustes** (o que mudar,
  obrigatório); depois, "Aprovada por … em …" ou "Ajustes pedidos por …
  em …" com a nota. Antes de ser concluída, a etapa mostra "pede sua
  aprovação". Nada de descrição, responsável ou tarefa interna. Na equipe, a
  página do projeto de cliente mostra a mesma **Conversa com o cliente**
  (escrever, marcar pedido de ajuste, virar tarefa já com o projeto), e no
  canal "Alterações" a mensagem aparece com a etiqueta do projeto.
- **"O cliente vê" (equipe):** na tarefa de um projeto de cliente, a
  opção "Portal: o cliente vê esta etapa". Nos modelos (site, identidade
  visual, social media), as etapas com o cliente (briefing, aprovações,
  revisão final, publicação e entrega) já vêm marcadas; na cópia de outro
  projeto, a marca vem junto.
- **Acesso do cliente** (página do cliente, coluna da direita): quem do
  cliente entra no portal, com nome e e-mail. "Dar acesso" pede o nome e o
  e-mail e cria a conta ali mesmo, com uma senha provisória; a tela mostra
  a senha e "Copiar mensagem" (link, e-mail e senha, prontos para mandar no
  WhatsApp). Se o e-mail já tem conta de cliente, só libera este cliente, e
  a pessoa usa a senha que já tem. E-mail de alguém da equipe é recusado.
  "Nova senha" gera outra senha provisória para quem perdeu a sua. O "x"
  tira o acesso (com confirmação); dar acesso de novo com o mesmo e-mail
  devolve.
- **Instagram** (página do cliente, coluna da direita, e Feed do portal):
  "Conectar Instagram" leva ao login da Meta (com o Instagram ou o Facebook;
  a pessoa escolhe o portfólio empresarial e a conta, e autoriza leitura,
  publicação e métricas de uma vez) e volta com "Conectado como @fulano", a
  foto, quem conectou e a validade do acesso (normalmente sem prazo; se
  tiver, o cartão pede para reconectar nos últimos 10 dias). Conta pessoal
  não aparece na Meta: o cartão explica como resolver. Se a pessoa liberar
  várias contas, fica a do @ do cliente; sem o @ preenchido, o cartão pede
  para preencher ou liberar uma só. Permissão que faltou aparece em "Faltou
  autorizar". "Reconectar" troca a conta; "Desconectar" apaga o acesso
  guardado. Conectar preenche o @ do feed. Sem o app da Meta configurado, o
  cartão diz "Integração com o Instagram não configurada". As métricas dos
  posts estão em "Métricas do Instagram", abaixo.
- **Publicar automaticamente** (no post, admin; issue #89, PR 2/3): post do
  Instagram estático, foto, carrossel (as imagens dos slides, na ordem, de 2
  a 20) ou story com imagem, Aprovado ou Agendado, com dia e horário e com a
  conta do cliente conectada, sai sozinho no horário (o job roda a cada 5
  minutos). Ligar confere tudo antes (legenda até 2.200 caracteres, 30
  hashtags e 20 menções; imagem até 8 MB; no feed, proporção de 4:5 a
  1,91:1, ex.: 1080 × 1350) e diz o motivo se não der; converte as imagens
  para JPEG e leva o post para Agendado. O painel mostra "Agendado: …",
  "Publicando agora", "Publicado no Instagram" com o link, ou "Não publicou"
  com o motivo e "Tentar de novo". Falhou: tenta de novo sozinho, até 3
  vezes, e na última avisa a equipe no sino ("Instagram (cliente) não
  publicou …"). Salvar o post na fila com outra imagem, cliente ou horário
  atualiza a fila; se não der mais para publicar, a opção é desligada com o
  motivo. No quadro e no calendário, um aviãozinho marca o post que publica
  sozinho (vermelho quando não publicou). Reels e vídeo não publicam
  sozinhos: o app ainda não guarda vídeo.
- **Métricas do Instagram** (issue #89, PR 3/3): cada post publicado no
  Instagram (pelo app ou ligado à mão) tem os números lidos sozinhos 1 h,
  24 h, 3 dias, 7 dias e 30 dias depois da publicação (stories: 1 h, 12 h e
  23 h, antes de sumirem); depois para. Os números: visualizações, alcance,
  interações, curtidas, comentários, salvos e compartilhamentos; em stories,
  respostas e navegação; em reels, o tempo médio assistido. O Instagram pode
  levar até 48 h para consolidar.
  - **No post (admin), bloco "Desempenho":** os números da última leitura,
    quando foi lida, a evolução pelas leituras (+1 h → +30 dias), a próxima
    leitura e "Ver no Instagram". Post publicado sem a publicação ligada
    (reels, vídeo ou feito direto no Instagram) mostra **Ligar ao post do
    Instagram**: lista as publicações recentes da conta do cliente
    (miniatura, data e começo da legenda) para escolher uma; a data dela
    passa a ser a da publicação e o post entra na coleta. Stories não
    aparecem na lista (a Meta os lista em outro endpoint).
  - **No feed** (Conteúdo, cartão do cliente e portal): ao passar o mouse
    num post publicado, as visualizações; no celular, no post aberto.
  - **No cartão Conteúdo do cliente:** "Instagram nos últimos 30 dias":
    posts publicados, visualizações, alcance médio, interações e o post com
    melhor desempenho (abre o post).
  - **No portal:** o post publicado aberto mostra "Desempenho no
    Instagram" com os mesmos números e a evolução, sem nada interno.
- **Comunicação:** a conversa com a equipe da Boop, no canal "Alterações"
  do cliente: mensagens por dia, as seguidas da mesma pessoa juntas (as
  do cliente à direita; as da equipe à esquerda, com as iniciais e o nome;
  o mesmo vale no chat do post e do projeto),
  "Ver mensagens anteriores", o cartão do post ou do projeto de que a
  mensagem fala (abre o chat dele) e Enter envia. Atualiza sozinha a cada 5
  segundos e, com a conversa na tela, marca como lida (o contador do menu
  zera). As mensagens internas da equipe não aparecem. Canal arquivado pela
  equipe vira só leitura.
- **Documentos:** os arquivos que a equipe enviou para o cliente
  (contrato, briefing, marca, relatório, outro), separados por tipo, com
  nome, descrição, data e tamanho (no topo, as pílulas dos tipos levam a cada
  grupo); **Abrir** (PDF, imagem, vídeo e texto
  abrem no navegador) e **Baixar** (com o nome original). Só os que a
  equipe deixou visíveis; o do aviso "Novo documento" vem destacado.
- **Financeiro:** o selo **Em dia** ou **Pagamento em aberto** (quantas
  cobranças vencidas e o total); **Em aberto** (com "Venceu há 3 dias" e o
  vencimento), **Próximos vencimentos** (60 dias) e **Pagos nos últimos 12
  meses** (com a data do pagamento), cada um com a descrição e o valor. Só
  as receitas de cliente daquele cliente (os meses de contrato ainda não
  lançados entram pelo dia do vencimento; os pulados não), pela mesma conta
  do "Em atraso" da página do cliente. Nada interno: observações,
  categoria, taxa, custos, margem, projeto e outros clientes ficam de fora.
  Com atraso (e o aviso ligado para o cliente), um banner gentil no topo do
  Financeiro e do Início: "Consta um pagamento em aberto de R$ 3.500,00,
  vencido em 25/10. Se já pagou, desconsidere ou avise a gente pela
  Comunicação." No celular, fica em Mais.
- **Notificações:** os avisos da conta, do mais novo para o mais antigo
  (separados em Hoje, Ontem e Antes), com os não lidos marcados e **Marcar todas como lidas**: a equipe
  respondeu (num post, num projeto ou na Comunicação), post para aprovar,
  etapa para aprovar, etapa concluída, documento novo e pagamento em
  aberto (3 dias depois do vencimento sem registro, uma vez por cobrança). Abrir um aviso o
  marca como lido e leva ao item. O contador do menu chega na hora (Realtime).
- **Indicar:** o cliente indica alguém para a Boop (nome, empresa,
  WhatsApp ou e-mail, pelo menos um dos dois, e do que a pessoa precisa).
  A indicação vira um negócio no **Comercial**, na etapa Lead, com a origem
  "Indicação", o contato preenchido e, nas notas, quem indicou. O
  responsável é quem cuida das indicações (`profiles.receives_referrals`),
  que recebe o aviso no sino e no celular ("Danielle (Velmont) indicou
  Padaria"), abrindo o negócio; sem ninguém marcado, a equipe toda é
  avisada. Abaixo do formulário, as indicações já feitas pelo cliente e em
  que pé estão (Recebida, Em conversa, Virou cliente, Encerrada), sem
  valores nem notas. Até 20 por cliente por dia. No celular, fica em Mais.
- Cliente desativado some do portal de quem o acompanhava.

### 2.28 Claude (conector do Boop Admin)

Cada pessoa da equipe usa o Boop Admin de dentro do próprio Claude, com a
própria conta.

- **Painel Claude** (menu lateral, no rodapé, ícone de brilho): o endereço
  do conector (`…/api/mcp`) com **Copiar**, o passo a passo e **Abrir o
  Claude** (Configurações → Conectores).
- **Conectar:** no Claude, "Adicionar conector personalizado" com o nome
  Boop Admin e o endereço, sem preencher as configurações avançadas.
  "Conectar" abre o login do Boop Admin (se ainda não estiver logado) e a
  tela **Conectar o Claude ao Boop Admin**, com o que ele pode fazer,
  **Permitir** e **Cancelar**. Conta de cliente não conecta, e um
  aplicativo que não é o Claude só pode ser recusado. No plano Team ou
  Enterprise, quem é Owner adiciona o conector uma vez na organização.
- **O que o Claude faz** (tudo o que se faz na tela, com as mesmas regras):
  - busca geral (tarefas, projetos, clientes, posts, ideias, decisões,
    processos e reuniões);
  - **tarefas:** as da pessoa (ou de outra) por prazo, listar com filtros
    (pessoa, cliente, projeto, status, prazo, área, texto), ver com os
    comentários, criar, editar qualquer campo (inclusive "o cliente vê" e
    "precisa de aprovação"), concluir, comentar e excluir;
  - **projetos:** clientes e projetos com o progresso, ver as etapas e as
    aprovações, criar (com modelo, copiando outro projeto ou o checklist de
    um processo), editar, mudar status e excluir (com ou sem as tarefas);
  - **reuniões:** próximas e recentes, a pauta montada, abrir, agendar,
    assuntos e combinados (com responsável e prazo; combinado vira tarefa),
    resumo e transcrição, encerrar, cancelar e reabrir;
  - **decisões e agenda:** listar, registrar/criar, editar (revogar) e
    excluir;
  - **clientes:** ver a ficha (com a revisão do mês, tarefas e projetos),
    cadastrar, editar, ativar/desativar e a revisão mensal (saúde,
    checklist, notas, concluir e próximo passo, que vira tarefa);
  - **conteúdo:** a semana, ver/criar/editar posts (etapa, frentes,
    conteúdo, roteiro, slides, legenda, data e horário), tarefas das
    frentes, imagens de capa e de slide (link de upload e anexar), excluir
    post (com as imagens dele), o banco de ideias
    (listar, criar, editar, virar post, excluir) e o que está aguardando o
    cliente (posts e etapas de projeto);
  - **estratégia do mês:** ver do objetivo às peças com as pendências, criar e
    editar (textos, semanas, etapas com mini sucesso, modelos) e pôr, mudar ou
    tirar um post. Enviar para o cliente é só na tela;
  - **comunicações:** canais, ler a conversa, escrever (de cliente, interno
    ou conversa direta; no de cliente, também interna, como pedido de ajuste
    ou sobre um projeto), editar e apagar a própria mensagem, resolver
    pedido, mensagem vira tarefa, pedidos pendentes e registrar comunicação
    com o cliente;
  - **processos:** buscar, ler, criar (com modelo), editar os dados e o
    conteúdo (substituir ou acrescentar) e marcar como revisado;
  - **notificações:** listar e marcar como lidas;
  - **comercial:** o funil por etapa, ver, criar, mover de etapa, perder,
    reabrir, ganhar (liga ou cria o cliente, o contrato, a entrada e o
    projeto, como na tela) e excluir;
  - **financeiro** (para quem já vê o financeiro na tela): o mês
    (resultado e lançamentos com a situação), lançar, editar, marcar pago
    com a taxa do gateway, pular o mês de uma recorrência, excluir,
    recorrências (listar, criar, editar, excluir) e fechar ou reabrir o
    mês. Valores sempre em reais;
  - **metas:** objetivos e resultados-chave com o progresso, criar, editar
    (inclusive o valor de um resultado manual) e excluir.
  As respostas trazem os ids e os links das telas.
- **Excluir é em dois passos:** o Claude primeiro mostra o que seria apagado
  (e o que vai junto) e só apaga quando a pessoa confirma.
- **Texto do cliente:** mensagens do portal, pedidos de ajuste, notas de
  aprovação e avisos do portal chegam ao Claude marcados como escritos pelo
  cliente; ele não age por um pedido escrito ali sem a pessoa confirmar.
- **Limites:** vê e faz só o que a pessoa vê e faz; não exclui cliente
  nem arquivo, não sobe vídeo nos posts, não mexe nos parâmetros do
  financeiro nem no acesso ao portal. Para desconectar, remove o conector
  no Claude.

### 2.29 Notificações (sino no topo)

O sino fica no canto superior direito de todas as telas da equipe, ao lado
de **Buscar…**. O contador (até "99+") mostra os avisos não lidos.

- **O que avisa:** mensagem nova num canal interno ou numa conversa direta
  de que a pessoa participa; mensagem de um cliente pelo portal (para a
  equipe toda); cliente que aprovou um post ou pediu ajuste (equipe toda); e
  tarefa atribuída à pessoa. Quem escreveu ou atribuiu não recebe. Várias
  tarefas de uma vez (modelo de projeto, checklist, frentes do post) viram
  um aviso só ("atribuiu 12 tarefas a você em Site Velmont"). Mensagem da
  equipe no canal do cliente não avisa (já conta nas não lidas de
  Comunicações). Receita de cliente vencida e não marcada como recebida
  avisa a equipe toda no dia seguinte e 7 dias depois do vencimento
  (2.20).
- **A lista:** os 30 avisos mais recentes, com quem fez, do que se trata, o
  trecho da mensagem e quando. Os não lidos têm o ponto azul. Clicar abre o
  canal, o post, a tarefa ou o projeto e marca o aviso como lido.
  **Marcar todas como lidas** zera o contador. Ler um canal em
  Comunicações também marca como lidos os avisos das mensagens vistas.
- **Atualização:** na hora. O aviso aparece em cerca de 1 segundo, também
  com a aba em segundo plano. Se a conexão em tempo real cair, o sino volta
  a perguntar ao servidor a cada 10 segundos até ela voltar (e confere a
  cada minuto mesmo com ela no ar).
- **Som:** aviso novo toca dois toques curtos. Os navegadores só deixam
  tocar som depois do primeiro clique (ou tecla) na página; antes disso, o
  aviso chega calado.
- **Aviso do navegador:** com a aba em segundo plano, o aviso aparece no
  canto da tela (até 3 de uma vez); clicar nele volta para o app no lugar
  certo. Ao ligar, o navegador pede a permissão; se ela foi bloqueada, é
  preciso liberar nas configurações do site.
- **Ligar e desligar:** **Som** e **Aviso do navegador**, no rodapé da
  lista, valem para aquele navegador (o som começa ligado; o aviso, desligado).
  No celular só aparece o som; para receber com o app fechado, veja
  Notificações no celular, abaixo.
- Com o app aberto em várias abas, só uma toca o som e mostra o aviso.
- Avisos com mais de 90 dias somem sozinhos. O cliente do portal não usa o
  sino: tem os próprios avisos, em Notificações no menu do portal (2.27).

**Notificações no celular (app instalável).** O Boop Admin e o portal viram
um app na tela de início do celular (ícone da Boop, abre sem a barra do
navegador; a equipe cai em Hoje e o cliente no portal). Em **Minha conta →
Notificações no celular**, cada pessoa (equipe ou cliente) ativa os avisos
naquele aparelho e passa a receber os mesmos avisos do sino (ou de
Notificações, no portal) mesmo com o app fechado; tocar abre o lugar certo.
No iPhone, o push só funciona com o app instalado (Safari → Compartilhar →
Adicionar à Tela de Início, iOS 16.4 ou mais novo); a própria tela explica.
No Android, o Chrome oferece **Instalar o app**. Sair da conta desliga os
avisos daquele aparelho. Aviso novo que o banco passar a gravar no sino vai
para o celular sozinho. O ícone do app mostra quantos avisos estão sem ler
(no iPhone, o número; no Android, um ponto) e zera quando a pessoa lê tudo.
Logo depois de entrar pelo navegador do celular, sobe um passo a passo
animado de instalar (Android: ⋮ → Instalar e criar atalho → Instalar; iPhone:
⋯ → Compartilhar → Adicionar à Tela de Início). Aberta pelo ícone, a Boop
pede para ativar os avisos. "Agora não" não mostra de novo aquela etapa
naquele aparelho, e tudo continua em Minha conta. No computador, não aparece.

### 2.30 Onboarding (`/onboarding`) e Ongoing (`/ongoing`)

Duas telas para saber o que fazer com cada cliente. No alto, escolha um cliente
ou veja todos.

- **Onboarding, do contrato ao 1º post, em 5 passos:**
  1. **Entrada:** contrato assinado, 1ª fatura paga e portal liberado.
  2. **Briefing:** o cliente responde (por áudio, se quiser), manda acessos e
     materiais, conecta o Instagram e conversa 1 hora com vocês.
  3. **Persona e voz:** o estudo 360 (feito fora do app; aqui é só marcar), a
     persona, a voz com a skill no Claude e a bio arrumada.
  4. **Estratégia:** a do 1º mês, montada e aprovada na aba Estratégia.
  5. **Primeiro mês:** posts produzidos, aprovados e programados.
- **Ongoing, todo mês, em 4 passos:** fechar o mês anterior (dia 3), a
  estratégia do seguinte aprovada (dia 7), os posts produzidos e aprovados (dia
  15) e tudo programado (dia 18). No fim do trimestre entra mais um: rever a
  persona e a voz com o cliente.
- **Todos os clientes:** uma linha para cada um, com o passo, a tarefa atual,
  com quem está (Boop ou cliente) e o prazo ou o atraso em vermelho. O que pede
  ação vem primeiro. Embaixo, os clientes que ainda não começaram.
- **Um cliente:** os passos empilhados, com o atual aberto. Toque no círculo
  para marcar (de novo, para desmarcar), **Pular** no que não vale para ele e
  **Abrir** para ir ao lugar certo, já no cliente. As que a fase depende
  (contrato, fatura, estratégia aprovada, 1º post, mês programado) não pulam.
- **Marca sozinho:** 1ª fatura paga, portal liberado, briefing liberado e
  enviado, conversa feita, Instagram conectado, estratégia enviada e aprovada,
  1º post no ar e a revisão do mês anterior. Terminou o passo, abre o próximo;
  terminou o onboarding, o cliente passa para o Ongoing.
- **Cliente novo:** ganhar o negócio no Comercial já começa o onboarding. Fora
  isso, "Começar com um cliente" pergunta só se ele está entrando agora ou se
  já posta com vocês (vai direto para o Ongoing).
- **Tráfego pago** tem os seus passos (Preparar, Criativos e No ar) e aparece
  como outra linha do mesmo cliente.
- **Renovação:** 30 dias antes do fim do contrato aparece "Iniciar renovação";
  depois, "Renovou" ou "Não vai renovar". No menu: fim do contrato e encerrar.
- **Na ficha do cliente:** a mesma linha no topo; tocar leva aos passos.
- **Avisos no sino:** tarefa além do prazo, acessos e materiais sem chegar em 3
  dias úteis e 30 dias antes do fim do contrato.

### 2.31 Studio (`/studio`)

- **Gerar vídeos dos clientes** pela Higgsfield, no trilho com o ícone de
  claquete. Escolha o cliente (vira a pasta no Drive) e uma das abas:
  - **Criar vídeo:** escolha o modelo (Seedance 2.5 até 30 s, Seedance 2.0
    em 4K, Kling 3.0 Pro com quadro inicial e final, Wan 2.7), envie
    imagens, vídeos ou áudios de referência e cite cada um no prompt com
    `@img1`, `@vid1`, `@aud1` (clique na etiqueta para inserir).
  - **Editar:** edite ou estenda um vídeo (envie um MP4 ou use "Editar" ou
    "Estender" num vídeo da galeria).
  - **Efeitos:** movimentos prontos (Queda flutuante, Órbita 360°, Produto
    em destaque, Entrada de impacto, Dolly zoom) com a foto da pessoa
    (obrigatória), do lugar e de até 3 produtos.
- Ajuste duração, formato, resolução e som (só o que o modelo aceita), gere
  de 1 a 4 de uma vez e veja o custo estimado no botão **Gerar**.
- **Galeria:** cada vídeo com o status (na fila, gerando, pronto, falhou),
  o cliente e o modelo. Prontos tocam na tela, vão sozinhos para o **Google
  Drive** ("Boop Studio/<cliente>") e têm **Gerar de novo**, **Editar**,
  **Estender**, **Baixar** e **Apagar** (o arquivo no Drive fica).
- Sem a chave da Higgsfield na Vercel, a tela avisa e o botão fica desligado;
  sem o Drive configurado, os vídeos ficam só na galeria (o link da
  Higgsfield vale 7 dias).

### 2.32 Estratégia do mês (`/estrategia` e `/portal/estrategia`)

- **Visão geral:** todos os clientes no mês, com a situação, quantos posts e
  quantas etapas estão sem post.
- **Canvas de um cliente:** em cascata, do objetivo (com o público e o que vamos
  medir) às três etapas (Descobrir, Confiar e Chamar; o nome pode mudar), cada
  uma com o seu **mini sucesso** (o sinal de que ela funcionou), aos **modelos**
  (React, tela dividida, podcast…) e às peças de cada modelo, com o motivo
  inteiro, formato, semana, data e situação. Arrasta com o mouse, tem zoom e o
  botão "Ver tudo"; no celular, vira uma coluna.
- **Formato por etapa** (só a equipe vê): embaixo de cada etapa, o formato que
  costuma render mais nela e o número para olhar. Reels em Descobrir (chega em
  quem não segue), carrossel ou estático em Confiar (salvam e comentam) e
  Stories ou estático em Chamar (respondem). Post novo já vem com o formato da
  etapa, e a tela avisa, sem impedir, quando o formato rende mais em outra. É
  referência de mercado, ainda não o número do cliente.
- **Faixa de semanas e modelos:** em cima do quadro, a ideia de cada semana e
  os modelos do mês, com quantos posts cada um tem. Tocar numa semana ou num
  modelo acende só as peças dele; "Mostrar tudo" volta.
- **Editar:** tocar numa parte abre os textos; tocar num post muda a etapa, a
  semana, o modelo e o "por que este post existe". "Post em…" usa um post que já existe ou
  cria um novo.
- **Pendências:** o topo conta o que falta (texto em branco, etapa sem post, post
  do mês sem etapa, post sem motivo, semana sem post e, para quem usa modelos,
  post sem modelo e modelo sem peça). Tocar numa leva até ela no quadro.
- **Aprovação:** só texto em branco impede de enviar; com outras pendências, a
  tela lista o que falta e pede uma confirmação. Só o cliente aprova, pelo portal;
  fica registrado quem e quando. Mudar o objetivo, o público ou a ideia de uma
  semana depois do ok volta para aprovação (a tela avisa antes de salvar).
  Aprovar a estratégia não aprova os posts.
- **No portal:** o mesmo canvas. Enquanto espera resposta, o cliente comenta em
  qualquer parte ou post e envia tudo num pedido de ajuste, ou aprova. Também
  abre os meses anteriores.

## 3. Regras: como os números são calculados

O fuso é o de São Paulo e a semana vai de segunda a domingo.

| Termo | Regra |
| --- | --- |
| Atrasada | aberta, com prazo antes de hoje |
| Hoje | aberta, com prazo hoje |
| Esta semana | aberta, com prazo depois de hoje e até domingo |
| Depois | prazo depois deste domingo |
| Sem prazo | tarefa sem data |
| Concluída na semana | concluída entre a segunda e o domingo da semana atual |
| Progresso da semana | das tarefas com prazo nesta semana, quantas estão concluídas |
| Progresso do projeto | das tarefas ligadas ao projeto, quantas estão concluídas (equipe toda) |
| Próxima entrega | o prazo mais próximo, de hoje em diante, entre as tarefas abertas do projeto (as vencidas contam como atrasadas) |
| Em foco | projetos fixados e abertos (planejado, em andamento ou pausado); em andamento primeiro, depois o prazo mais próximo |
| Prazo do projeto | "Faltam N dias" (laranja a 7 dias ou menos), "Termina hoje", "Prazo passou há N dias" (vermelho) |
| Pedido em aberto | comunicação do tipo Pedido que ainda não virou tarefa |
| Mês de um lançamento | o mês do vencimento |
| Em atraso (financeiro) | venceu antes de hoje, sem data de recebimento/pagamento e não pulado; recorrências contam até 12 meses para trás |
| Previsto do mês | tudo o que vence no mês, menos os meses pulados |
| Receita bruta (faturamento) | receitas de cliente + outras receitas, pela data em que entraram; no mês atual e nos futuros, também o que vence. Aporte de sócio não conta |
| Resultado (DRE) | receita bruta − imposto (alíquota × receita) − taxas do gateway − custos diretos (= margem de contribuição) − custos fixos − outras despesas. DAS pago, pró-labore, aportes e reinvestimentos ficam fora |
| Situação do mês no DRE | Fechado (conferido com o extrato), Realizado (mês passado), Parcial (mês atual: realizado + o que ainda vence), Previsto (futuro: contratos, custos fixos e o que já está lançado) |
| Taxas no DRE | as lançadas; no previsto, a taxa média do gateway dos últimos 12 meses |
| MRR | soma das receitas de cliente que se repetem e valem no mês (mensalidade = MRR do cliente) |
| Margem por cliente | MRR − imposto − taxa média − custos diretos recorrentes do cliente |
| Saldo em conta | saldo inicial + tudo o que entrou − tudo o que saiu (com as taxas), desde o primeiro mês do controle |
| Caixa mínimo | meses de custo fixo (Parâmetros) × custos fixos do mês |
| Divisão do resultado | negativo: nada é dividido e sai do caixa; caixa abaixo do mínimo: tudo para o caixa; depois: caixa %, reinvestimento % e o resto em pró-labore, igual entre os sócios |
| Receita necessária | (sócios × alvo de pró-labore ÷ % do pró-labore + custos fixos) ÷ (1 − imposto − taxa − custo direto %) |
| A receber em atraso | receitas vencidas e não recebidas; por idade: até 30, 31–60, 61–90 e mais de 90 dias |
| Inadimplência | do que venceu no período, quanto segue sem pagamento hoje |
| Fechamento | só meses que já acabaram, em ordem; trava valor, taxa, data de pagamento, categoria e exclusão dos pagos naquele mês |
| Valor do negócio | pontual + mensal × meses do contrato (sem prazo: 12) |
| Chance padrão por etapa | Lead 10%, Contato 20%, Proposta 40%, Negociação 60% |
| Valor ponderado | valor do negócio × chance de fechar |
| Taxa de ganho | ganhos ÷ (ganhos + perdidos) fechados no período |
| Conversão de leads | dos leads que chegaram no período, quantos já foram ganhos |
| Ciclo de venda | média de dias entre a chegada do lead e o ganho |
| Funil | negócios que chegaram no período, contados pela etapa mais longe que alcançaram (um perdido na proposta conta como proposta) |
| Período dos indicadores | mês, trimestre ou ano; o período em andamento soma o realizado e o que vence até o fim dele |
| Variação | em relação ao período anterior ou ao mesmo período do ano passado; verde quando melhora, vermelho quando piora (em custos e atrasos, cair é melhorar) |
| Progresso de um resultado-chave | (atual − base) ÷ (meta − base); base padrão: zero para somas no período, o valor do começo do período para saldos e proporções |
| Situação da meta | comparada ao esperado (fração do período que passou): No ritmo até 10 pontos abaixo, Atenção até 30, Atrasada além disso; Atingida ao chegar a 100% |
| Fee mensal do cliente | soma das receitas que se repetem e estão ativas no mês |
| Recorrência no dia 31 | vence no último dia dos meses mais curtos |
| Histórico | mudanças da mesma pessoa no mesmo item se juntam: até 2 minutos depois de criar entram na criação; edições com menos de 10 minutos entre si viram uma linha |
| Minhas | tarefas em que a pessoa logada é uma das responsáveis |
| "Todos" | tarefa com as três pessoas como responsáveis |
| Pauta da weekly: atrasadas | abertas, com prazo antes de hoje |
| Pauta da weekly: até domingo | abertas, com prazo de hoje até o domingo da semana da reunião |
| Pauta da weekly: concluídas | concluídas desde a reunião anterior (ou nos 7 dias antes) |
| Pauta com cliente | tarefas daquele cliente; "próximas" cobre pelo menos duas semanas |
| Combinado em aberto | se virou tarefa, a tarefa não está concluída; senão, não foi marcado como cumprido |
| Processo para revisar | status "Revisar", ou "Em vigor" com a revisão vencida (última revisão + período) |
| Revisão do cliente (situação) | uma por mês por cliente ativo com revisão mensal; vence no dia escolhido no cadastro (padrão 10). Feita = concluída; Em andamento = começada; "Até dd/mm" = não começada e no prazo; Atrasada = não concluída depois do vencimento |
| Saúde do cliente | a da revisão mais recente que tem saúde marcada; sem nenhuma, "Sem avaliação" |
| Versão de um processo | guardada a cada 30 minutos de edição da mesma pessoa, sempre que outra pessoa edita e sempre que uma versão é restaurada |
| Ordem das listas | prazo mais próximo primeiro; no empate, prioridade alta primeiro e depois a mais antiga |

## 4. Dados e o que dá para editar

| Cadastro | O que tem hoje | Pela interface | Só pelo Supabase |
| --- | --- | --- | --- |
| Pessoas | Jabez, Renatha e Léo | — | criar conta, nome, papel, foto |
| Senhas | temporárias | — | trocar |
| Clientes | Hertmann, Velmont, Hapuck Scents, Boop | criar, editar (responsável, frentes, contato, revisão), desativar, excluir | — |
| Revisões de clientes | uma por cliente e mês | tudo | — |
| Projetos | Estruturação da Boop até 31/10 (o antigo plano, em foco) e os que a equipe criar | tudo (criar com modelo, editar, foco, status, excluir) | — |
| Modelos de projeto | site, identidade visual, social media, tráfego pago, plano interno | usar | criar ou mudar um modelo (código: `src/features/projects/templates.ts`) |
| Tarefas | as 25 do antigo plano e as criadas depois | criar, editar, concluir, excluir | — |
| Visões salvas | as que a equipe criar | criar, atualizar, renomear, excluir | — |
| Decisões | as que a equipe registrar | tudo (inclusive revogar) | — |
| Comunicações | as que a equipe registrar | tudo (inclusive virar tarefa) | — |
| Canais e mensagens | um canal por cliente (criado sozinho) e os da equipe | escrever, editar e apagar as próprias, virar tarefa, resolver, criar canais e conversas, arquivar | — |
| Financeiro | lançamentos e recorrências que a equipe registrar | tudo | — |
| Parâmetros do financeiro | os da planilha (alíquota 6% a confirmar, caixa mínimo de 3 meses, 20% caixa, 10% reinvestimento, 3 sócios, alvo de R$ 5.000) | editar em Financeiro → Parâmetros | — |
| Fechamentos | os meses que a equipe fechar | fechar e reabrir o último | — |
| Negócios | os que a equipe registrar | tudo (inclusive ganhar e perder) | — |
| Posts (Central de Conteúdo) | os que a equipe planejar | tudo (inclusive gerar as tarefas das frentes) | — |
| Ideias de conteúdo | as que a equipe guardar | tudo (inclusive virar post) | — |
| Metas | os objetivos e resultados-chave que a equipe criar | tudo | — |
| Indicadores | calculados dos dados (nada é digitado) | — | criar um indicador novo (código: `src/features/metrics/catalog.ts`) |
| Histórico | gravado pelo banco desde 07/10/2026 | comentar, editar e apagar os próprios comentários | — |
| Eventos | a reunião semanal | criar, editar, excluir | — |
| Reuniões | registros, assuntos, combinados, resumo e transcrição | tudo | — |
| Processos | documentos, versões e imagens | tudo (versões: ver e restaurar) | — |
| Modelos de documento | os gerais e os seis do cliente (social media) | usar | criar ou mudar um modelo (código: `src/features/docs/templates.ts`) |

Áreas (Comercial, Financeiro, Operação, Marca, Tecnologia, Clientes), status
(A fazer, Fazendo, Feito) e prioridades (Alta, Normal, Baixa) são fixos. Para
mudá-los é preciso alterar o código e o banco.

## 5. Atalhos

| Atalho | O que faz |
| --- | --- |
| Ctrl/⌘ + K | busca geral, em qualquer tela (no editor de processos, cria link) |
| ↑ ↓ e Enter (na busca) | escolhe e abre o resultado |
| N | nova tarefa, em qualquer tela |
| Ctrl/⌘ + Enter | salva a nova tarefa, o novo projeto ou envia o comentário |
| Ctrl/⌘ + B | recolhe ou abre o menu lateral |
| Enter no título (detalhes) | salva o título |
| / (no editor de processos) | menu de blocos: título, lista, checklist, tabela, imagem… |
| Ctrl/⌘ + S (no editor de processos) | salva na hora |

Links de Tarefas com filtros e modo, do Conteúdo com filtros e visão, do
Calendário em uma semana ou mês específicos, do Financeiro (mês, DRE, lançamentos filtrados) e dos
Indicadores num período podem ser salvos nos favoritos (ou, em Tarefas,
como visão salva).

## 6. Infraestrutura e segurança (resumo)

- **App:** Vercel, projeto `boop-admin`, com servidor em São Paulo. Cada push
  na `main` publica automaticamente.
- **Banco e login:** Supabase, projeto `boop-admin`, em São Paulo, no plano
  gratuito.
- **Segurança:**
  - só quem tem perfil de equipe vê ou altera dados (regras no próprio banco);
  - o cadastro público está desligado;
  - o app não usa chave secreta.

## 7. Limitações conhecidas

- Não há tela para trocar a senha nem "Esqueci minha senha", e o envio de
  e-mails do Supabase não está configurado.
- Pessoas só podem ser cadastradas pelo banco (clientes e projetos já têm
  cadastro no portal).
- Tarefas abre em "Todas", enquanto Hoje abre em "Minhas" (uma visão salva
  "Minhas" resolve com um clique).
- Modelos de projeto só mudam pelo código (2.16).
- Quadro: no celular, arrastar pode não funcionar em todos os aparelhos; o
  status também muda pelo painel da tarefa.
- Comentários não têm menção (@pessoa) nem aviso para quem foi citado.
  Decisões ainda não têm comentários na interface (o banco já aceita).
- Financeiro: não emite nota fiscal nem concilia sozinho com o banco (o
  fechamento compara o saldo do extrato informado à mão). O DRE é no regime
  de caixa, como a planilha (não por competência). Valores sempre em reais.
- O financeiro começa no primeiro mês do controle (Parâmetros); os meses da
  planilha só aparecem no portal se forem lançados ou importados.
- Indicadores novos só pelo código (o catálogo é fixo); metas manuais são
  atualizadas à mão.
- O Excel não leva gráficos (os números e as fórmulas, sim); os gráficos
  estão no relatório para apresentar.
- Visões salvas só existem na tela Tarefas.
- Não há atualização em tempo real (2.15), fora o sino (2.29), que avisa na
  hora. A conversa aberta pergunta ao servidor a cada 4 segundos; as não
  lidas da barra lateral, a cada 30.
- Canais: sem menção (@pessoa) e sem anexos. O aviso fora da aba (2.29) só
  vem com o app aberto em alguma aba do navegador; push no celular e e-mail
  ficam para depois. A busca
  do canal procura nas mensagens carregadas (as mais recentes e as de "Ver
  mensagens anteriores"); mensagens não entram na busca geral.
- A recorrência é só semanal e sempre da série inteira: não dá para pular uma
  segunda de feriado.
- Na visão Mês, clicar no dia não cria evento.
- Eventos não têm participantes, link de reunião nem local.
- A busca geral não procura em eventos do Calendário que não são reuniões nem
  no cadastro dos clientes além do nome (contato e observações ficam de fora).
- Processos: duas pessoas não editam juntas em tempo real (como no Google
  Docs); quem salva por último decide, com o aviso de conflito. Comentários e
  menções nos documentos ainda não existem.
- A tarefa tem só a data do prazo, sem horário.
- Não há lembretes nem avisos (e-mail ou WhatsApp).
- O histórico de alterações começa em 07/10/2026 e não cobre eventos do
  Calendário, reuniões, processos (que têm versões próprias) nem clientes.
- **Volume:** cada tela carrega todas as tarefas de uma vez, e o Supabase
  devolve no máximo 1.000 linhas por consulta. Antes de chegar a 1.000
  tarefas, será preciso arquivar ou paginar.
- **Conteúdo:** as telas trazem os posts não publicados, os sem data e os
  publicados nos últimos 6 meses; o calendário não mostra publicados mais
  antigos (o post ainda abre pelo link). Os filtros do Conteúdo ficam no
  endereço, mas ainda não viram "visão salva" do menu (as visões salvas são
  da tela Tarefas). O feed mostra o que a tela carregou (publicados dos
  últimos 6 meses) e não puxa nada do Instagram: o @, a bio e a foto são
  copiados à mão. Vídeos não sobem para o app (ficam no link do Drive).
  As ideias não têm histórico de alterações (o post criado a partir delas
  tem). A busca geral procura nos 1.000 posts editados por último.
- **Plano gratuito do Supabase:**
  - o projeto é pausado depois de 7 dias com pouco uso. Para evitar isso,
    um cron da Vercel visita o banco duas vezes por dia (`/api/keepalive`);
  - não há restauração para um ponto no tempo.
- Os testes automáticos usados na entrega não estão no repositório.

## 8. Ideias de otimização

O esforço é P (pequeno, um ajuste pontual), M (médio, um fluxo ou uma tela
nova) ou G (grande, mexe no banco e em várias telas). As ideias marcadas com ★
são uma sugestão para começar.

### Rápidas (P)

| # | Ideia | Por quê |
| --- | --- | --- |
| 1 ★ | Tarefas abrir em "Minhas" (ou lembrar a última escolha) | ficar igual à Hoje; cada um vê primeiro o que é seu |
| 2 | ~~"Nova tarefa" já ligada ao plano atual~~ | feito: o plano virou projeto; a tarefa criada no projeto (ou com o filtro de projeto) já vem ligada |
| 3 ★ | Tela "Trocar senha" no menu do usuário | tirar as senhas temporárias sem depender do banco |
| 4 | Criar evento clicando no dia, na visão Mês | menos cliques |
| 5 | ~~Busca por título em Tarefas~~ | feito: a busca geral (Ctrl/⌘ + K) acha tarefas pelo título e pela descrição |
| 6 | ~~Editar decisões~~ | feito: as decisões viraram combinados das Reuniões, editáveis |
| 7 | Definir o término da reunião semanal | já dá para fazer hoje: Calendário → a reunião → Editar |
| 8 | Ativar a proteção contra senhas vazadas no Supabase | aviso do verificador de segurança (confirmar se o plano gratuito permite) |

### Médias (M)

| # | Ideia | Por quê |
| --- | --- | --- |
| 9 | ~~Cadastro de planos dentro do portal~~ | feito: Projetos (o próximo ciclo é um projeto interno com o modelo "Plano interno") |
| 10 | Atualização em tempo real | ver o que os sócios mudam sem recarregar |
| 11 | Pular uma ocorrência da recorrência; outras frequências | feriados, reuniões mensais |
| 12 | Participantes e link de reunião (Meet) nos eventos | o evento vira convite útil |
| 13 | Instalar como app no celular (ícone na tela inicial) | abrir como um aplicativo |
| 14 | "Esqueci minha senha" | precisa configurar o envio de e-mail no Supabase |
| 15 | Testes automáticos no repositório, rodando a cada push | evita quebrar o que já funciona |

### Maiores (G)

| # | Ideia | Por quê |
| --- | --- | --- |
| 16 | Lembretes de prazo (e-mail ou WhatsApp) | ninguém depende de abrir o portal para lembrar |
| 17 | ~~Histórico de alterações por tarefa~~ | feito: Atividade na tarefa e no projeto (2.21) |
| 18 | Relatório de fechamento do projeto | revisão de 26/10: o que foi feito e os atrasos por pessoa e área |
| 21 ★ | Menções nos comentários (@Léo) com aviso | o comentário chega a quem precisa agir |
| 22 | ~~Financeiro por cliente ao longo do ano (receita e margem)~~ | feito: margem por cliente (Contratos e custos), recorte por cliente nos relatórios e indicadores |
| 23 | ~~Exportar o financeiro do mês para a contabilidade~~ | feito: Excel por período, com lançamentos, DRE e premissas |
| 24 | Importar a planilha "Financeiro - Boop" (setembro e outubro) | histórico completo no DRE e nos indicadores desde o começo |
| 25 | Integração com o Asaas (recebimentos e taxas automáticos) | sem baixa manual; a taxa entra sozinha |
| 26 | Aviso semanal por e-mail com os indicadores e as metas | a gestão chega sem abrir o portal |
| 19 | Arquivamento ou paginação de tarefas antigas | manter o portal rápido e abaixo do limite de 1.000 linhas |
| 20 | ~~Tema escuro~~ | feito: Claro, Escuro ou Sistema no menu da pessoa (admin e portal) |

## 9. Onde mexer (mapa do código)

| Assunto | Arquivos |
| --- | --- |
| Tela Hoje (indicadores, quadros de reunião, combinados e processos) | `src/features/today/` (`dashboard-cards.tsx`), `src/app/(app)/hoje/page.tsx` |
| Busca geral (Ctrl/⌘ + K) | `src/features/search/` (`actions.ts` busca, `command-palette.tsx` janela), `src/hooks/use-url-trigger.ts` (`?novo=`) |
| Tarefas (lista, tabela, quadro, filtros, linha) | `src/features/tasks/tasks-view.tsx`, `task-table.tsx`, `task-board.tsx`, `filters.ts`, `task-row.tsx` |
| Visões salvas | `src/features/views/` |
| Projetos (lista, página, modelos, progresso) | `src/features/projects/` (`templates.ts` modelos, `logic.ts` regras), `src/app/(app)/projetos/` |
| Histórico e comentários | `src/features/activity/` (`logic.ts` frases), triggers em `supabase/migrations/20261007144504_activity.sql` |
| Decisões | `src/features/decisions/`, `src/app/(app)/decisoes/` |
| Notificações (sino, som, aviso do navegador) | `src/features/notifications/` (`logic.ts` frases, `browser.ts` som e aviso, `notification-bell.tsx`, `realtime.ts` avisos na hora), triggers em `supabase/migrations/20261009163255_notifications.sql` |
| Comunicações (canais, mensagens, chat do post, não lidas) | `src/features/channels/` (`logic.ts` regras, `use-thread.ts` atualização, `actions.ts`), `src/app/(app)/comunicacoes/`; registros de contato em `src/features/communications/` |
| Financeiro (meses, recorrências, atrasados, categorias) | `src/features/finance/` (`logic.ts` regras, `money.ts` valores), `src/app/(app)/financeiro/` |
| Gestão financeira (DRE, MRR, projeção, divisão, receita necessária, fechamento) | `src/features/finance/management.ts`; abas em `src/features/finance/*-view.tsx` |
| Comercial (funil, negócios, ganhar) | `src/features/deals/` (`logic.ts` regras), função `win_deal` em `supabase/migrations/20261007212513_win_deal.sql` |
| Central de Conteúdo (calendário, quadro, 7 dias, post, tarefas das frentes) | `src/features/content/` (`logic.ts` regras, `filters.ts` URL, `post-dialog.tsx` post), `src/app/(app)/conteudo/` |
| Feed e imagens do conteúdo (preview, capa, slides, foto do cliente) | `src/features/content/content-feed.tsx`, `image-upload.ts` (redução e envio), `storage.ts` (limpeza), `src/app/api/conteudo/` |
| Indicadores (catálogo, períodos, painéis) | `src/features/metrics/` (`catalog.ts` cada KPI e sua fórmula) |
| Metas (OKRs) | `src/features/goals/` (`logic.ts` progresso e sugestões) |
| Relatório e Excel | `src/features/reports/`, `src/lib/xlsx.ts`, `src/app/api/relatorios/excel/route.ts`, `src/app/relatorio/` |
| Gráficos | `src/components/charts/`, `src/components/kpi-tile.tsx` |
| Detalhes e nova tarefa | `src/features/tasks/task-sheet.tsx`, `new-task-dialog.tsx` |
| Regras (grupos, progresso, pauta) | `src/features/tasks/logic.ts`, `src/features/meetings/logic.ts` |
| Calendário | `src/features/calendar/` |
| Reuniões | `src/features/meetings/`, `src/app/(app)/reunioes/` |
| Processos (lista, editor, modelos, versões) | `src/features/docs/`, `src/app/(app)/processos/`, `src/app/api/arquivos/` |
| Clientes e revisões (checklist padrão, frentes sugeridas) | `src/features/clients/` (`logic.ts`), `src/app/(app)/clientes/` |
| Modelos e sugestões de documentos | `src/features/docs/templates.ts` |
| Login e sessão | `src/features/auth/`, `src/proxy.ts` |
| Conector do Claude (MCP, OAuth, ferramentas, painel) | `src/features/mcp/` (`protocol.ts` JSON-RPC, `tools.ts` registro e instruções, `tools/<área>.ts` ferramentas, `oauth.ts` endereços), `src/features/*/mutations.ts` (gravações comuns às Server Actions), `src/app/api/mcp/`, `src/app/oauth/consent/`, `src/app/.well-known/` |
| Menu lateral e cabeçalhos | `src/components/layout/` |
| Cores e fontes | `src/app/globals.css`, `src/app/layout.tsx` |
| Nomes de status, áreas e tipos | `src/lib/labels.ts` |
| Datas e fuso | `src/lib/dates.ts` |
| Banco (tabelas e segurança) | `supabase/migrations/`, `supabase/seed.sql` |
