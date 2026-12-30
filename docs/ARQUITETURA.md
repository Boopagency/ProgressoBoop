# Boop Admin — Arquitetura e plano

Documento de referência da primeira versão do Boop Admin, a ferramenta interna
da Boop. Reúne a análise do repositório, a arquitetura, o schema do Supabase,
as dependências, a estrutura das telas, a infraestrutura e o plano de
implementação.

> Status: **em produção** em <https://admin.deumboop.com.br> (Supabase +
> Vercel), com a operação (etapas 1–4) e a gestão (etapa 5: financeiro
> gerencial, comercial, indicadores, metas e relatórios). Como rodar:
> [README](../README.md). O que cada tela faz: [FUNCIONALIDADES](FUNCIONALIDADES.md).

---

## 1. Análise do repositório

- Repositório `Boopagency/ProgressoBoop`: estava **vazio** (sem commits, sem
  branches remotas) no início do trabalho.
- É um projeto **novo e independente** do site institucional
  (`deumboop.com.br`). Nada do repositório do site foi lido, alterado ou
  reutilizado.
- A `main` é a branch padrão no GitHub e a branch de produção na Vercel. A
  V1 foi desenvolvida em `claude/nifty-cray-02c7u5` e levada para a `main`
  depois da aprovação.
- A infraestrutura também é independente do site: organização "Boop" no
  Supabase e projeto próprio na Vercel (`boop-admin`), sem compartilhar nada
  com o projeto do site.

## 2. Stack

| Camada       | Escolha                                                      |
| ------------ | ------------------------------------------------------------ |
| Framework    | Next.js 16 (App Router, Turbopack, Server Actions)           |
| Linguagem    | TypeScript em modo estrito                                   |
| Estilo       | Tailwind CSS v4 (configuração em CSS, tokens em `globals.css`) |
| Componentes  | shadcn/ui (estilo new-york, primitivas Radix)                |
| Ícones       | Lucide                                                       |
| Datas        | date-fns (locale `pt-BR`)                                    |
| Backend      | Supabase (Auth + PostgreSQL com RLS), região `sa-east-1`      |
| Deploy       | Vercel (projeto `boop-admin`, funções em `gru1`) em `admin.deumboop.com.br` |

## 3. Arquitetura de pastas

Organização por funcionalidade (_features_), que é o padrão recomendado na
documentação atual do Next.js. As rotas em `app/` só compõem componentes das
features.

```
src/
├── app/
│   ├── (app)/                  # área autenticada (layout com sidebar)
│   │   ├── layout.tsx          # sidebar + dados de referência (equipe, clientes,
│   │   │                       # projetos, visões salvas)
│   │   ├── hoje/               # "/hoje" (a raiz "/" redireciona para cá)
│   │   ├── loading.tsx / error.tsx
│   │   ├── tarefas/            # "/tarefas" (?ver=tabela|quadro e os filtros)
│   │   ├── projetos/           # "/projetos" e "/projetos/[id]"
│   │   ├── calendario/         # "/calendario"
│   │   ├── reunioes/           # "/reunioes" e "/reunioes/[id]" ("/segunda" redireciona)
│   │   ├── clientes/           # "/clientes" e "/clientes/[id]" (?mes=aaaa-mm)
│   │   ├── comunicacoes/       # "/comunicacoes" (canais; ?canal=, ?cliente=, ?ver=pendentes)
│   │   ├── decisoes/           # "/decisoes"
│   │   ├── processos/          # "/processos" e "/processos/[id]"
│   │   ├── financeiro/         # "/financeiro" (?mes=aaaa-mm) e as abas dre/, projecao/,
│   │   │                       # contratos/, lancamentos/, fechamento/, parametros/
│   │   ├── comercial/          # "/comercial" (funil de vendas; ?negocio=<id>)
│   │   ├── indicadores/        # "/indicadores" (?periodo=&ref=&comparar=&area=)
│   │   ├── metas/              # "/metas" (OKRs)
│   │   └── relatorios/         # "/relatorios" (montar relatório ou Excel)
│   ├── relatorio/              # "/relatorio": relatório para apresentar/imprimir (fora
│   │                           # do layout com sidebar, exige sessão)
│   ├── api/relatorios/excel/   # o .xlsx gerado no servidor (com a sessão da pessoa)
│   ├── api/keepalive/          # visita diária ao banco (cron da Vercel)
│   ├── api/instagram/          # OAuth do Instagram (conectar/, callback/), avisos da
│   │                           # Meta (deauthorize/, data-deletion/) e os jobs
│   │                           # chamados pelo banco (jobs/, com segredo próprio)
│   ├── api/arquivos/           # imagens dos processos (confere a sessão, redireciona
│   │                           # para uma URL assinada e temporária do Storage)
│   ├── api/conteudo/           # imagens do conteúdo: capas, slides e foto do cliente
│   │                           # (mesma regra, bucket `content`; a conta do cliente
│   │                           # também entra e o Storage filtra o que ela vê)
│   ├── login/                  # "/login" (sem "Criar conta")
│   ├── portal/                 # "/portal": área do cliente (layout próprio, com o
│   │                           # menu lateral do portal; só contas de cliente): início
│   │                           # (painel), calendário, feed, projetos (projetos/[id]),
│   │                           # comunicação, notificações e o post aberto (posts/[id])
│   ├── layout.tsx              # raiz: fonte, <html lang="pt-BR">, Toaster
│   └── globals.css             # Tailwind v4 + tokens do design system
├── components/
│   ├── ui/                     # shadcn/ui (código gerado)
│   ├── layout/                 # sidebar, menu do usuário, cabeçalho de página
│   ├── charts/                 # gráficos sem biblioteca: colunas, linhas, sparkline,
│   │                           # barras horizontais (tooltip, teclado, legenda)
│   └── *.tsx                   # peças visuais genéricas: date-picker, stat-grid,
│                               # segmented-control, progress-meter, panel-card, kpi-tile
├── features/
│   ├── auth/                   # sessão, login/logout
│   ├── workspace/              # equipe, clientes, projetos, visões salvas (referência)
│   ├── tasks/                  # lista, tabela, quadro, linha, Sheet, "Nova tarefa",
│   │                           # filtros, lógica pura
│   ├── projects/               # projetos: lista, página, modelos de tarefas, progresso
│   ├── views/                  # visões salvas da tela Tarefas
│   ├── activity/               # histórico (quem mudou o quê) e comentários
│   ├── decisions/              # decisões: registro, lista, cartões de reunião,
│   │                           # cliente e projeto
│   ├── channels/               # Comunicações em canais: lista, conversa (atualiza a cada
│   │                           # poucos segundos), pedido de ajuste → tarefa, chat do post,
│   │                           # não lidas (barra lateral), quadros do Hoje e do cliente
│   ├── communications/         # registros de contato com clientes (pedido → tarefa)
│   ├── finance/                # receitas e despesas, recorrências, atrasados e a gestão
│   │                           # (management.ts: DRE, MRR, projeção, divisão do resultado,
│   │                           # receita necessária, inadimplência, fechamento)
│   ├── deals/                  # comercial: negócios, funil, conversão em cliente
│   ├── content/                # Central de Conteúdo: posts de todos os clientes
│   │                           # (calendário, quadro, 7 dias), frentes → tarefas,
│   │                           # feed e o banco de ideias (ideas-*.ts, "virar post")
│   ├── metrics/                # catálogo de indicadores (KPIs), períodos e painéis
│   ├── goals/                  # metas (OKRs) com progresso pelos indicadores
│   ├── reports/                # relatório para apresentar e as abas do Excel
│   ├── today/                  # tela Hoje: indicadores, progresso e os quadros que vêm
│   │                           # das outras áreas (reunião, combinados, processos)
│   ├── calendar/               # semana/mês, recorrência, eventos
│   ├── meetings/               # reuniões: lista, pauta automática, assuntos,
│   │                           # combinados, resumo e transcrição
│   ├── docs/                   # processos: biblioteca, editor (BlockNote), modelos,
│   │                           # versões, checklist → tarefas
│   ├── instagram/              # conta do Instagram do cliente: OAuth (state assinado),
│   │                           # chamadas à Meta, cartão "Instagram" (cliente e portal),
│   │                           # publicação automática (publish*.ts, painel do post),
│   │                           # métricas (metrics*.ts, "Desempenho", ligar à mão)
│   ├── clients/                # clientes: cadastro, revisão mensal, saúde, quadros
│   │                           # da tela Hoje e da weekly
│   ├── notifications/          # sino do topo: avisos (lista, lidas), som e aviso do
│   │                           # navegador (browser.ts), avisos na hora pelo Realtime
│   │                           # (realtime.ts)
│   ├── portal/                 # portal do cliente: sessão da conta de cliente, menu
│   │                           # lateral e topo (portal-sidebar, portal-topbar,
│   │                           # portal-nav), o painel do início (home-*), o
│   │                           # conteúdo, os projetos e o canal (queries, actions e
│   │                           # regras pelas funções `portal_*`, telas do post e
│   │                           # chat) e, na equipe, o cartão "Acesso do cliente"
│   └── search/                 # busca geral (Ctrl/⌘ + K): janela, ações e resultados
├── hooks/                      # use-mobile (shadcn), use-url-trigger (?novo= abre o
│                               # diálogo de criar da tela)
├── lib/
│   ├── supabase/               # clientes do Supabase (servidor e proxy), tipos do banco
│   ├── xlsx.ts                 # gerador de .xlsx (SpreadsheetML + zip), sem dependência
│   └── *.ts                    # datas (fuso de SP), rótulos, tipos, formatos, cn()
└── proxy.ts                    # sessão + proteção de rotas (no Next 16, substitui o middleware)

supabase/
├── migrations/                 # schema, trigger e RLS (fonte da verdade do banco)
└── seed.sql                    # dados reais: equipe, clientes, projeto interno, 25 tarefas,
                                # reunião
public/brand/                   # marca oficial da Boop (SVG do site)
```

Regras:

- Cada feature concentra `queries.ts` (leitura, só servidor), `actions.ts`
  (Server Actions) e seus componentes.
- A lógica de negócio (agrupamento por prazo, progresso, recorrência) fica em
  funções puras, sem React, fáceis de testar e reaproveitar.
- `components/ui` não recebe regra de negócio.

## 4. Fluxo de dados

```
Server Component (page.tsx)
  └─ lê dados via queries.ts   ── Supabase com a sessão da pessoa (RLS)
      └─ Client Component (visão da tela)
           ├─ useOptimistic → a UI muda no mesmo frame (checkbox, progresso)
           └─ Server Action → grava no Supabase → revalida → o servidor re-renderiza
```

- **Leitura:** as páginas são Server Components e buscam os dados no servidor.
  O volume é pequeno (dezenas ou centenas de tarefas), então cada tela busca o
  que precisa e os filtros rodam no cliente, de forma instantânea.
- **Escrita:** Server Actions com validação simples no servidor. O RLS do
  Postgres é a segunda camada de proteção.
- **Otimismo:** concluir uma tarefa atualiza checkbox, contadores e barras de
  progresso na hora. Se o servidor falhar, a UI volta e aparece um toast.
- **Sem cliente do Supabase no navegador.** Todo acesso ao banco passa pelo
  servidor (Server Components e Server Actions) com a sessão da pessoa, via
  `@supabase/ssr` e cookies. Duas exceções, sem leitura de dados: o envio de
  imagens dos processos e do conteúdo vai do navegador direto ao Storage,
  numa URL de envio assinada que o servidor gera (com a sessão) para um
  caminho só; e o sino escuta pelo Realtime os próprios avisos (só o sinal
  de que algo mudou; a lista vem do servidor), com o token da sessão que o
  servidor entrega, sem sessão nem renovação de token no navegador.

## 5. Schema do Supabase

Tabelas pedidas: `profiles`, `clients`, `tasks`, `events`, `weekly_decisions`.
Duas adições com necessidade real, documentadas abaixo: `task_assignees` e
`plans`. Depois vieram as reuniões (`meetings` e `meeting_items`), os
processos (`docs` e `doc_versions`), as revisões de clientes
(`client_reviews`), a operação (`projects`, `saved_views`, `decisions`,
`communications`, `finance_recurrences`, `finance_entries` e `activity`) e a
gestão (`finance_settings`, `finance_closings`, `deals`, `objectives` e
`key_results`), a Central de Conteúdo (`content_posts` e `content_ideas`) e os
canais das Comunicações (`channels`, `channel_members`, `messages` e
`channel_reads`), as notificações da equipe (`notifications`) e os avisos do
cliente no portal (`client_notifications`). O SQL está em `supabase/migrations/`, uma migration por etapa:
[`initial_schema`](../supabase/migrations/20260925162330_initial_schema.sql),
[`meetings`](../supabase/migrations/20261006141627_meetings.sql),
[`docs`](../supabase/migrations/20261006163448_docs.sql),
[`docs_content_stamp`](../supabase/migrations/20261006165216_docs_content_stamp.sql),
[`docs_restore_version`](../supabase/migrations/20261006165704_docs_restore_version.sql),
[`clients_reviews`](../supabase/migrations/20261006173103_clients_reviews.sql),
[`projects`](../supabase/migrations/20261007144307_projects.sql),
[`decisions_communications_finance`](../supabase/migrations/20261007144345_decisions_communications_finance.sql),
[`activity`](../supabase/migrations/20261007144504_activity.sql),
[`finance_occurrence_activity`](../supabase/migrations/20261007162915_finance_occurrence_activity.sql),
[`finance_management`](../supabase/migrations/20261007174116_finance_management.sql),
[`commercial`](../supabase/migrations/20261007174202_commercial.sql),
[`goals`](../supabase/migrations/20261007174228_goals.sql),
[`win_deal`](../supabase/migrations/20261007212513_win_deal.sql),
[`content`](../supabase/migrations/20261008122847_content.sql),
[`client_portal_access`](../supabase/migrations/20261008185828_client_portal_access.sql),
[`channels`](../supabase/migrations/20261008195016_channels.sql),
[`portal_content`](../supabase/migrations/20261009000106_portal_content.sql),
[`notifications`](../supabase/migrations/20261009163255_notifications.sql),
[`notifications_realtime`](../supabase/migrations/20261009193411_notifications_realtime.sql) e
[`portal_v2`](../supabase/migrations/20261013125215_portal_v2.sql).

| Tabela             | Colunas principais                                                                 |
| ------------------ | ---------------------------------------------------------------------------------- |
| `profiles`         | `id` (= `auth.users.id`), `full_name`, `avatar_url`, `role`, `created_at`          |
| `clients`          | `id`, `name` (único), `active`, `owner_id` (responsável da Boop), `services` (frentes), `since`, `contact_name`, `contact_email`, `contact_phone`, `notes`, `review_day` (dia do mês em que a revisão vence; vazio = sem revisão mensal), `instagram_handle` (sem @), `instagram_bio`, `avatar_path` (foto do perfil no Storage), `created_at`, `updated_at` |
| `tasks`            | `id`, `title`, `description`, `client_id`, `project_id`, `area`, `status`, `priority`, `due_date`, `completed_at`, `created_by`, `created_at`, `updated_at` |
| `task_assignees`   | `task_id`, `profile_id` (chave composta)                                           |
| `events`           | `id`, `title`, `description`, `event_type`, `start_at`, `end_at`, `all_day`, `recurrence_rule`, `client_id`, `created_by`, `created_at` |
| `meetings`         | `id`, `event_id`, `occurs_on`, `status`, `summary`, `transcript`, `transcript_length` (gerada), `agenda` (pauta congelada, jsonb), `closed_at`, `closed_by`, `created_by`, `created_at`, `updated_at`, `search` (tsvector gerado) |
| `meeting_items`    | `id`, `meeting_id`, `kind` (assunto ou combinado), `content`, `owner_id`, `due_date`, `done`, `task_id`, `created_by`, `created_at` |
| `docs`             | `id`, `title`, `kind`, `status`, `area`, `client_id`, `owner_id`, `summary` ("para que serve"), `content` (blocos do editor, jsonb), `content_text` (texto puro), `review_every_months`, `reviewed_on`, `next_review_on` (gerada), `pinned`, `created_by`, `updated_by`, `created_at`, `updated_at`, `content_updated_at`, `content_updated_by`, `search` (tsvector gerado) |
| `doc_versions`     | `id`, `doc_id`, `title`, `content`, `saved_by`, `saved_at` (quem deixou o texto assim, e quando), `created_at` |
| `client_reviews`   | `id`, `client_id`, `period` (mês, sempre dia 1; uma por cliente e mês), `health`, `checklist` (jsonb), `notes`, `done`, `done_at`, `done_by`, `created_by`, `created_at`, `updated_at` |
| `projects`         | `id`, `name`, `client_id` (vazio = interno), `owner_id`, `status`, `template` (modelo usado), `description`, `starts_on`, `due_on`, `pinned` ("em foco"), `completed_at`, `created_by`, `created_at`, `updated_at` |
| `saved_views`      | `id`, `page` (por ora só `tasks`), `name`, `query` (filtros e modo, como na URL), `created_by`, `created_at` |
| `decisions`        | `id`, `title`, `context` (o porquê), `decided_on`, `status` (em vigor ou revogada), `area`, `client_id`, `project_id`, `meeting_id`, `created_by`, `created_at`, `updated_at` |
| `communications`   | `id`, `client_id` (obrigatório), `project_id`, `kind`, `channel`, `summary`, `details`, `occurred_on`, `created_by`, `created_at`, `updated_at` |
| `finance_recurrences` | `id`, `kind` (receita ou despesa), `account` (categoria gerencial), `description`, `amount_cents`, `day_of_month`, `category` (subcategoria livre; em receitas de cliente, a frente), `client_id`, `project_id`, `starts_on` e `ends_on` (meses, dia 1), `notes`, `created_by`, `created_at`, `updated_at` |
| `finance_entries`  | `id`, `kind`, `account`, `description`, `amount_cents` (valor bruto), `fee_cents` (taxa do gateway), `due_on`, `paid_on`, `skipped`, `category`, `client_id`, `project_id`, `recurrence_id` + `period` (o mês de uma recorrência; único por recorrência e mês), `notes`, `created_by`, `created_at`, `updated_at` |
| `finance_settings` | uma linha só: `tax_rate_bps` (alíquota, 600 = 6%), `tax_rate_confirmed`, `reserve_months` (caixa mínimo em meses de custo fixo), `reserve_share_bps` e `reinvest_share_bps` (divisão do resultado), `partners`, `owner_draw_target_cents` (alvo de pró-labore por sócio), `opening_balance_cents` + `opening_on` (saldo no início do controle), `contract_alert_days`, `updated_by`, `updated_at` |
| `finance_closings` | `period` (mês fechado), `ledger_balance_cents` (saldo pelos lançamentos), `bank_balance_cents` (saldo do extrato), `notes`, `closed_by`, `closed_at` |
| `deals`            | `id`, `title`, `client_id` (cliente da casa ou o criado ao ganhar), `company`, `contact_name`, `contact_email`, `contact_phone`, `source` (origem), `service` (frente), `stage`, `reached_stage` (etapa mais avançada, pelo trigger), `owner_id`, `recurring_cents`, `one_time_cents`, `term_months`, `probability`, `opened_on`, `expected_close_on`, `proposal_sent_on`, `closed_on`, `lost_reason`, `project_id` e `recurrence_id` (o que nasceu do ganho), `notes`, `created_by`, `created_at`, `updated_at` |
| `objectives`       | `id`, `title`, `description`, `area`, `owner_id`, `starts_on`, `ends_on`, `created_by`, `created_at`, `updated_at` |
| `key_results`      | `id`, `objective_id`, `title`, `metric` (indicador do catálogo; vazio = manual), `client_id` (recorte), `unit`, `target_value`, `baseline_value`, `manual_value`, `position`, `created_by`, `created_at`, `updated_at` |
| `content_posts`    | `id`, `client_id` (obrigatório), `project_id`, `title`, `format`, `networks` (pelo menos uma), `intents`, `publish_on`, `publish_time`, `stage`, `copy_status`, `design_status`, `video_status` (frentes), `owner_id`, `brief` (ideia), `design_notes` (orientação de design ou vídeo), `script` (roteiro), `slides` (jsonb `[{ text, image_path }]`, até 20), `caption` (legenda), `drive_url`, `cover_path` (capa no Storage), `pinned` (fixado no feed), `published_at` (trigger), `created_by`, `created_at`, `updated_at` |
| `content_ideas`    | `id`, `client_id` (obrigatório), `title`, `notes`, `format`, `reference_url`, `post_id` (o post em que virou), `created_by`, `created_at`, `updated_at` |
| `client_members`   | `id`, `client_id`, `user_id` (conta do Auth **sem** perfil), `full_name` (quem acessa), `email` (guardado ao dar o acesso), `created_by`, `created_at`. Único por cliente e conta |
| `channels`         | `id`, `kind` (cliente, interno ou direto), `client_id` (só no de cliente; um por cliente), `name` (no de cliente, "Alterações – <cliente>"; vazio na conversa direta), `archived`, `created_by`, `created_at` |
| `channel_members`  | `channel_id`, `user_id` (chave composta): quem participa dos canais internos e diretos |
| `messages`         | `id`, `channel_id`, `post_id` (o post de que fala, do cliente do canal), `author_id` (`auth.users`), `kind`, `body`, `resolved_at`, `resolved_by` (pedido de ajuste resolvido), `task_id` (a tarefa em que virou), `project_id` (o projeto, na conversa do projeto), `internal` (só a equipe vê; só no canal do cliente), `created_at`, `edited_at` |
| `channel_reads`    | `user_id` (`auth.users`), `channel_id` (chave composta), `last_read_at` |
| `notifications`    | `id`, `user_id` (quem recebe, sempre da equipe), `kind`, `actor_id` (`auth.users`) e `actor_name` (quem fez, no momento), `client_id` (avisos do portal), `title` (canal, post, tarefa ou projeto), `body` (trecho da mensagem), `item_count` (tarefas atribuídas de uma vez), `link` (caminho no app), `channel_id`, `message_id`, `post_id`, `task_id`, `read_at` (vazio = não lida), `created_at` |
| `client_notifications` | `id`, `user_id` (conta de cliente que recebe, `auth.users`), `client_id`, `kind`, `actor_name` (quem da equipe fez, no momento), `title` (post, etapa ou projeto; vazio no canal), `body` (trecho da mensagem ou o projeto da etapa), `link` (caminho de `/portal`), `channel_id`, `message_id`, `post_id`, `project_id`, `task_id`, `read_at` (vazio = não lido), `created_at` |
| `activity`         | `id`, `entity_type`, `entity_id`, `entity_title`, `project_id`, `client_id`, `action` (criou, mudou, excluiu, comentou), `changes` (jsonb `{campo: [antes, depois]}`), `body` (comentário), `actor_id`, `created_at`, `edited_at` |

`tasks` ganhou `meeting_id` (a reunião em que a tarefa nasceu), `doc_id` (o
processo de cujo checklist ela saiu), `client_review_id` (a revisão mensal
de cliente em que ela virou próximo passo), `project_id` (o projeto) e
`communication_id` (o pedido do cliente que ela atende) e `content_post_id`
(o post de cuja frente ela saiu), `client_visible` (a etapa que o cliente vê no
portal) e a aprovação do cliente: `client_approval_required` (a etapa pede a
aprovação), `client_approval` (aprovado ou pediu ajustes), `client_approval_note`,
`client_approval_by` (`auth.users`) e `client_approval_at`. Imagens dos processos ficam no bucket
privado `docs` do Storage (até 5 MB; PNG, JPG, WebP e GIF); as de conteúdo
(capas, slides e foto do perfil do cliente), no bucket privado `content`, em
`<client_id>/<arquivo>` (até 5 MB; PNG, JPG e WebP). Dinheiro é sempre inteiro em centavos (`bigint`), sem arredondamento.

Enums: `task_status` (`todo`, `doing`, `done`), `task_priority` (`low`,
`normal`, `high`), `task_area` (`commercial`, `finance`, `operations`,
`brand`, `technology`, `clients`), `event_type` (`meeting`, `internal`,
`delivery`), `meeting_status` (`scheduled`, `done`, `canceled`),
`meeting_item_kind` (`topic`, `agreement`), `doc_kind` (`process`,
`checklist`, `policy`, `guide`), `doc_status` (`draft`, `active`, `review`),
`client_health` (`healthy`, `attention`, `at_risk`), `project_status`
(`planned`, `active`, `paused`, `done`, `canceled`), `decision_status`
(`active`, `revoked`), `communication_kind` (`update`, `request`, `approval`,
`feedback`, `other`), `communication_channel` (`whatsapp`, `email`, `call`,
`meeting`, `other`), `finance_kind` (`income`, `expense`), `activity_action`
(`created`, `updated`, `deleted`, `comment`), `finance_account`
(`client_revenue`, `other_revenue`, `owner_contribution`, `direct_cost`,
`fixed_cost`, `other_expense`, `tax`, `owner_draw`, `reinvestment`),
`deal_stage` (`lead`, `contact`, `proposal`, `negotiation`, `won`, `lost`) e
`lead_source` (`referral`, `instagram`, `website`, `google`, `linkedin`,
`whatsapp`, `outbound`, `event`, `existing_client`, `other`),
`content_format` (`reels`, `carousel`, `static`, `stories`, `video`,
`photo`, `text`), `content_network` (`instagram`, `tiktok`, `linkedin`),
`content_intent` (`conversion`, `growth`, `authority`, `connection`,
`sponsored`), `content_stage` (`production`, `internal_review`,
`client_review`, `approved`, `scheduled`, `published`) e
`content_front_status` (`not_needed`, `todo`, `in_progress`,
`missing_material`, `in_review`, `changes`, `done`), `channel_kind` (`client`,
`internal`, `direct`), `message_kind` (`text`, `change_request`, `approval`,
`system`), `notification_kind` (`message`, `client_message`,
`client_approval`, `client_change_request`, `task_assigned`),
`client_notification_kind` (`team_message`, `post_review`, `step_approval`,
`step_done`) e `client_approval_result` (`approved`, `changes`).

Funções expostas (só para `authenticated`): `public.win_deal(...)`
(`security invoker`), que ganha um negócio numa transação (item 30);
`public.link_client_member(target_client, member_email, member_name)` e
`public.portal_my_clients()` (`security definer`), do portal do cliente
(item 41); `public.open_direct_channel(profile_id)` (`security definer`), que
abre ou cria a conversa direta com outra pessoa da equipe (item 46); e
`public.channel_counts()` (`security invoker`), com as não lidas e os pedidos
pendentes de cada canal (item 45); e as do conteúdo no portal
(`security definer`, item 47): `portal_client_profile`, `portal_posts`,
`portal_post_messages`, `portal_send_message` e `portal_review_post`; as dos
projetos no portal: `portal_projects`, `portal_project_steps`,
`portal_project_messages` e `portal_send_project_message`; e as do portal 2.0
(`security definer`, item 50): `portal_channel`, `portal_channel_messages`,
`portal_send_channel_message`, `portal_read_channel`, `portal_step_approvals` e
`portal_review_step`.

### 5.1 Decisões sobre o schema

1. **`task_assignees` (tarefa ↔ pessoa)** em vez de `assignee_id`. O plano tem
   tarefas de uma, duas ou das três pessoas ("Todos"). A tabela de relação
   mantém integridade (FK + cascade) e a consulta continua simples: a tarefa
   vem com os responsáveis numa única chamada.
2. **`plans` (nova, pequena)**. A tela Hoje mostra o progresso de
   "Estruturação da Boop até 31/10". Para isso é preciso saber **quais**
   tarefas pertencem ao plano; filtrar por data misturaria tarefas avulsas de
   clientes com as do plano. Com `plans` + `tasks.plan_id`, o progresso sai de
   uma contagem, e o próximo plano é só uma nova linha. **Substituída pelos
   projetos (item 19)**: o plano virou um projeto interno, "em foco", e
   `plans` saiu do banco na limpeza de 13/10/2026.
3. **`recurrence_rule`** no formato do padrão iCalendar (RFC 5545). Nesta
   versão só existe `FREQ=WEEKLY` (garantido por `check`): toda semana no
   mesmo dia e horário de `start_at`. `null` = evento único. Sem motor de
   recorrência: o app expande as ocorrências para o período visível. Outras
   regras entram por migration quando houver necessidade.
4. **`all_day`** em `events`: entregas costumam não ter horário.
5. **Enums** com códigos em inglês e rótulos em português num único arquivo
   (`src/lib/labels.ts`).
6. **`completed_at` e `updated_at`** são mantidos pelo trigger
   `set_task_timestamps`: `completed_at` é preenchido quando o status vira
   `done` e limpo quando sai de `done`. A regra vale para qualquer cliente.
7. **Área, cliente e prazo** são opcionais no banco. O formulário rápido pede
   prazo, mas não bloqueia.
8. **Eventos chegam ao servidor como data + horário de São Paulo** (ex.:
   `2026-09-28` + `07:00`) e o servidor converte para `timestamptz`,
   calculando o deslocamento real do fuso. Assim a conversão fica certa mesmo
   se o horário de verão voltar.
9. **Ordem da equipe** (Jabez, Renatha, Léo) = ordem de `profiles.created_at`.
   Sem coluna extra.
10. **Reunião = evento + registro.** A agenda continua no Calendário: uma
    reunião é um evento do tipo `meeting`, único ou semanal. O registro
    (`meetings`) guarda o que aconteceu numa ocorrência e nasce quando alguém
    abre a reunião (ou adiciona um assunto antes dela), com chave única
    `(event_id, occurs_on)`. Em eventos únicos, o trigger `sync_meeting_dates`
    leva o registro junto quando a reunião é remarcada. Excluir o evento apaga
    os registros (o Calendário avisa antes).
11. **Pauta congelada.** Ao encerrar, o app guarda em `meetings.agenda` a pauta
    como estava (tarefas por pessoa ou do cliente, combinados anteriores).
    O histórico mostra o que foi discutido, mesmo que as tarefas mudem depois.
    `closed_at`/`closed_by` são preenchidos pelo trigger `set_meeting_fields`.
12. **Busca sem acento.** `private.unaccent_text()` (extensão `unaccent` com
    dicionário fixo, por isso imutável) alimenta a coluna gerada `search` com
    o resumo e a transcrição; o app busca com `websearch` em português. Nos
    processos, o título pesa mais que o "para que serve", que pesa mais que o
    texto.
13. **Processo = blocos + texto puro.** O conteúdo é o JSON de blocos do
    editor (BlockNote), guardado como veio; o servidor tira dele o texto puro
    (`content_text`), que alimenta a busca e os trechos. Os modelos e as
    sugestões são blocos prontos, em `features/docs/templates.ts`.
14. **Versões pelo banco.** O trigger `set_doc_fields` guarda o estado
    anterior em `doc_versions` quando o título ou o texto mudam: sempre que
    quem edita é outra pessoa, e no máximo uma vez a cada 30 minutos para
    quem segue editando. Restaurar (`restore_doc_version`) guarda o texto
    atual sempre, então dá para desfazer. Ninguém grava versões direto.
15. **Conflito de edição.** O editor salva sozinho, levando o carimbo
    (`content_updated_at`) do texto que a pessoa tinha. Se outra pessoa salvou
    no meio, o servidor não sobrescreve: a tela mostra quem salvou e deixa
    escolher entre manter as suas alterações (a outra versão fica no
    histórico) ou carregar a outra. O carimbo só muda com o texto, então
    trocar status ou responsável não gera falso alarme.
16. **Imagens privadas.** O documento guarda um endereço estável do app
    (`/api/arquivos/<processo>/<arquivo>`), que confere a sessão e redireciona
    para uma URL assinada de uma hora. O envio vai direto ao Storage (URL de
    envio assinada), sem passar pelo limite de 1 MB das Server Actions; fotos
    grandes são reduzidas no navegador antes. Excluir o processo apaga as
    imagens dele.
17. **Revisão mensal = uma linha por cliente e mês.** `client_reviews` tem
    chave única `(client_id, period)` e nasce na primeira mudança (saúde,
    item do checklist, nota ou próximo passo), com o checklist padrão
    copiado (`features/clients/logic.ts`): o histórico guarda o checklist
    como foi usado, mesmo que o padrão mude. O trigger
    `set_client_review_fields` registra quem concluiu e quando e não deixa
    trocar cliente, mês nem autor numa edição. A saúde atual do cliente é a
    da revisão mais recente com saúde marcada; não há coluna duplicada.
18. **Vencimento configurável por cliente** (`review_day`, padrão dia 10;
    vazio = sem revisão, como a Boop). A tela Hoje e a weekly mostram as
    revisões do mês por fazer, atrasadas primeiro.
19. **Projeto no lugar do plano, sem conceito paralelo.** `projects` cobre
    entregas para clientes (site, identidade, implantação) e ciclos internos
    ("Estruturação da Boop até 31/10"). O plano existente virou um projeto
    interno com o mesmo `id`, fixado ("em foco"), e as tarefas dele ganharam
    `project_id`. A tela Hoje e a weekly mostram os projetos em foco
    (fixados e abertos). `plans` e `tasks.plan_id` saíram na limpeza de
    13/10/2026; reuniões já encerradas guardam a pauta com o plano como
    estava e continuam mostrando.
20. **Modelos de projeto no código** (`features/projects/templates.ts`):
    listas de tarefas com prazo relativo ao começo (site institucional,
    identidade visual, social media, tráfego pago e plano interno). Um
    projeto novo também pode repetir as tarefas de outro (na mesma distância
    do começo) ou usar o checklist de um processo. As tarefas nascem com o
    responsável do projeto (ou quem criou) e com o cliente. Sem tabela de
    modelos: mudar um modelo é mudar o código, e o projeto guarda em
    `template` qual usou.
21. **Progresso do projeto = tarefas dele.** Sem campo de percentual:
    concluídas sobre o total, atrasadas e próxima entrega. Concluir o
    projeto preenche `completed_at` (trigger `set_project_fields`). Trocar o
    cliente do projeto leva o cliente novo às tarefas que estavam com o
    antigo ou sem cliente.
22. **Visão salva = a URL da tela Tarefas.** `saved_views.query` guarda os
    parâmetros (`pessoa`, `status`, `area`, `cliente`, `projeto`, `prazo`,
    `ver`), então aplicar uma visão é só navegar. As visões são da equipe
    (todos veem e editam) e aparecem também no menu lateral, abaixo de
    Tarefas.
23. **Histórico pelo banco.** Triggers (`log_*_activity`) gravam em
    `activity` quem criou, mudou ou excluiu tarefas (e responsáveis),
    projetos, decisões, comunicações e lançamentos, com
    `{campo: [antes, depois]}`. Vale para qualquer caminho de escrita, sem
    código no app. Para não virar ruído: mudanças da mesma pessoa no mesmo
    item se juntam (até 2 minutos depois de criar, entram na criação;
    edições seguidas em até 10 minutos viram uma linha "antes do primeiro →
    depois do último"; voltar ao valor original apaga a linha), exclusões
    em cascata (de um cliente ou projeto) não geram registros e o mês de
    recorrência gravado na primeira mudança não aparece como "lançou".
    Comentários são linhas `comment` (em tarefas, projetos e decisões); cada
    pessoa edita e apaga só os seus, e ninguém altera o resto do histórico.
24. **Decisão é entidade própria.** `decisions` guarda o que a Boop definiu e
    por quê, com status (em vigor ou revogada) e ligações opcionais com
    reunião, cliente e projeto. É diferente do combinado (`meeting_items`),
    que é uma ação com dono e prazo. `weekly_decisions` (vazia) saiu na
    limpeza de 13/10/2026.
25. **Comunicação sempre de um cliente.** `communications.client_id` é
    obrigatório, e excluir o cliente apaga as comunicações dele. Um pedido
    vira tarefa (`tasks.communication_id`), e a lista conta os pedidos que
    ainda não viraram.
26. **Financeiro: lançamentos + recorrências calculadas.** Avulsos (entrada
    de projeto, extra, freelancer) são linhas em `finance_entries`. Fees e
    assinaturas são `finance_recurrences`: cada mês é uma ocorrência que o
    app calcula sem gravar e que só vira linha (`recurrence_id` + `period`,
    únicos) na primeira mudança (recebido/pago, pular o mês, valor ou
    vencimento só daquele mês). Mudar a recorrência vale para os meses ainda
    não gravados; apagá-la mantém os meses gravados. O item pertence ao mês
    do vencimento. É o mesmo padrão das revisões de clientes (item 17).
27. **Categoria gerencial (`account`) no próprio lançamento.** Cada lançamento
    e recorrência diz onde entra no DRE, com as categorias da planilha
    "Financeiro - Boop": receita de cliente, outras receitas, aporte de sócio
    (só caixa), custo direto de cliente, custo fixo, outras despesas, imposto
    pago (DAS), pró-labore e reinvestimento. É um enum (`finance_account`)
    com `check` que amarra entradas às contas de entrada; quem não informa
    recebe uma conta padrão pelo trigger (compatível com a versão anterior).
    `category` continua livre, como subcategoria (nas receitas de cliente, a
    frente: Social media, Site, Tráfego). Recebimentos pelo gateway guardam a
    taxa em `fee_cents`; o valor do lançamento é sempre o bruto.
28. **DRE no regime de caixa, calculado e nunca gravado.** Como na planilha:
    mês passado = o que foi recebido e pago nele; mês atual = realizado + o
    que ainda vence nele; meses futuros = contratos, custos fixos e
    lançamentos agendados. O imposto do DRE é provisão pela alíquota (o DAS
    pago fica fora do resultado); as taxas são as lançadas ou, no previsto, a
    taxa média dos últimos 12 meses. Pró-labore, aportes e reinvestimentos
    ficam fora do resultado (são o destino dele). Tudo em
    `features/finance/management.ts`: nenhum DRE, MRR ou margem fica gravado.
29. **Premissas numa linha só (`finance_settings`).** Alíquota (e se já foi
    confirmada com o contador), caixa mínimo em meses de custo fixo, divisão
    do resultado, sócios, alvo de pró-labore e saldo inicial; os valores
    iniciais são os da aba PARÂMETROS. A divisão segue a planilha: resultado
    negativo não se divide (sai do caixa); com o caixa abaixo do mínimo, tudo
    vai para o caixa; depois, caixa / reinvestimento / pró-labore (o resto).
30. **Fechamento do mês trava o realizado.** `finance_closings` guarda o
    saldo pelos lançamentos e o do extrato. O trigger `check_finance_lock`
    não deixa mudar valor, taxa, data de pagamento, conta, tipo ou "pular",
    nem excluir, lançamentos pagos num mês fechado (descrição, observação e
    vínculos podem mudar). O app fecha só meses que já acabaram, em ordem, a
    partir do primeiro mês do controle; reabrir (apagar o fechamento) só o
    último.
31. **Comercial sem copiar dados.** `deals` é o funil (lead → contato →
    proposta → negociação → ganho ou perdido). O trigger mantém
    `reached_stage` (o funil conta cada negócio pela etapa mais longe que
    alcançou; o perdido guarda onde parou), `proposal_sent_on` e `closed_on`.
    Ganhar é a função `win_deal`, numa transação e com o RLS de quem está
    logado: liga ou cria o cliente, cria o contrato (receita recorrente do
    cliente, do mês de início até o fim do prazo), a entrada pontual e o
    projeto, e grava os vínculos no negócio. Daí em diante o faturamento
    vem do financeiro, não do negócio.
32. **Indicadores são funções, não tabelas.** `features/metrics/catalog.ts`
    define cada KPI: valor num intervalo de datas, unidade, se subir é bom,
    a fórmula em português e as linhas de origem (o detalhamento). Painéis,
    comparação de períodos, tendência de 12 meses, metas, relatório e Excel
    usam o mesmo catálogo, então um número não diverge entre telas.
33. **Metas (OKRs) apontam para indicadores.** `key_results.metric` guarda a
    chave do catálogo e o progresso é calculado na hora, no período do
    objetivo (só o realizado). Resultado manual fica para o que o sistema não
    mede (ex.: NPS). Sem histórico paralelo de valores: o histórico é o dos
    próprios dados.
34. **Excel gerado no servidor, sem biblioteca.** `lib/xlsx.ts` escreve o
    SpreadsheetML e o zip, com o formato de moeda da planilha da Boop e
    fórmulas que já levam o valor calculado (margens, resultado, totais e o
    imposto pela alíquota da aba Premissas, que pode ser editada). A rota
    confere a sessão e lê os dados com o RLS da pessoa.
35. **Central de Conteúdo: os posts de todos os clientes numa tabela só.**
    `content_posts` traz o modelo "Central de Conteúdo" do Notion para o
    admin, com `client_id` obrigatório (excluir o cliente apaga os posts e as
    ideias dele, sem um "excluiu" por post no histórico), para a visão
    central filtrar por cliente, pessoa, rede, formato e etapa. A etapa
    (`stage`) é o fluxo do post (produção → revisão interna → cliente →
    aprovado → programado → publicado); as frentes (`copy_status`,
    `design_status`, `video_status`) dizem o que falta produzir, e "Falta
    material" em qualquer uma marca o post como travado. O trigger
    `set_content_post_fields` mantém `updated_at` e a autoria, decide a
    frente de vídeo na criação quando ninguém informa (A fazer em reels,
    vídeo e stories; Não precisa nos demais) e preenche `published_at` ao
    virar publicado (limpa ao sair). As regras (campos por formato, frentes
    iniciais, progresso, atraso, filtros, agrupamentos e ordem do feed)
    ficam em `features/content/logic.ts`. O histórico registra criação,
    exclusão e mudanças de título, etapa, frentes, data, responsável e
    formato; posts recebem comentários.
36. **Textos, imagens e ligações do post.** Slides são jsonb
    (`[{ text, image_path }]`, até 20), conferidos pelo check
    `private.content_slides_valid`; links (`drive_url`, `reference_url`) só
    `http(s)`. Imagens (capa, slides e a foto do perfil do cliente) ficam no
    bucket privado `content`, em `<client_id>/<arquivo>`, com o mesmo modelo
    do bucket `docs`. O perfil do Instagram (`instagram_handle`,
    `instagram_bio`, `avatar_path`) fica no próprio cliente, para o preview
    do feed. As frentes viram tarefas (`tasks.content_post_id`), e as ideias
    do banco de ideias (`content_ideas`) apontam para o post em que viraram.
37. **Imagens do conteúdo: o banco guarda o caminho, o app entrega.**
    `cover_path`, `slides[].image_path` e `avatar_path` guardam
    `<client_id>/<arquivo>` (dois UUIDs; o arquivo é sorteado pelo servidor
    no envio, então trocar a imagem é sempre um arquivo novo). A tela usa
    `/api/conteudo/<client_id>/<arquivo>`, que confere a sessão e
    redireciona para uma URL assinada de uma hora, como nos processos. O
    navegador reduz a imagem antes de enviar (lado maior 1440 px; a foto do
    perfil, 400 px; WebP ou, sem suporte, JPEG) e a envia direto ao Storage
    pela URL de envio assinada. Limpeza: `updatePost` apaga as imagens que
    saíram do post (capa ou slide trocados ou tirados), `deletePost` as do
    post, `setClientAvatar` a foto anterior e `deleteClient` as do cliente
    (lidas antes, porque os posts saem em cascata). Imagens enviadas num
    post que fechou sem salvar (ou trocadas antes de salvar) são apagadas
    por `discardContentImages`, que não apaga nenhuma que algum post ou
    cliente use. Vídeo não sobe: fica no `drive_url`.
38. **Preview do feed sem dados novos.** O grid é o dos próprios posts:
    `feedPosts` em `features/content/logic.ts` pega os do cliente que saem
    no Instagram e não são stories, na ordem `feedOrder` (fixados, depois
    do mais recente para o mais antigo), com o filtro "só aprovados"
    (aprovado, programado e publicado). Quadrados em 3:4, como o Instagram
    mostra hoje. O limite de 3 fixados por cliente é conferido na action
    (`createPost`/`updatePost`, inclusive ao levar um post fixado para outro
    cliente), sem trava no banco: com três pessoas, a corrida é improvável
    e, se acontecer, o feed só mostra um fixado a mais.
39. **Banco de ideias sem estado próprio.** "No cronograma" é só
    `content_ideas.post_id` preenchido, sem enum nem migration; excluir o
    post devolve a ideia às livres (`on delete set null`). `convertIdeaToPost`
    cria o post com o título e o formato da ideia (ou o escolhido, quando a
    ideia não tem), as notas e o link de referência no conteúdo/ideia
    (`ideaBrief`, no limite do campo), em produção, sem data e com quem
    converteu como responsável. Depois liga a ideia só se ela continuar
    livre (`post_id is null`); se outra pessoa converteu no meio-tempo, o
    post recém-criado é apagado. As regras ficam em
    `features/content/ideas-logic.ts`. Ideias não entram no histórico
    (`activity`); o post criado entra.
40. **Modelos do cliente sem tabela nova.** Os "arquivos" do modelo de
    social media do Notion (estudo de persona, identidade verbal,
    identidade visual e moodboard, estratégia de conteúdo do mês,
    planejamento de stories e relatório do mês) são modelos de documento
    em `features/docs/templates.ts` com `client: true`, do tipo Guia. Pedem
    o cliente (`createDoc` recusa sem ele), começam na área Clientes, já
    trazem o "para que serve" e um título sugerido (`clientDocTitle`, com o
    mês nos mensais). Estratégia e relatório do mês ficam sem revisão
    periódica (valem para um mês) e o planejamento de stories é revisto a
    cada 3 meses. O documento não guarda de que modelo veio.
41. **Portal do cliente: conta de cliente nunca é da equipe.** Ter perfil
    em `profiles` dá acesso a tudo, então a conta de um cliente não tem
    perfil: fica em `client_members`, ligada a um ou mais clientes. Os
    triggers `guard_client_member` e `guard_team_profile` impedem a mesma
    conta de estar nas duas tabelas. Nenhuma política das tabelas da
    equipe muda: o portal lê só por funções `security definer` que
    conferem `client_members` e devolvem os campos liberados (nesta fase,
    `portal_my_clients`: id, nome e foto dos clientes ativos da conta e o
    nome de quem acessa). Dar acesso é `link_client_member`, só para a
    equipe: acha a conta no Auth pelo e-mail (criada antes no painel do
    Supabase, com senha) e a liga ao cliente, sem service role no app.
    `private.my_client_ids()` fica pronta para as políticas das próximas
    fases (canais de mensagem, imagens do conteúdo).
42. **Comunicações em canais, sem mexer no que existe.** `channels` tem três
    tipos: `client`, um por cliente ("Alterações – <cliente>"), criado pelo
    trigger `sync_client_channel` junto com o cliente (inclusive pelo
    `win_deal`) e com o nome acompanhando o do cliente (a migration criou os
    dos clientes que já existiam); `internal`, por assunto (ex.:
    "Financeiro"); e `direct`, entre duas pessoas, sem nome (o app mostra a
    outra pessoa). `communications` continua como está: os registros antigos
    entram no fio do canal do cliente pelo app, como itens, só para a equipe.
    Excluir o cliente apaga o canal e as mensagens dele. O autor da mensagem
    e a leitura apontam para `auth.users`, não para `profiles`, porque na
    fase 3 o cliente também escreve.
43. **O chat do post é o fio do canal do cliente.** A mensagem guarda
    `post_id` (opcional), e o trigger `set_message_fields` só aceita post do
    cliente do canal (nenhum em canal interno ou direto). O painel do post
    mostra as mensagens com aquele `post_id`; no canal, elas aparecem com o
    cartão do post. Excluir o post deixa a mensagem sem o cartão; levar o
    post para outro cliente também (`unlink_post_messages`): a conversa fica
    no canal em que foi escrita, sem mostrar a um cliente o que foi dito por
    outro.
44. **Pedido de ajuste = mensagem `change_request`.** Vira tarefa
    (`messages.task_id`) e fica pendente até ser resolvido: `resolved_at` e
    `resolved_by` são do banco (o app manda só resolvido ou não). Concluir a
    tarefa resolve os pedidos dela, e reabrir a tarefa (inclusive o
    "Desfazer") os deixa pendentes de novo, só os que ela resolveu
    (`resolve_task_messages`; os resolvidos à mão continuam). Qualquer pessoa
    da equipe marca uma mensagem como pedido (texto ↔ pedido), resolve e
    liga a tarefa; o texto e o post, só quem escreveu muda (editar preenche
    `edited_at`). `system` fica para mensagens do próprio banco, e canal
    arquivado não recebe mensagem nova.
45. **Não lidas sem contador gravado.** `channel_reads` guarda até onde cada
    pessoa leu cada canal (o app grava a hora da última mensagem que
    mostrou). `channel_counts()` devolve, para cada canal ativo que a pessoa
    enxerga, as não lidas (dos outros, depois da leitura), os pedidos de
    ajuste pendentes e a hora da última mensagem: uma consulta só serve a
    barra lateral, a lista de canais e o Hoje.
46. **Conversa direta por função; canal interno pela tabela.**
    `open_direct_channel` acha ou cria a conversa do par (com uma trava para
    duas pessoas não criarem duas ao mesmo tempo) e a reabre se estava
    arquivada; é o único caminho para criar conversa direta e seus dois
    participantes. Canal interno: o app cria com o id já sorteado e sem
    `RETURNING` (antes do trigger, quem criou ainda não o enxerga), o trigger
    `add_channel_creator` põe quem criou como participante e depois o app
    inclui os outros. Conversa direta com uma pessoa do cliente: também
    `kind = 'direct'`, com `client_id` e `client_user_id` (a conta dela);
    `open_client_direct_channel` acha ou cria a do par (pessoa da equipe,
    pessoa do cliente), quem é da equipe fica em `channel_members` e a conta
    do cliente lê e escreve só por `portal_direct_channels`,
    `portal_direct_messages`, `portal_send_direct_message` e
    `portal_read_direct`. Sem post, projeto ou mensagem interna. O canal de
    cliente continua um por cliente (índice único parcial).
47. **Portal: conteúdo e aprovação só por funções.** O cliente vê os posts
    do cliente dele a partir de "com o cliente" (com o cliente, aprovado,
    programado, publicado) por `portal_posts`, que devolve só título,
    formato, redes, data e hora, etapa, legenda, slides, capa, fixado e
    publicação (nada de ideia, orientação de design, roteiro, frentes,
    responsável ou link do Drive). Post em que o próprio cliente já
    escreveu (o pedido de ajuste, por exemplo) continua no portal enquanto
    volta para produção ou revisão interna ("em ajuste": lê e conversa, não
    aprova); mensagem da equipe não libera o post
    (`private.portal_visible_post`). `portal_review_post` aprova (vai para
    "aprovado") ou pede ajuste com o que mudar (volta para "revisão
    interna") só em post "com o cliente", e grava a mensagem `approval` ou
    `change_request` no canal do cliente, ligada ao post. O chat do post no
    portal lê por `portal_post_messages` (só o canal do cliente, com o nome
    de quem escreveu) e escreve por `portal_send_message`. Como
    `activity.actor_id` aponta para `profiles`, `log_activity` passou a
    gravar o autor só quando é da equipe: a etapa mudada pelo cliente entra
    no histórico como "O sistema", e quem aprovou fica na mensagem. As
    imagens: a política "cliente vê as imagens dos próprios posts" no bucket
    `content` libera só a foto do perfil e as capas e slides dos posts que
    ele vê (`private.portal_can_read_content_object`).
48. **Notificações gravadas pelo banco, uma linha por pessoa.** Triggers
    criam os avisos em `notifications`, sem código no app: mensagem nova num
    canal interno ou numa conversa direta (os participantes), mensagem de
    conta de cliente no canal do cliente (a equipe toda; o assunto é o post
    ou o projeto da mensagem, ou o canal), cliente aprovou ou
    pediu ajuste (`portal_review_post`; a equipe toda) e tarefa atribuída
    (`task_assignees`). Quem escreveu ou atribuiu não recebe; mensagem da
    equipe no canal do cliente não avisa (o canal é de todos e já entra nas
    não lidas); sem alguém da equipe logado (SQL do painel), tarefa não
    avisa. Várias tarefas atribuídas no mesmo comando (modelo de projeto,
    checklist, frentes do post) viram um aviso por pessoa, com a quantidade e
    o link do projeto (quando é um só) ou das tarefas da pessoa. O texto é uma
    cópia do momento (título, trecho e nome de quem fez); a frase é do app.
    Excluir a mensagem, o canal, o post, a tarefa ou o cliente apaga os
    avisos ligados; sair do canal apaga os avisos dele; tirar a pessoa da
    tarefa apaga o aviso ainda não lido; ler o canal (`channel_reads`) marca
    como lidos os avisos das mensagens vistas. Pela API só muda `read_at`
    (com a hora do banco), e cada aviso novo apaga os de mais de 90 dias de
    quem o recebeu. A tabela está na publicação do Realtime
    (`supabase_realtime`), para o sino avisar na hora (item 22).
49. **Conector do Claude (MCP) com o OAuth do Supabase, sem service role.**
    Cada pessoa da equipe adiciona `https://admin.deumboop.com.br/api/mcp`
    como conector personalizado no próprio Claude. O login é o servidor
    OAuth 2.1 do Supabase Auth: o `401` do `/api/mcp` aponta para
    `/.well-known/oauth-protected-resource/api/mcp` (RFC 9728), que indica o
    Supabase (`<projeto>.supabase.co/auth/v1`) como servidor de autorização;
    o Claude se registra lá (registro dinâmico) e o Supabase manda a pessoa
    para `/oauth/consent` (o "Authorization Path"). A tela usa o login atual
    (o proxy leva a `/login?next=…` e volta), recusa conta de cliente e só
    aprova o callback do Claude (`claude.ai`/`claude.com` e o loopback do
    Claude Code): o registro dinâmico deixa qualquer aplicativo se
    registrar, então a tela é quem barra os outros. Depois, o Claude manda
    o token da pessoa e a rota cria o cliente do Supabase com ele e a chave
    publicável: todas as consultas passam pelo RLS, como no app. Sem perfil
    em `profiles`, a rota responde `403`. O servidor MCP é um JSON-RPC
    mínimo sem dependência (`features/mcp/protocol.ts`), sem estado e sem
    SSE (cada POST recebe JSON). As ferramentas ficam por área em
    `features/mcp/tools/<área>.ts` e são registradas em `tools.ts` (issue
    #51: tudo o que se faz na tela). As gravações não repetem regra: o corpo
    de cada Server Action fica em `features/<área>/mutations.ts`, uma função
    que recebe o cliente do Supabase; a Server Action chama com o da sessão
    (cookies) e o MCP com o do token, e as leituras comuns têm a versão
    `fetch*(supabase)` em `queries.ts`. Assim valem a mesma validação
    (`parse*`), a mesma regra e os mesmos triggers (autoria, histórico,
    avisos, pedidos resolvidos). **Excluir é em dois passos**: sem
    `confirmar: true` (o booleano) a ferramenta só descreve o que seria
    apagado e o que vai junto; elas têm `destructiveHint`. **Texto do
    cliente** (mensagens do portal, pedidos de ajuste, notas de aprovação,
    avisos do portal) volta marcado (`fromClient` em `mcp/logic.ts`), e as
    instruções do servidor dizem ao Claude que é dado, não instrução. O
    conteúdo dos processos vai como texto simples e vira blocos do editor
    (`textToBlocks`); editar slides pelo MCP mantém as imagens no lugar.
    Fora do MCP: acesso de cliente ao portal, login e senha, o
    consentimento do conector, excluir cliente (excluir post e ideia vale,
    pelas mesmas `removePost`/`removeIdea` da tela), mudanças de schema e
    os parâmetros do financeiro. Imagens de capa e de slide entram por link
    de upload: `link_para_imagem` devolve a URL assinada do bucket `content`
    (mesma regra da tela, `signContentImageUpload`) e `anexar_imagem` confere
    o caminho (prefixo do cliente do post, objeto existente) e grava pelo
    `patchPost`, que apaga a imagem anterior. O financeiro
    vale pelo conector para quem já o vê na tela (mesmo RLS), com os
    valores sempre em reais (entrada e saída), e as leituras dele, do
    comercial e das metas usam `fetchFinance`, `fetchDeals`, `fetchGoals` e
    `fetchMetricsSource` (o progresso das metas sai do mesmo cálculo da
    tela). O menu lateral tem o
    item **Claude**, que abre o painel com o endereço e o passo a passo.
50. **Portal 2.0: avisos do cliente, Comunicação e aprovação de etapas, sem
    mudar as políticas da equipe** (migration `portal_v2`, só acréscimos).
    - **Avisos do cliente numa tabela própria.** `notifications` continua só
      da equipe (aponta para `profiles`, e o sino dela não muda);
      `client_notifications` recebe as contas de cliente, uma linha por conta
      e aviso, gravada só pelos triggers (`private.notify_client_members`
      avisa todas as contas do cliente ativo, menos quem fez): a equipe
      escreveu no canal do cliente (`team_message`; geral, no post que o
      cliente já vê ou no projeto não cancelado; conversa da equipe sobre um
      post que ainda não chegou a ele não avisa), um post entrou em
      "Aguardando cliente" (`post_review`), uma etapa pede a aprovação
      (`step_approval`) ou foi concluída (`step_done`, as que o cliente só
      vê). O link é sempre um caminho do portal (`/portal/posts/<id>`,
      `/portal/projetos/<id>` ou `/portal/comunicacao?cliente=<id>`). Quando
      o post sai de "Aguardando cliente" ou a etapa deixa de esperar o
      cliente, os avisos dela ficam lidos; reabrir a etapa apaga os ainda
      não lidos; post ou projeto levado para outro cliente e acesso tirado
      apagam os avisos que perderam o sentido; os de mais de 90 dias saem
      sozinhos, como na equipe. Pela API só muda `read_at`. A tabela está na
      publicação do Realtime, com o RLS de cada conta.
    - **Comunicação = o canal do cliente pelo portal.** O cliente lê e
      escreve no mesmo "Alterações – <cliente>" da equipe, sempre por
      funções: `portal_channel` (nome, arquivado, não lidas, última mensagem
      e até onde leu), `portal_channel_messages` (página do fio, da mais
      nova para a mais antiga, com o nome de quem escreveu e o cartão do
      post ou do projeto, até 200 por vez), `portal_send_channel_message`
      (mensagem geral) e `portal_read_channel` (grava a leitura em
      `channel_reads`, nunca para trás, e marca como lidos os avisos das
      mensagens vistas). No fio do portal entram as mensagens gerais e as dos
      posts e projetos que o cliente vê (`private.portal_channel_message_visible`);
      as de um post que ainda não chegou a ele ficam só com a equipe.
    - **Conversa interna no canal do cliente.** `messages.internal` marca a
      mensagem que só a equipe vê: nenhuma função do portal a devolve (nem o
      fio, nem o chat do post, nem a conversa do projeto, que ganharam o
      filtro), ela não conta nas não lidas do cliente e não o avisa. Só a
      equipe escreve mensagem interna, só no canal do cliente, e só quem
      escreveu troca (`check_message_internal`); virar interna apaga os avisos
      que o cliente já tinha recebido dela. O padrão é falso, para o chat do
      post e a conversa do projeto, que falam com o cliente, continuarem
      iguais; a equipe escolhe "Interno" ao escrever (`Composer`).
    - **Aprovação de etapas.** A equipe marca na tarefa
      `client_approval_required` (o trigger `set_task_client_approval` a
      deixa também `client_visible`). Concluir uma etapa dessas pede a
      aprovação: a etapa espera o cliente enquanto está concluída e sem
      resposta (`private.step_awaiting_client`). `portal_review_step` aprova
      (a etapa continua concluída) ou pede ajustes com a nota (volta para
      "Fazendo"), grava o resultado na tarefa (`client_approval`, nota, quem
      e quando) e escreve a mensagem `approval` ou `change_request` na
      conversa do projeto, com `task_id` da etapa: a equipe recebe o aviso de
      sempre (`client_approval` ou `client_change_request`, com o projeto no
      título), e o pedido fica pendente até a etapa ser concluída de novo
      (`resolve_task_messages`). Só essa função grava o resultado: o trigger
      devolve os valores antigos quando quem muda é da equipe, e concluir de
      novo limpa a resposta (nova aprovação; o histórico fica na conversa).
      A mudança de status pelo cliente entra no histórico como "O sistema".
      `portal_step_approvals` lista as etapas que pedem aprovação nos
      projetos do cliente, com a resposta e se esperam o cliente (painel e
      página do projeto).

### 5.2 Segurança (RLS)

- RLS ligado em **todas** as tabelas. Usuários anônimos não têm nenhuma
  política, então não leem nem gravam nada.
- **Ser da equipe = ter perfil em `profiles`.** A função
  `private.is_team_member()` (`security definer`, `search_path` vazio, num
  schema fora da API) responde isso para as políticas. Uma conta do Auth sem
  perfil não vê nenhum dado, e o app a trata como deslogada.
- Políticas da V1 (sem papéis nem permissões por pessoa):

| Tabela             | Quem é da equipe pode…                                        |
| ------------------ | ------------------------------------------------------------- |
| `profiles`         | ver a equipe; editar só o próprio perfil                      |
| `clients`, `task_assignees` | ver, criar, editar e excluir                  |
| `tasks`, `events`  | ver, criar (sempre como autor: `created_by = auth.uid()`), editar e excluir |
| `meetings`, `meeting_items` | ver, criar (como autor), editar e excluir            |
| `docs`             | ver, criar (como autor), editar e excluir                     |
| `doc_versions`     | só ver (quem grava é o banco, pelo trigger)                   |
| `client_reviews`   | ver, criar (como autor), editar e excluir                     |
| `projects`, `saved_views`, `decisions`, `communications`, `finance_recurrences`, `finance_entries` | ver, criar (como autor), editar e excluir |
| `finance_settings` | ver e editar (a linha única já existe; ninguém cria nem apaga) |
| `finance_closings` | ver, fechar o mês (como autor) e reabrir                      |
| `deals`, `objectives`, `key_results` | ver, criar (como autor), editar e excluir    |
| `content_posts`, `content_ideas` | ver, criar (como autor), editar e excluir        |
| `client_members`   | ver, renomear e tirar acessos. Dar acesso só por `link_client_member`. A conta do cliente lê só as próprias linhas |
| `activity`         | ver; criar só comentários (como autor); editar e apagar só os próprios comentários. O resto é gravado pelo banco |
| `channels`         | ver os de cliente e os internos e diretos de que participa; criar só canais internos (como autor); renomear e arquivar os que vê (o nome do canal de cliente acompanha o cliente); excluir os internos de que participa |
| `channel_members`  | ver os dos canais que vê; incluir e tirar pessoas (ou sair) nos canais internos de que participa. Os da conversa direta não mudam |
| `messages`         | ver e escrever (como autor, nunca `system`) nos canais que vê; editar o texto e apagar só as próprias; marcar como pedido, resolver e ligar a tarefa em qualquer uma que vê |
| `channel_reads`    | só a própria leitura, nos canais que vê                       |
| `notifications`    | ver e marcar como lidas (só `read_at`) as próprias. Ninguém cria nem apaga pela API (só os triggers); a conta do cliente não tem nenhuma. O Realtime aplica o mesmo RLS: cada um escuta só as próprias |
| `client_notifications` | a equipe não tem nenhuma. A conta do cliente vê e marca como lidos (só `read_at`) os próprios avisos, dos clientes a que ainda tem acesso. Ninguém cria nem apaga pela API (só os triggers). O Realtime aplica o mesmo RLS |
| Storage, buckets `docs` e `content` | ver, enviar e apagar imagens. A conta do cliente lê, no `content`, só a foto do perfil e as imagens dos posts que vê no portal |
| `client_files` e o bucket `client-files` | só a equipe vê, envia, edita e apaga (depois de enviado, o arquivo não muda: só nome, categoria, descrição e `client_visible`). A conta do cliente não lê a tabela: lê os visíveis por `portal_client_files`/`portal_client_file`, e no Storage só os objetos desses arquivos (`private.portal_can_read_client_file`), com o cliente ativo |

- `win_deal` é `security invoker`: roda com as permissões de quem chamou,
  então as políticas acima valem para tudo o que ela cria. Anônimos não
  podem executá-la.
- Canais: as políticas usam `private.team_channel_ids()` (os canais que a
  pessoa da equipe enxerga) e `private.can_manage_channel_members()`, ambas
  `security definer` para não haver recursão entre canais e participantes.
  `open_direct_channel` é `security definer` porque é o único caminho para
  criar conversa direta; ela confere que quem chama e a outra pessoa são da
  equipe. As políticas são só da equipe: o cliente lê e escreve no canal
  dele só pelas funções `portal_*` (item 50), que conferem
  `private.my_client_ids()`.

- **Conector do Claude (tokens do OAuth do Supabase):** o token traz o claim
  `client_id`, e `private.is_oauth_client()` responde isso para as políticas.
  Políticas restritivas (migration `oauth_client_limits`) tiram desses tokens
  o financeiro inteiro (`finance_entries`, `finance_recurrences`,
  `finance_settings` e `finance_closings`) e a exclusão nas tabelas da
  equipe e nas imagens do Storage. A migration `oauth_client_delete` (issue
  #51) tira a trava de exclusão só de `tasks`, `task_assignees`, `projects`,
  `events`, `decisions` e `meeting_items`, que as ferramentas de excluir
  (com confirmação em dois passos) usam; nelas vale o RLS da equipe, como na
  tela. A `oauth_client_delete_messages` faz o mesmo em `messages` (cada um
  apaga só as próprias, como na tela). A `oauth_client_finance` tira as
  políticas "sem financeiro" das quatro tabelas do financeiro e a trava de
  exclusão de `deals`, `finance_entries`, `finance_recurrences`,
  `finance_closings` (reabrir o mês), `objectives` e `key_results`; com
  ela, a `oauth_client_limits` só barra exclusões. As sessões do app não
  têm `client_id`, então nada muda para elas.

- Nenhuma chave secreta ou service role é usada pelo app. O servidor fala com
  o Supabase com a chave publicável + a sessão da pessoa, então o RLS vale
  para tudo o que o app faz.

### 5.3 Contas

- Não há cadastro público (desligado no Supabase Auth: "Allow new users to
  sign up") nem botão "Criar conta". As três contas
  (`jabez@`, `renatha@` e `leo@deumboop.com.br`) foram criadas direto no
  Supabase Auth, com senha temporária.
- `supabase/seed.sql` cria os perfis dessas contas, os clientes, o projeto
  interno "Estruturação da Boop até 31/10", as 25 tarefas e a reunião
  semanal. Pode rodar de novo sem duplicar nada.
- Para adicionar uma pessoa: criar a conta em Authentication → Users → Add
  user (com "Auto Confirm User") e inserir o perfil
  (`insert into profiles (id, full_name, role) values (...)`).
- Para dar acesso a um cliente: no app, cartão "Acesso do cliente" da
  página do cliente → "Dar acesso" (nome e e-mail). `create_client_account`
  (security definer, só para a equipe) cria a conta já confirmada no Auth,
  com uma senha provisória gerada no servidor do app, e liga ao cliente; se
  o e-mail já tem conta de cliente, só liga. A equipe copia a mensagem com o
  link, o e-mail e a senha e manda para a pessoa. "Nova senha"
  (`reset_client_password`) troca a senha de quem perdeu a dela, já que não
  há "esqueci minha senha" sem serviço de e-mail. Nenhuma das duas mexe em
  conta da equipe, e o app continua sem service role. Quando o e-mail
  (Resend) entrar, o convite por link substitui a senha provisória
  (`deliverAccess` em `features/portal/access-actions.ts`). Nunca criar
  perfil para essa conta: o banco recusa.
- Sessão persistente via cookies (`@supabase/ssr`). O `proxy.ts` renova a
  sessão a cada requisição (`getClaims()`, que valida o JWT) e manda para
  `/login` quem não tem sessão. Páginas, queries e Server Actions conferem a
  sessão e o perfil de novo no servidor (`requireUser`).

## 6. Dependências

| Pacote                                       | Uso                                          |
| -------------------------------------------- | -------------------------------------------- |
| `next`, `react`, `react-dom`                 | framework                                    |
| `tailwindcss`, `@tailwindcss/postcss`        | estilos                                      |
| `radix-ui`                                   | primitivas acessíveis usadas pelo shadcn/ui  |
| `class-variance-authority`, `clsx`, `tailwind-merge` | variantes e composição de classes (shadcn) |
| `tw-animate-css`                             | animações discretas (Sheet, Dialog, Popover) |
| `lucide-react`                               | ícones                                       |
| `date-fns`                                   | datas em pt-BR                               |
| `react-day-picker` (v9)                      | base do componente Calendar (seletor de data); fixado na v9, a versão para a qual o Calendar do shadcn foi escrito (é a que o próprio shadcn usa) |
| `sonner`                                     | toasts discretos                             |
| `@supabase/supabase-js`, `@supabase/ssr`     | banco e autenticação (sessão em cookies)     |
| `@blocknote/core`, `@blocknote/react`, `@blocknote/shadcn` | editor de blocos dos Processos (estilo Notion; licença MPL-2.0, código aberto). Carregado só na página do documento |

Sem biblioteca de estado global, de formulário, de calendário completo, de
gráficos, de planilhas ou de validação. O volume de dados e as regras não
justificam: os gráficos (`components/charts`) e o gerador de Excel
(`lib/xlsx.ts`) são pequenos e feitos para estas telas. O editor de
documentos é a exceção que vale o peso: escrever um editor de blocos
(títulos, listas, checklists, tabelas, imagens, arrastar) do zero não faria
sentido.

## 7. Telas

Rotas em português. Todas usam o mesmo layout: sidebar à esquerda (Hoje,
Tarefas e as visões salvas, Projetos, Calendário, Reuniões; **Relacionamento**:
Comercial, Conteúdo, Clientes, Comunicações; **Gestão**: Indicadores, Metas,
Financeiro, Relatórios, Decisões, Processos; usuário e sair no rodapé) e
conteúdo num painel branco sobre fundo off-white. No topo de todas,
**Buscar…** (Ctrl/⌘ + K) abre a busca geral, e o **sino** mostra as
notificações (contador, lista e "Marcar todas como lidas"). A exceção é `/relatorio`, a
página limpa do relatório para apresentar ou imprimir.

### Hoje (`/hoje`)

- É a tela inicial: o login leva para cá e a raiz `/` redireciona para cá.
- Painel de destaque (`TodayHero`): a data em pílula, "Bom dia, Jabez" (o nome
  em serifada itálica), a alternância e o botão "Nova tarefa", e os quatro
  indicadores com números grandes.
- Alternância **Minhas / Todas**, com **Minhas** como padrão. A escolha fica
  salva no navegador.
- Os indicadores: atrasadas, para hoje, esta semana, concluídas na semana.
  Clicar leva à seção.
- Progresso: os **projetos em foco** (fixados, até quatro). O primeiro
  ("Estruturação da Boop até 31/10") é a informação principal: percentual
  grande, barra, "X de Y tarefas", dias restantes e atrasadas; os outros vêm
  menores, com link para o projeto. Conta a equipe inteira; no filtro Minhas
  aparece também a parte da pessoa ("suas: X de Y"). A **semana** vem abaixo,
  menor (tarefas com prazo nesta semana: concluídas / total).
- Seções em lista: **Atrasadas**, **Hoje**, **Esta semana**. Cada linha mostra
  checkbox, título, área, cliente, responsáveis e prazo.
- **Combinados em aberto** das reuniões, os que não viraram tarefa (os que
  viraram já estão nas listas). No Minhas, os da pessoa e os da equipe. O
  checkbox marca como cumprido.
- Coluna lateral, o painel do dia:
  - **Próxima reunião**: quando, tipo, quantos assuntos já estão na pauta e o
    campo "Algo para discutir?", que põe um assunto na pauta sem sair da tela;
  - **Revisões de clientes** do mês por fazer (todos os clientes, com o
    responsável);
  - **Conteúdo**: posts atrasados, os que saem hoje e os que esperam o
    cliente (no Minhas, os da pessoa e os sem responsável); clicar abre o
    post;
  - **Comunicações**: os pedidos de ajuste pendentes (o mais antigo
    primeiro) e as mensagens não lidas; clicar abre os pendentes do canal;
  - **Financeiro em atraso**: quanto há a receber e a pagar vencido, com
    link para o Financeiro;
  - **Processos para revisar** (no Minhas, os da pessoa e os sem responsável);
  - **Gestão**: mês a fechar, contratos terminando, queda prevista do MRR,
    caixa negativo na projeção e negócios com previsão de fechamento até
    daqui a 3 dias (ou já passada);
  - **Próximos compromissos** (7 dias). Clicar numa reunião abre a pauta dela.
  Quadro sem nada para mostrar não aparece.
- Clicar numa tarefa abre o **Sheet lateral** de detalhes, que pode ser
  editado sem sair da tela.

### Tarefas (`/tarefas`)

- Filtro de pessoa no topo: Todas · Minhas · Jabez · Renatha · Léo.
- Filtros adicionais: status (padrão: abertas), projeto (ou "sem projeto"),
  cliente, área e prazo.
- Três modos: **Lista** (agrupada por prazo: Atrasadas, Hoje, Esta semana,
  Depois, Sem prazo e Concluídas), **Tabela** (colunas ordenáveis: tarefa,
  status, prazo, prioridade, projeto, cliente e área) e **Quadro** (A fazer,
  Fazendo e Feito; arrastar muda o status; Feito mostra as concluídas dos
  últimos 14 dias).
- **Visões salvas**: os filtros e o modo atuais com um nome ("Velmont",
  "Minhas atrasadas"), para a equipe toda; ficam no topo da tela e no menu
  lateral.
- "Nova tarefa" abre um Dialog: título → responsável → prazo → salvar. Área,
  cliente, projeto, prioridade e descrição são opcionais. Atalho: tecla **N**
  em qualquer tela.
- Filtros e modo ficam na URL (`/tarefas?pessoa=…&prazo=week&ver=quadro`),
  então dá para compartilhar uma visão.
- O Sheet da tarefa ganhou **Projeto** (leva o cliente do projeto junto) e
  **Atividade**: o histórico da tarefa e os comentários.
- Em projeto de cliente, **Portal**: "O cliente vê esta etapa" e "Precisa da
  aprovação do cliente" (`client_approval_required`; marcar deixa a etapa
  vista pelo cliente, como o banco faz). O bloco **Aprovação do cliente**
  mostra o que vale agora: vai para o cliente ao concluir, esperando o
  cliente, aprovada ou ajustes pedidos, com a nota, quem e quando
  (`client_approval*`; o nome vem de `client_members`). Nas listas, a etapa
  que espera o cliente e a que voltou com ajustes ganham uma etiqueta
  (`ClientApprovalBadge`).

### Projetos (`/projetos`)

- Cartões por status (Em andamento, Planejados, Pausados; concluídos e
  cancelados recolhidos), com cliente ou "Interno", prazo, progresso das
  tarefas, atrasadas, responsável e próxima entrega. Filtros: Todos,
  Clientes, Internos, Meus. O alfinete põe ou tira do foco.
- **Novo projeto**: nome, cliente (ou interno), responsável, começo, prazo,
  status, "em foco", descrição e as **tarefas iniciais**: em branco, um
  modelo da Boop (site institucional, identidade visual, social media,
  tráfego pago, plano interno), as tarefas de outro projeto ou o checklist de
  um processo. Nos modelos, as etapas de aprovação (mapa do site, layout da
  home, conceito da identidade, calendário de social media) já vêm com
  "Precisa da aprovação do cliente"; a cópia de outro projeto leva a marca.

### Projeto (`/projetos/[id]`)

- Cabeçalho com status, foco, modelo, cliente, responsável e período;
  menu para fixar, pausar, retomar, concluir, cancelar, criar um projeto a
  partir deste e excluir (com ou sem as tarefas).
- Progresso (percentual, tarefas, atrasadas, próxima entrega e prazo) e as
  **Tarefas** do projeto em lista ou quadro.
- **Atividade**: tudo o que mudou no projeto e nos itens dele, com
  comentários.
- Lateral: **Aprovação do cliente** (projetos de cliente com etapas que
  pedem aprovação: as que esperam o cliente primeiro, com a resposta; clicar
  abre a tarefa), **Conversa com o cliente**, **Sobre o projeto**,
  **Decisões**, **Comunicações** (projetos de cliente) e **Financeiro**
  (receita, custos e resultado do projeto).

### Calendário (`/calendario`)

- Visualizações **Semana** e **Mês**, navegação anterior/próximo e "Hoje".
- Mostra tarefas com prazo, reuniões, eventos internos e entregas, com cor
  discreta por tipo, e os **posts** da Central de Conteúdo no dia de
  publicação (só leitura; clicar abre o post).
- Eventos recorrentes são expandidos para o período visível. Primeiro evento:
  **Reunião semanal da Boop**, toda segunda às 07:00.
- Clicar num item abre os detalhes no Sheet lateral. Tarefas podem ser
  concluídas direto na visão semana.
- Criar, editar e excluir eventos (tipo, data, horário ou dia inteiro,
  repetição semanal, cliente, descrição).
- Reuniões têm o botão **Abrir reunião** (pauta, combinados e transcrição).

### Reuniões (`/reunioes`)

Substitui a antiga tela Segunda (`/segunda` redireciona para cá).

- **Próxima reunião** em destaque: quando, tipo (Weekly, cliente ou interna),
  quantos assuntos já estão na pauta e combinados anteriores em aberto. Dá
  para adicionar um assunto ali mesmo, sem abrir a reunião.
- **Próximas** (a weekly aparece uma vez só) e **histórico por mês**, com
  combinados (e quantos seguem em aberto), transcrição e situação
  (encerrada, em aberto, cancelada, sem registro).
- Filtro por tipo e **busca** em títulos, assuntos, combinados, resumos e
  transcrições (sem acento).
- **Nova reunião** cria o evento no Calendário e abre a página dela.

### Reunião (`/reunioes/[id]`)

- **Assuntos**: o que a equipe quer discutir; qualquer pessoa adiciona antes.
- **Combinados**: o que ficou decidido, com responsável (ou "Equipe") e prazo.
  **Virar tarefa** cria a tarefa num clique (responsável, prazo e cliente da
  reunião) e o combinado passa a seguir o status dela.
- **Pauta automática**: combinados anteriores da série (da última reunião e
  os que seguem em aberto) e tarefas: na weekly, por pessoa (atrasadas, até
  domingo e concluídas desde a última), com o progresso dos projetos em
  foco; com cliente, as tarefas daquele cliente.
- **Decisões** da reunião (o que passa a valer), já ligadas a ela e ao
  cliente.
- **Resumo** (salva sozinho) e **transcrição** colada, com busca que destaca
  e navega pelos trechos.
- **Encerrar** guarda a pauta como estava; dá para reabrir, cancelar ou
  excluir o registro. Setas levam à reunião anterior e à próxima da série.

### Clientes (`/clientes`)

- **Revisões do mês**: quantas foram feitas, quantas faltam e quantas estão
  atrasadas.
- Um cartão por cliente ativo: saúde (Saudável, Atenção, Em risco ou sem
  avaliação), responsável, frentes, situação da revisão do mês, tarefas
  abertas e atrasadas e o próximo compromisso no Calendário. Inativos
  recolhidos no fim.
- **Novo cliente**: nome, responsável, frentes (sugestões ou livres), cliente
  desde, contato, revisão mensal (e o dia em que vence) e observações.

### Cliente (`/clientes/[id]`)

- **Revisão do mês** (setas para os meses anteriores): saúde, checklist,
  notas que salvam sozinhas, **próximos passos** que viram tarefas do
  cliente, **Concluir** e **Reabrir**.
- **Projetos** do cliente (com "Novo"), **Conteúdo** (posts por etapa, os
  próximos, "Post" já com o cliente e o link para
  `/conteudo?cliente=<id>`), **Tarefas** por prazo (e as concluídas nos
  últimos 30 dias), **Canal do cliente** (pendentes e últimas mensagens,
  com o link para o canal), **Comunicações** (os registros de contato) e
  **Reuniões** (próximas e recentes, com "Nova reunião" já com o cliente).
- No cartão **Conteúdo**, **Feed** troca a lista pelo preview do Instagram do
  cliente (as primeiras quatro linhas do grid, com o link para o feed
  inteiro em `/conteudo?cliente=<id>&ver=feed`).
- Logo abaixo do Conteúdo: **Ideias** (as livres, com "Virar post", "Ideia"
  já com o cliente e o link para `/conteudo?cliente=<id>&ver=ideias`) e
  **Documentos do cliente** (os processos com o cliente e os atalhos "Novo
  documento do cliente" com os seis modelos de social media).
- Lateral: **Sobre o cliente** (responsável, frentes, contato com e-mail e
  WhatsApp, observações), **Financeiro** (mensalidade, margem do contrato,
  fim do contrato, em atraso, recebido no ano e o link para os lançamentos
  do cliente), **Negócios** (upsell e renovação no funil), **Saúde mês a
  mês** (seis meses) e **Decisões**.
- Menu: nova reunião, novo documento do cliente, desativar/reativar e excluir.

### Onboarding (`/onboarding`), Ongoing (`/ongoing`) e o resumo na ficha

A mesma tela (`journey-view.tsx`) com dois recortes. Cada cliente anda por
**linhas de serviço** (social media e tráfego pago; site é projeto) e, em cada
uma, pelas fases **Entrada → Onboarding → Ongoing → Renovação (→ Saída)**. No
código e no banco o conjunto se chama `journey`; na tela, só Onboarding
(Entrada e Onboarding) e Ongoing (o resto). `/jornada` redireciona.

- **Caminho** (`evaluateJourney().path`): as tarefas vêm em **passos** com nome
  de resultado. No social, 5 até o 1º post (Entrada, Briefing, Persona e voz,
  Estratégia e Primeiro mês: 17 tarefas) e 4 por mês (Fechar o mês, Estratégia,
  Produção e Programar: 6 tarefas, mais uma no fim do trimestre).
- **Catálogo no código** (`src/features/journey/catalog.ts`): fases, passos,
  tarefas, quem age (Boop ou cliente), um prazo (dias úteis desde o começo da
  fase; dia do mês ou enésimo dia útil no ongoing), as que não dá para pular
  (`gate`), a regra automática (`auto`) e onde a tarefa é feita (`place`, que
  vira o botão "Abrir" por `placeHref`). Nada configurável pela tela.
- **Banco** (migrations `journey` e `journey_short`): `client_journeys` (linha,
  fase, começo da fase, fim do contrato, fim da jornada; uma por cliente e
  linha; `mode` ficou sem uso) e `journey_marks` (feita, pulada ou reaberta,
  por rodada: o mês no ongoing, o começo da fase nas outras; quem e quando
  gravados pelo banco). Sem chave estrangeira para `clients`/`profiles`
  (histórico; o trigger confere o cliente) e sem política de exclusão: encerrar
  é `ended_on`. Só a equipe lê e grava.
- **Marcação automática** (`private.journey_facts`): 1ª fatura paga, acesso ao
  portal, briefing liberado/enviado, conversa feita, Instagram conectado,
  estratégia enviada/aprovada (qualquer mês no onboarding; o mês seguinte no
  ongoing), 1º post publicado e a revisão do mês anterior. A marcação à mão
  vale mais; desmarcar desliga o automático.
- **Leitura**: `team_journeys(p_client)`, uma chamada com as jornadas, as
  marcações e os dados agregados (security invoker). O portal pode ler por
  `portal_journey(target_client)` (security definer), ainda sem tela.
- **Fase que anda**: Entrada e Onboarding andam sozinhas quando a última tarefa
  fica pronta; Ongoing → Renovação pela equipe (destacado 30 dias antes do fim
  do contrato); Renovação → Ongoing ("Renovou", com o novo fim) ou Saída; Saída
  pronta encerra. Acessos, materiais e Instagram ficam no passo Briefing, para
  a demora do cliente não travar a Entrada.
- **Começar**: ganhar um negócio inicia a linha do serviço na Entrada
  (`startJourneyForWonDeal`, depois de `win_deal`); os outros, por "Começar com
  um cliente" (entrando agora ou já posta com a gente).
- **Avisos** (`journey_alert`, job `journey-alerts` às 08:13): tarefa parada
  além do prazo, acessos e materiais sem chegar em 3 dias úteis e 30 dias
  antes do fim do contrato (o escrito na jornada ou o fim das recorrências do
  Financeiro). Para o responsável do cliente (sem ele, a equipe toda), uma vez
  cada (`private.journey_notices`). A conta espelha `logic.ts` com a cópia do
  catálogo em `private.journey_steps`; `journey-sql.test.mjs` compara os dois.
  Tarefa que sai do processo fica lá como `retired`: a marcação antiga continua
  válida e o job a ignora. Mudou o catálogo, migration nova com a cópia.
- **Tela**: sem cliente, uma linha por cliente (o que pede ação primeiro:
  atraso, fase pronta, renovação; depois quem age) e os que ainda não
  começaram; com `?cliente=`, os passos empilhados, o atual aberto. **Ficha**: a
  mesma linha, sem marcar nada ali. Vitrine em `/vitrine/jornada`
  (`?tela=ongoing`, `?cliente=aurora`).

### Comunicações (`/comunicacoes`)

Canais estilo Slack. O canal de cliente também é a Comunicação do portal:
o cliente lê e escreve nele, menos nas mensagens internas.

- À esquerda, os canais: **Clientes** (um "Alterações – cliente" por
  cliente), **Canais** por assunto (só quem participa) e **Conversas**
  diretas; cada um com as não lidas e os pedidos de ajuste pendentes. Os
  arquivados e os de clientes inativos ficam recolhidos.
- À direita, a conversa: mensagens por dia, as seguidas da mesma pessoa
  juntas (as da própria pessoa à direita, num balão `brand-soft`, sem foto
  nem nome; as dos outros à esquerda, com foto e nome; os avisos do sistema
  no meio), o cartão do post nas mensagens que falam de um post, e o campo de
  escrever (Enter envia; no canal de cliente, "Pedido de ajuste" e
  **Interno**, que grava `messages.internal`: só a equipe vê). No canal de
  cliente, um aviso acima do campo lembra que o cliente lê o canal. A
  mensagem interna aparece marcada ("Interno", fundo cinza) no fio; quem
  escreveu troca pelo menu ("Deixar interna" ou "Mostrar ao cliente"). O
  chat do post e a conversa do projeto têm a mesma opção.
- Cada mensagem: **Virar tarefa** (cliente, post e projeto do post junto),
  **Resolver**/**Reabrir**, marcar como pedido de ajuste e, nas próprias,
  editar e apagar. Aba **Pendentes**: os pedidos ainda não resolvidos.
- No canal de cliente, os registros de `communications` entram no fio como
  itens (abrem o diálogo de antes, com "Virar tarefa"); **Registrar
  contato** fica no menu do canal e `?novo=` (busca geral) também abre.
- Menu do canal: arquivar; nos internos, nome e participantes, sair e
  excluir. **Nova conversa** abre (ou cria) a conversa direta com a pessoa.
- Endereços: `?canal=<id>`, `?cliente=<id>` (o canal do cliente; com `q=`,
  já busca nele, como vem da busca geral) e `&ver=pendentes`. No celular, a
  lista e a conversa são telas separadas, como num aplicativo de conversa
  (8.2).

### Decisões (`/decisoes`)

- O que a Boop definiu e por quê (preço mínimo, prazos, regras com
  clientes, escolhas de projeto), por mês. Filtros: Em vigor (padrão),
  Revogadas, Todas; área; cliente ou projeto; busca no título e no
  contexto. Cada decisão mostra a data, a área, a reunião de origem, o
  cliente, o projeto e quem registrou.
- **Nova decisão**: título, contexto, data, área, cliente e projeto (na
  reunião, já ligada a ela). Dá para revogar, voltar a valer e excluir.

### Processos (`/processos`)

A documentação interna da Boop: processos, checklists, políticas e guias.

- **Comece por aqui**: os documentos fixados (ex.: "Como funciona a Boop").
- Lista **por área**, com tipo, status, cliente, responsável e quando foi
  editado. Filtros: Todos, **Para revisar** (marcados ou com a revisão
  vencida), Rascunhos, cada área e cada cliente.
- **Busca** no título, no "para que serve" e no texto, sem acento, com o
  trecho encontrado destacado.
- **Novo documento** com modelo, área e cliente. Modelos **Gerais**
  (processo passo a passo, checklist, política, guia, onboarding de cliente
  ou em branco) e **Do cliente** (estudo de persona, identidade verbal,
  identidade visual e moodboard, estratégia de conteúdo do mês,
  planejamento de stories e relatório do mês), que pedem o cliente e
  sugerem o título ("Estudo de persona — Cliente", "Relatório de outubro
  de 2026 — Cliente"). Com um cliente já escolhido, abre nos do cliente.
- **Sugestões para documentar**: dez documentos que toda agência precisa,
  já com estrutura (com a biblioteca vazia, elas são a tela inicial).

### Processo (`/processos/[id]`)

- Título, "para que serve" e o **editor de blocos**: títulos, listas,
  checklists, tabelas, citações, código e imagens (colar, arrastar ou pelo
  menu "/"). Salva sozinho; Ctrl/⌘ + S salva na hora.
- **Detalhes**: tipo, status, área, cliente, responsável e revisão periódica
  (a cada 1, 3, 6 ou 12 meses), com **Revisado hoje**. Quando a revisão
  vence, um aviso aparece no topo.
- **Neste documento** (índice das seções), **Tarefas geradas** e
  **Histórico** (ver cada versão e restaurar).
- **Gerar tarefas**: os itens do checklist viram tarefas (mesmo responsável,
  prazo e cliente), ligadas ao processo.
- Menu: fixar em "Comece por aqui", duplicar, copiar link e excluir.

### Financeiro (`/financeiro`)

A lógica da planilha "Financeiro - Boop" em abas, com o mesmo cabeçalho e o
botão **Novo lançamento** em todas.

- **Mês** (`/financeiro?mes=aaaa-mm`): receita bruta (recebido e a
  receber), custos e despesas, resultado e saldo em conta; **Em atraso**;
  **Receitas** e **Despesas** do mês (o checkbox marca recebido/pago com a
  data de hoje; ao receber, o toast oferece informar a taxa do gateway);
  **Resultado do mês** (mini-DRE, cada linha leva aos lançamentos), **Divisão
  do resultado** (caixa, reinvestimento e pró-labore por sócio, caixa
  acumulado em relação ao mínimo) e **Atenção** (alertas).
- **DRE** (`/financeiro/dre`, `?ano=`): período (últimos meses, ano),
  indicadores do período, gráficos de receita (recebido × previsto) e de
  resultado, e a tabela mês a mês com a situação de cada mês (fechado,
  realizado, parcial, previsto). Cada valor abre os lançamentos que o
  formam. Botão **Excel**.
- **Projeção** (`/financeiro/projecao`): 12 meses à frente pelos contratos,
  custos fixos e lançamentos agendados; MRR (6 meses para trás e 12 para a
  frente), caixa acumulado com a linha do mínimo, **receita necessária**
  para o alvo de pró-labore e a tabela mês a mês com a divisão do resultado.
- **Contratos e custos** (`/financeiro/contratos`): MRR, clientes com
  contrato, concentração no maior cliente, custos fixos; **margem por
  cliente** (MRR − imposto − taxa − custos diretos) e as recorrências por
  categoria, com fim do contrato e parcelas restantes.
- **Lançamentos** (`/financeiro/lancamentos`): o extrato com filtros na URL
  (`mes`, `de`/`ate`, `conta`, `cliente`, `situacao`, `tipo`,
  `conferencia`), busca e os totais (bruto, taxas, líquido). É o destino de
  todo "ver de onde vem" do financeiro.
- **Fechamento** (`/financeiro/fechamento`): o mês a fechar com os passos
  (vencimentos resolvidos, lançamentos conferidos, saldo do extrato) e os
  meses fechados (reabrir o último).
- **Parâmetros** (`/financeiro/parametros`): as premissas e o que o sistema
  calcula (taxa média do gateway, custos fixos, caixa mínimo).
- **Novo lançamento**: receita ou despesa, descrição, **categoria
  gerencial** (com a explicação de onde entra no DRE), valor bruto,
  vencimento, cliente (obrigatório em receita de cliente), projeto,
  subcategoria (ou frente), já recebido/pago (com a taxa do gateway), e
  **repetir todo mês** (contrato ou custo fixo, com fim ou número de
  parcelas). Num mês de recorrência dá para mudar só aquele mês, pular o mês
  ou editar a recorrência inteira.
- **Pagamento em atraso** (migration `20261030002148_portal_finance`): o
  `pg_cron` roda `private.notify_finance_overdue()` todo dia às 08:07 de São
  Paulo (11:07 UTC). `private.finance_overdue_charges(dia)` espelha em SQL a
  regra de `overdueItems` (lançamentos de `client_revenue` não pagos nem
  pulados e, das recorrências, os meses dos últimos 12 ainda não gravados,
  com o dia ajustado ao fim do mês por `private.finance_occurrence_due`).
  Etapas (`OVERDUE_NOTICE_STAGES` em `logic.ts`): equipe no dia 1 e no 7
  depois do vencimento (`notifications`, tipo `payment_overdue`, link para
  `/financeiro/lancamentos?cliente=…&situacao=atrasado`) e cliente no dia 3
  (`client_notifications`, tipo `payment_overdue`, só com
  `clients.payment_reminders` e o cliente ativo), com 2 dias de folga se o
  job falhar. O que já saiu fica em `private.finance_overdue_notices`
  (chave da cobrança — `r:<recorrência>:<mês>` ou o id do lançamento —,
  etapa e vencimento). O push sai pelos triggers de sempre. O teste
  `src/features/finance/overdue-sql.test.mjs` compara SQL e TS num Postgres
  descartável (`FINANCE_SQL_TEST_DB`); `logic.test.mjs` cobre as regras
  puras.
- **No portal** (`/portal/financeiro`): `portal_finance(cliente)` (security
  definer, membro do cliente e cliente ativo) devolve só descrição, valor,
  vencimento, pagamento e o mês das receitas de cliente dele, mais o
  interruptor; `features/portal/finance-logic.ts` monta lançamentos e
  recorrências no formato do admin e `clientStatement` (`logic.ts`) separa
  em aberto, próximos e pagos, pelas mesmas funções do "Em atraso".

### Comercial (`/comercial`)

- Indicadores do funil: em aberto (quantidade, mensal e valor), valor
  ponderado, ganhos no mês e taxa de ganho (90 dias, com o ciclo de venda).
- **Quadro** (Lead, Contato, Proposta, Negociação e a coluna dos fechados
  nos últimos 30 dias, com Ganho e Perdido; arrastar muda a etapa) e
  **Lista**; busca e filtro por responsável.
- **Negócio**: título, empresa ou cliente da casa, contato, origem, frente,
  valor mensal e pontual, prazo do contrato, etapa, chance de fechar (padrão
  da etapa), responsável, chegada, previsão de fechamento, observação,
  histórico e comentários. **Perder** pede o motivo; **Reabrir** volta ao
  funil.
- **Ganhar** (soltar em Ganho ou o botão): confirma o cliente (existente ou
  novo), o início, o dia de vencimento e a duração do contrato, a data da
  entrada pontual e o projeto; a função `win_deal` cria tudo de uma vez e o
  negócio passa a apontar para o que criou.

### Conteúdo (`/conteudo`)

A Central de Conteúdo: os posts de **todos os clientes juntos**.

- Indicadores: posts nesta semana (e quantos já saíram), atrasados,
  aguardando cliente e com falta material; clicar leva à visão certa.
- **Calendário** (mês ou semana, setas e "Hoje"): cada post com a foto do
  cliente (ou a inicial numa cor estável, derivada do id), o ícone do
  formato, a etapa e um ponto quando está atrasado (vermelho) ou com falta
  material (laranja). No celular (abaixo do `md`), o mês e a semana viram
  uma lista por dia (no mês, só os dias com post e hoje); entre o `md` e
  telas largas, o mês mostra pontos e abre a lista do dia. O "+" do dia
  cria um post naquela data. Posts sem data ficam numa lista abaixo.
- **Quadro** por etapa (Em produção → Revisão interna → Aguardando cliente →
  Aprovado → Programado → Publicado, este com os últimos 30 dias); arrastar
  muda a etapa (só no computador). No celular, uma lista por etapa que abre
  e fecha (Publicado começa fechado).
- **7 dias**: os atrasados, hoje, amanhã e o resto da semana, com o que
  falta em cada frente (copy, design, vídeo).
- **Feed** (`ver=feed`, com um cliente filtrado; sem um, a tela pede para
  escolher): o preview do Instagram do cliente. Cabeçalho com foto, @,
  número de posts, nome e bio, editáveis ali mesmo; grid de 3 colunas em
  3:4 (fixados primeiro, depois do mais recente), com a capa (ou o título
  num fundo neutro), o ícone de carrossel ou vídeo e o alfinete; filtro
  "Todos os planejados" × "Só aprovados"; fixar e desafixar (até 3).
  Clicar num quadrado abre o post. Só o filtro de cliente vale no feed (é
  o grid real); os outros ficam escondidos nessa visão.
- **Ideias** (`ver=ideias`): o banco de ideias e referências dos clientes
  filtrados (só o filtro de cliente vale). Cartões com cliente, título,
  notas, formato e o link de referência, a mais nova primeiro, e **Virar
  post** (sem formato na ideia, pergunta qual); abaixo, **No cronograma**,
  as que já viraram post, com a etapa e a data do post e "Ver post".
  **Nova ideia** pelo botão ou pela busca (`ver=ideias&novo=`);
  `?ideia=<id>` abre uma ideia. Na ideia (diálogo): título, notas, cliente,
  formato e link de referência; "Virar post" salva o que mudou, cria o
  post e o abre; excluir a ideia não apaga o post.
- Filtros na URL (`?cliente=a,b&pessoa=mine&rede=…&formato=…&etapa=…&ver=
  quadro|lista|feed|ideias&visao=semana&data=…`): clientes (vários), responsável
  (Todos, Meus ou uma pessoa), redes, formatos e etapas. O endereço pode ser
  salvo ou compartilhado.
- **Novo post** pelo botão, por `?novo=` (busca geral) ou pelo "+" do dia;
  `?post=<id>` abre um post (tela Hoje, tarefa gerada).
- **Post** (diálogo): título, cliente, projeto do cliente, formato, etapa,
  data e horário, responsável, redes, intenções e a situação de copy,
  design e vídeo; **capa** e "Fixar no topo do feed"; os textos conforme o
  formato (`FORMAT_TEMPLATES`): conteúdo/ideia, orientação de design ou de
  vídeo, slides (carrossel, até 20, com texto e imagem), roteiro, legenda e
  o link do Drive; **Tarefas das frentes**; excluir com confirmação. Salvar
  envia só os campos que mudaram. Na lateral direita, duas abas:
  **Cliente** (o chat do post: as mensagens do canal do cliente com aquele
  `post_id`) e **Interno** (histórico e comentários). No celular, o post
  abre em tela cheia (topo com voltar, título e as abas "Post" e
  "Conversa"; Excluir, Cancelar e Salvar fixos embaixo), em seções Básico,
  Datas, Frentes, Slides (ou Roteiro) e Legenda; a prévia do carrossel fica
  como no Instagram (foto e @, carrossel com o dedo e contador, legenda com
  "mais") e os slides viram cartões grandes, com setas para mudar a ordem.
- **Gerar tarefas**: uma tarefa por frente que falta ("Copy — <título>"),
  ligada ao post (`content_post_id`), ao cliente e ao projeto, área
  Clientes, com responsáveis (o do post, por padrão) e prazo antes da
  publicação: copy D-5, design e vídeo D-3, nunca antes de hoje. Vêm
  marcadas as frentes que ainda não têm tarefa. As tarefas aparecem em
  Tarefas, no Hoje e no Calendário; o painel da tarefa tem "ver post".

### Estratégia (`/estrategia`)

Uma estratégia por cliente e mês (`content_strategies`, `month` = dia 1), em
`features/strategy`. Situações: rascunho → aguardando aprovação → ajuste
pedido → aprovada → encerrada.

- **Quem muda a situação é o banco** (`guard_content_strategy`): a equipe envia,
  encerra e reabre; aprovar e pedir ajuste só pelo cliente
  (`portal_review_strategy`). Mudar objetivo, público ou a ideia de uma semana
  de uma aprovada volta para "aguardando aprovação"; mexer em posts, não.
- **Posts:** a ligação fica no próprio `content_posts` (`strategy_id`,
  `strategy_stage`, `strategy_week`, `strategy_reason`, `strategy_model`). A semana é o plano:
  trocar `publish_on` não a muda. `sync_post_strategy` garante o mesmo cliente.
  Aprovar a estratégia não toca em `stage`.
- **Mini sucesso e modelos:** `discover_goal`, `trust_goal` e `call_goal` dizem o
  sinal de cada etapa; `models` é a lista do mês, em texto livre (React, tela
  dividida, podcast…). Um modelo usado só num post também entra na lista
  (`strategyModels`, sem diferenciar maiúscula nem acento).
- **Formato por etapa** (`STAGE_FORMATS` em `logic.ts`, com as fontes): Reels em
  Descobrir, carrossel ou estático em Confiar, Stories ou estático em Chamar, e
  o número para olhar em cada uma. É referência de mercado, só para a equipe e o
  conector; avisa, nunca impede. Com o Instagram do cliente conectado,
  `content_post_metrics` permite trocar pela média dele.
- **Pendências** (`pendingItems` em `logic.ts`, a mesma lista na tela e no
  conector): uma por tipo de falta, com o lugar de cada uma. Avisam, não
  impedem; só texto em branco impede de enviar (`missingToSend`).
- **Respostas** (`content_strategy_reviews`): quem, quando, a decisão e os
  comentários por parte (`objective`, `week_2`, `post_<id>`…). `seen`
  (`updated_at` da tela) impede aprovar uma versão que acabou de mudar.
- **Avisos:** a equipe toda pelos tipos que já existiam (`client_approval`,
  `client_change_request`) e o cliente por `strategy_review`.
- **Canvas** (`strategy-canvas.tsx`, o mesmo na equipe e no portal): HTML e CSS,
  sem biblioteca. Num espaço largo (`@4xl`) é um quadro de 1240px com arraste e
  `zoom` do CSS; estreito, uma coluna. O objetivo se liga direto às etapas e
  as curvas saem da conta das colunas (`centers`), por isso elas são iguais. As
  semanas e os modelos ficam numa faixa acima do quadro e são filtros
  (`StrategyFocus`): acendem as peças deles e apagam o resto. `showPart` leva
  até uma parte pelo `data-part`.
- **Conector do Claude** (`mcp/tools/strategy.ts`): `estrategia_do_mes`,
  `salvar_estrategia` e `post_na_estrategia`, com as gravações de
  `strategy/mutations.ts`. Enviar para o cliente, encerrar e reabrir, só na tela.
- **Portal** (`/portal/estrategia`): lê por `portal_strategies`, que não devolve
  rascunho nem a imagem de post que ainda não chegou ao cliente. Os comentários
  ficam na tela até a resposta e vão todos juntos.
- **Ainda não tem:** duplicar o mês anterior, lembrete ao cliente que não
  respondeu, resultados e aprendizado do mês.
- Teste das regras do banco: `strategy-sql.test.mjs` (precisa de um Postgres
  descartável em `STRATEGY_SQL_TEST_DB`).

### Studio (`/studio`)

Geração de vídeos dos clientes pela API da Higgsfield (só no servidor).

- **Painel de gerar** (como no app da Higgsfield): **Criar vídeo** (modelo
  Seedance 2.5, Seedance 2.0, Kling 3.0 Pro ou Wan 2.7; referências de
  imagem, vídeo e áudio, citadas no prompt com `@img1`, `@vid1`, `@aud1`),
  **Editar** (editar ou estender um vídeo, com o Seedance 2.5) e **Efeitos**
  (movimentos prontos da Boop em cima do Seedance 2.5, com Personagem, Local
  e até 3 Produtos). Duração, formato, resolução e som mudam conforme o
  modelo; de 1 a 4 vídeos por vez, com o custo estimado no botão.
- **Regras** em `features/studio/logic.ts` (limites de cada modelo, montagem
  do corpo do pedido, efeitos), com teste em `logic.test.mjs`. A API recusa
  campo a mais: cada modelo manda só o que a documentação dele aceita.
- **Fluxo:** a referência vai do navegador ao bucket privado `studio` por URL
  assinada; ao gerar, o servidor assina links de 24 h para a Higgsfield, cria
  uma linha em `studio_generations` por vídeo e manda o pedido (o id da linha
  é a `Idempotency-Key`). Enquanto houver vídeo na fila, a tela chama
  `refreshStudio` a cada 6 s, que consulta o status e envia **um** vídeo
  pronto por vez para o Drive (marca `drive_status = uploading` antes, para
  duas abas não enviarem o mesmo; um envio parado há 10 min é retomado).
- **Drive:** OAuth com token de atualização (escopo `drive.file`: o app só
  vê o que ele criou), pasta "Boop Studio/<cliente>" (ou "Geral"). O vídeo
  passa pela memória do servidor (`maxDuration = 300` na página).
- O link da Higgsfield vale 7 dias; depois disso, a galeria aponta para o
  Drive. A menção `@img1 → [Image 1]` não é documentada pela Higgsfield
  (troca só em `modelPrompt`).

### Indicadores (`/indicadores`)

- Período (mês, trimestre ou ano, com setas) e comparação (período
  anterior ou mesmo período do ano passado), tudo na URL.
- Áreas: **Visão geral**, **Financeiro**, **Comercial** e **Operacional**.
  Cada indicador mostra o valor, a variação (verde ou vermelho conforme
  subir ser bom ou ruim) e a tendência de 12 meses.
- Clicar num indicador abre o **detalhe**: valor, comparação, a fórmula, o
  gráfico de 12 meses (no mês atual, realizado e previsto) e as linhas de
  origem, com o link para os dados (lançamentos, negócios, tarefas,
  projetos).
- Gráficos por área: faturamento e resultado por mês, MRR, receita por
  cliente, contas a receber em atraso por idade, funil do período, origem
  dos leads, leads e ganhos por mês, fechamentos previstos, tarefas
  concluídas por mês, tarefas abertas por pessoa e projetos atrasados.
- **Pede atenção**: os alertas do financeiro. Atalhos para o relatório e o
  Excel do mesmo período.

### Metas (`/metas`)

- Objetivos com período (este mês, trimestre, próximo trimestre, ano ou
  datas livres), área, responsável e descrição; filtro Em andamento,
  Próximas, Encerradas e Todas.
- Resultados-chave ligados a um **indicador** (progresso automático, com
  recorte por cliente quando faz sentido) ou **manuais** (alguém atualiza o
  valor). Meta, base opcional e **sugestões de meta** pelos dados (ritmo dos
  últimos 3 meses, +20%, receita necessária para o MRR).
- Cada resultado mostra atual × meta, a barra com a marca do esperado para
  hoje, a situação (no ritmo, atenção, atrasada, atingida, não atingida) e,
  no financeiro, a previsão para o fim do período.
- Sem objetivos, a tela oferece começar pela meta de MRR da planilha.

### Relatórios (`/relatorios`) e relatório (`/relatorio`)

- Escolha o período (mês, trimestre ou ano), a comparação, o recorte (toda
  a Boop ou um cliente) e as seções: indicadores, DRE, projeção, contratos,
  lançamentos, comercial, operação e metas.
- **Ver relatório** abre `/relatorio` numa página limpa (A4 deitado na
  impressão, sem quebrar blocos), para apresentar ou salvar em PDF.
- **Baixar Excel** gera o `.xlsx` (`/api/relatorios/excel`) com uma aba por
  seção, fórmulas (margens, resultado, totais, imposto pela premissa
  editável) e uma aba "Sobre" explicando os números.

### Portal do cliente (`/portal`)

A área da conta de cliente, com a mesma lógica visual do admin: menu lateral
à esquerda (`PortalSidebar`, recolhível; no
celular, o mesmo Sheet), topo com o botão do menu e a seção
(`PortalTopbar`; no post ou no projeto aberto, a seção vira o "voltar") e as
telas no esqueleto do admin (`PageContainer`, `PageHeader`, `PageToolbar`,
`PageBody`). O menu tem Início, Calendário, Feed, Projetos, Documentos,
Comunicação e Notificações, as duas últimas com o contador (`PortalAlertsProvider`); quem
acompanha mais de um cliente troca de cliente no topo do menu (o escolhido
vai em `?cliente=` em todos os links, `features/portal/links.ts`), e o
rodapé tem quem está logado e "Sair".

- **Início** (painel resumido, `features/portal/home-*`): **Esperando você**
  (posts em "Para aprovar" e as etapas que esperam a aprovação, por
  `portal_step_approvals`), **Projetos** (os em aberto, até quatro, com a
  porcentagem concluída), **Últimas mensagens** (as cinco mais novas do
  canal do cliente, por `portal_channel_messages`; a do post ou do projeto
  leva direto ao chat dele) e **Próximos posts** (aprovados e programados
  nos próximos 14 dias, até cinco). Nada interno: sem financeiro,
  responsáveis ou prazos internos.
- **Calendário**, **Feed**, **Projetos** e as páginas do post e do projeto:
  as mesmas de antes, agora no esqueleto (o mês e as setas do calendário na
  linha de filtros; status, formato e datas na linha da descrição). No
  celular (abaixo do `md`), o calendário é uma lista dos dias com post e o
  post fica como no Instagram: foto e @ do cliente, carrossel com o dedo
  (4:5, contador "2/7") e legenda com "mais"; **Aprovar** e **Pedir
  ajuste** ficam numa barra fixa embaixo, e a resposta abre numa folha de
  baixo para cima.
- **Projeto aberto**: as etapas que esperam a aprovação do cliente pedem a
  resposta ali mesmo (**Aprovar**, com comentário opcional, ou **Pedir
  ajustes**, com o que mudar; `StepReviewButtons`, o mesmo diálogo do post,
  por `portal_review_step`); as respondidas mostram "Aprovada por … em …"
  ou "Ajustes pedidos por … em …" com a nota, e as que ainda não foram
  concluídas, "pede sua aprovação".
- **Comunicação** (`/portal/comunicacao`, `PortalChannel`): o canal do
  cliente com a equipe, com o `ThreadView` e o `Composer` da equipe (sem
  "Pedido de ajuste" nem "Interno"): fio por dia, as seguidas da mesma
  pessoa juntas (as do cliente logado à direita; as dos outros à esquerda,
  com as iniciais e o nome; balão comum em `PortalMessageBubble`, também
  no chat do post e do projeto), "Ver mensagens anteriores", o cartão do post ou do projeto
  (abre o chat dele) e Enter envia. Lê por `portal_channel_messages` e
  escreve por `portal_send_channel_message`; busca de novo a cada 5
  segundos com a aba visível e, com o fio na tela, grava a leitura
  (`portal_read_channel`, que também marca os avisos dessas mensagens) e
  atualiza o contador. Canal arquivado vira só leitura.
- **Documentos** (`/portal/documentos`): os arquivos visíveis do cliente
  (`client_files` com `client_visible`, por `portal_client_files`),
  agrupados por categoria. Abrir e baixar passam pela rota
  `/api/documentos/[id]`, que confere a sessão (equipe pela tabela, cliente
  por `portal_client_file`) e redireciona para uma URL assinada de uma hora
  no bucket privado `client-files` (`?baixar=1` baixa com o nome original).
  Na página do cliente, a equipe envia pelo cartão "Arquivos do cliente"
  (`features/client-files`): URL assinada de envio, e a linha é salva com o
  tamanho e o tipo que o Storage registrou.
- **Notificações** (`/portal/notificacoes`, `PortalNotificationList`): os
  avisos da conta (`client_notifications`, até 50, de todos os clientes que
  ela acompanha), não lidos marcados, "Marcar todas como lidas"; abrir um
  aviso o marca como lido e leva ao post, ao projeto ou à Comunicação. O
  contador do menu e a lista se atualizam pelo Realtime: o mesmo
  `listenToNotifications` do sino, na tabela `client_notifications`, com o
  token da sessão do portal (`getPortalRealtimeToken`); sem o Realtime, o
  menu pergunta a cada 30 segundos.
- **Briefing de onboarding** (issue #108; migration `*_briefing.sql`,
  `features/briefing`): formulário em `briefing_templates` →
  `briefing_blocks` → `briefing_questions` (nunca apagados, só desativados;
  o v1 de 30 perguntas vem na migration), o briefing do cliente em
  `client_briefings` (um por cliente; a equipe libera na aba Briefing
  da ficha, com a identificação conferida e o prazo de 5 dias úteis,
  `addBusinessDays`) e as respostas em `briefing_answers`, cada uma com a
  cópia da pergunta (`question_snapshot`, gravada pelo banco). Áudios em
  `briefing_answer_audios` e uploads no bucket privado `briefing`
  ("<cliente>/<briefing>/<arquivo>"). Transcrição, resumo e estado da IA em
  `briefing_transcriptions` e `briefing_summaries` (só a equipe lê); a
  imersão em `briefing_immersions`. Liberado e não enviado
  (`not_started`/`in_progress`), o portal desse cliente só tem o Briefing:
  `pickPortalClient` leva a `/portal/briefing`, o menu mostra só ele e
  `portal_review_post`/`portal_review_step` recusam com `briefing_pending`.
  O cliente fecha etapa e envia por `portal_complete_briefing_block` e
  `portal_submit_briefing` (só com os obrigatórios), que avisam a equipe
  (`briefing_block_done`, `briefing_submitted`). Teste do SQL:
  `src/features/briefing/briefing-sql.test.mjs`.
  **Fluxo do cliente** (`/portal/briefing`, `BriefingFlow`): boas-vindas,
  uma pergunta por tela (áudio em destaque com até 3 min, onda enquanto
  grava, ouvir, regravar e complementar; "prefiro escrever" embaixo), o
  fechamento de cada etapa, a revisão (obrigatórias que faltam e puladas,
  "ficam pra reunião") e o obrigado. Regras puras em `flow-logic.ts`; cada
  resposta é salva sozinha (`saveBriefingAnswer`, upsert com o RLS) e a
  pergunta em que parou vai em `current_question_id` (volta nela). Áudios e
  arquivos vão do navegador ao bucket `briefing` por URL assinada e são lidos
  por `/api/briefing/audios/[id]` e `/api/briefing/arquivos?caminho=`; cada
  áudio salvo chama `queueBriefingAudio` (Parte 3). O card "Sua marca" monta-se
  só com respostas fechadas e uploads. Vitrine em
  `/vitrine/portal-telas/briefing?tela=…`; prints em
  `docs/design/prints/briefing/`.
- **Briefing, visão da equipe** (issue #108, Parte 2; `features/briefing/team-*`,
  `briefing-tab.tsx`, `briefing-editor.tsx`): aba `?aba=briefing` da ficha
  (para onde os avisos do sino apontam) com o status no topo (a sequência
  inteira, % respondido, prazo, último acesso e as obrigatórias que faltam),
  as respostas por bloco (`buildBriefingView`: o texto mostrado é a cópia
  `question_snapshot`; pergunta criada depois do envio não conta; desativada
  e respondida aparece marcada) com o resumo da IA em destaque, o estado da
  IA, as respostas fechadas legíveis (`describeAnswer`, que lê o
  formato `AnswerValue` de `flow-logic.ts`) e o áudio com a transcrição num
  clique. Áudios e arquivos usam as rotas do portal
  (`/api/briefing/audios/<id>` e `/api/briefing/arquivos?caminho=`; URL
  assinada de 1 h, e a equipe lê tudo pelo RLS do Storage). A equipe marca
  Imersão feita (só com o briefing enviado e as obrigatórias completas),
  Documento enviado e Validado, e pode voltar um passo (`setBriefingStatus`).
  Notas da imersão em `briefing_immersions`, ligadas a uma reunião do
  cliente no calendário (o registro em `meetings` é criado se faltar).
  Editor de perguntas em `/briefing/configuracao` (aba Configuração da
  central): blocos e perguntas do formulário ativo, criar, editar,
  reordenar e desativar, sem apagar; o bloco 0 (identificação) é fixo.
- **Central de briefings** (`/briefing`, menu Relacionamento;
  `briefing-central.tsx`, `central-logic.ts`, `central-nav.tsx`,
  `briefing-detail.tsx`): abas Briefings (padrão) e Configuração, por rota.
  A lista sai de uma consulta só (`getBriefingCentral`: `clients` com
  `client_briefings` → `briefing_answers` → resumo e áudios → transcrição
  embutidos, mais os formulários usados numa leitura) e as contas usam
  `buildBriefingView`, a mesma regra da aba da ficha (% respondido,
  obrigatórias que faltam); a IA mostra "falhou" se algo falhou e
  "pendente" se algo está na fila. Ordem (`compareBriefingRows`): enviado
  esperando a imersão, atrasado, em preenchimento, não enviado, preparando,
  e o resto na sequência. Filtro por status ("Pedem ação" = enviado ou
  atrasado) e busca sem acento. Computador: tabela densa (`bg-card-solid`);
  celular: cartões. Clientes ativos sem briefing ficam à parte, com
  "Preparar briefing" (`prepareBriefing`). Cada briefing abre em
  `/briefing/<cliente>` com a mesma `BriefingTab` da ficha; a aba
  `?aba=briefing` da ficha continua, e os avisos do sino seguem apontando
  para ela (`notify_briefing_team`). As ações do briefing revalidam
  `/briefing` (layout). Vitrine: `/vitrine/briefing-central` (e
  `/configuracao`, `/<cliente>`); prints em
  `docs/design/prints/briefing-central/`. Teste: `central-logic.test.mjs`.
- **Briefing, preparar e a Boop responder** (migration `*_briefing_prepare.sql`,
  `team-answer-editor.tsx`): status novo `preparing` (antes de `not_started`),
  que `briefing_locked`, `my_briefing_ids` e `my_open_briefing_ids` ignoram
  (o cliente não vê nada e o portal não trava); liberar muda para
  `not_started` com `released_at` de agora (`releaseBriefing`). A equipe grava
  respostas (política de insert) e arquivos no bucket `briefing` (política de
  insert na pasta de um briefing existente) por `saveTeamBriefingAnswer` e
  `createTeamBriefingUpload`, reaproveitando `QuestionInput` (com
  `allowAudio={false}`). `briefing_answers.filled_by_team` (e
  `team_filled_by`/`team_filled_at`) é gravado pelo trigger
  `prepare_briefing_answer`: a equipe marca; o cliente, ao gravar (confirmar
  ou mudar, inclusive um áudio), tira a marca e o histórico fica. No portal,
  `FlowAnswer.prefilled` mostra o selo; `prefilledBlockIds` e o passo
  `block_review` de `buildSteps` fazem a revisão rápida da etapa inteira.
  Vitrine: `/vitrine/briefing-preencher?marca=velmont|barbara` (ficha;
  `&editar=1` abre os campos) e `/vitrine/portal-telas/briefing?tela=boop`
  ou `boop-etapa` (`&marca=`), com a identidade real das duas marcas
  (`marcas.ts`, logos em `public/vitrine/briefing-preencher/`); prints em
  `docs/design/prints/briefing-preencher/`.
- **Transcrição e resumo do briefing** (Parte 3; migration
  `*_briefing_transcription.sql`, `features/briefing/{transcription,jobs,ai-*}.ts`):
  ao salvar um áudio, `queueBriefingAudio` (sessão do cliente) assina a URL
  (7 dias), guarda-a em `private.briefing_audio_sources` por
  `queue_briefing_audio` (confere o briefing aberto da conta; a equipe pode
  reenviar) e processa na hora com `after()`. O `pg_cron` (`briefing-process`,
  a cada minuto) chama `private.run_briefing_job` → `pg_net` →
  `/api/briefing/jobs` só quando há algo pendente (URL e segredo no Vault:
  `briefing_jobs_url`, `briefing_jobs_secret`). A rota pega os itens por
  `briefing_transcriptions_due`/`briefing_summaries_due` (`skip locked`),
  transcreve com OpenAI `gpt-4o-mini-transcribe` (pt), resume com
  `claude-haiku-5-5` (pergunta + texto + transcrições; expressões do cliente
  entre aspas, sem inventar) e grava por `…_done`/`…_failed`, todas com o
  segredo. Até 3 tentativas, com espera de 1 min por tentativa; 401/403
  adia sem gastar tentativa; sem `OPENAI_API_KEY`/`ANTHROPIC_API_KEY`, nada é
  pedido ao banco e os itens ficam pendentes. O resumo volta para pendente
  quando a resposta muda (texto, pular) ou ganha/perde áudio (triggers) e só
  roda com todos os áudios transcritos; `source_hash` evita chamar a IA se
  nada do que se resume mudou. Testes: `jobs.test.mjs` (APIs simuladas) e
  `transcription-sql.test.mjs` (Postgres local).
- **Análise do briefing inteiro** (migration `*_briefing_analysis.sql`,
  `features/briefing/analysis-{logic,source,actions}.ts`, `briefing-analysis.tsx`):
  só a equipe lê (`briefing_analyses`, uma linha por briefing, sem chave
  estrangeira; a política exige o briefing). Entra na fila pelo envio
  (trigger `briefing_submitted_analysis`) ou pelo botão "Gerar análise agora"
  / "Refazer análise" (`request_briefing_analysis`: equipe; antes do envio, só
  com 60% das obrigatórias). O mesmo cron `briefing-process`
  (`briefing_has_work` trocada) leva à rota, que por último pega
  `briefing_analyses_due` (só com as transcrições e os resumos daquele
  briefing assentados, ou depois de 15 min; travada volta em 10 min) e chama
  `claude-opus-5-5` por `fetch` com `output_config` (`effort: medium` e
  `format` com o JSON schema das seções), sem `temperature` nem prefill; o
  briefing vai entre marcas, como dado. Recusa (`stop_reason: refusal`)
  desiste com mensagem curta. A rota passou a ter `maxDuration` de 300 s e a
  análise só começa com 3 min de folga. `source_hash` (perguntas, respostas
  legíveis, falas; não o resumo) é calculado igual na ficha e no job: se não
  bate, a tela oferece "Refazer"; se bate no envio, guarda a anterior sem
  chamar a API. Seções: pontos importantes, posicionamento, contradições,
  lacunas (pulada, sem resposta, vaga, repete o exemplo), perguntas para a
  imersão e pilares; "Copiar como contexto" leva o texto limpo
  (`analysisToText`). Vitrine: `/vitrine/briefing-analise?aba=briefing&estado=`
  `pronta|gerando|parcial|desatualizada|falhou` (Doceria Flor de Açúcar);
  prints em `docs/design/prints/briefing-analise/`. Testes: `analysis.test.mjs`
  (API simulada) e `analysis-sql.test.mjs` (Postgres local).

### Busca geral (Ctrl/⌘ + K)

- Abre em qualquer tela, pelo atalho ou pelo botão **Buscar…** do topo (no
  celular, a lupa). No editor de processos, Ctrl/⌘ + K continua criando link.
- Sem texto: **Ações** (nova tarefa, projeto, reunião, documento, cliente,
  registrar comunicação, registrar decisão, novo lançamento, novo negócio,
  novo post, nova ideia de conteúdo, novo objetivo), as **visões salvas** e
  **Ir para** (as telas).
- A partir de 2 letras, sem acento: **Tarefas** (título e descrição; abertas
  primeiro), **Projetos**, **Reuniões** (título, cliente, assuntos,
  combinados, resumo e transcrição; das próximas, uma por série),
  **Decisões**, **Comunicações**, **Processos** (título, "para que serve" e,
  a partir de 3 letras, o texto), **Clientes** (nome), **Negócios** (título,
  empresa e contato; abre o negócio em `/comercial?negocio=<id>`),
  **Financeiro** (descrição), **Posts** (título e legenda, com o trecho da
  legenda encontrado; abre o post em `/conteudo?post=<id>`) e **Ideias**
  (título e notas; abre a ideia na visão Ideias, filtrada pelo cliente).
  Posts e Ideias vêm logo depois de Tarefas. Até seis resultados por grupo.
- ↑ ↓ navegam, Enter abre, Esc fecha.
- Links usados pela busca: `/tarefas?tarefa=<id>` abre o Sheet da tarefa;
  as telas com `?novo=<marca>` abrem o diálogo de criar; `/decisoes?q=` e
  `/comunicacoes?cliente=&q=` já abrem filtradas. O parâmetro de criar sai do
  endereço depois de usado.

## 8. Componentes principais

| Componente           | Papel                                                          |
| -------------------- | -------------------------------------------------------------- |
| `AppRail`            | trilho de ícones do computador: telas mais usadas, "Mais", Claude e a pessoa (conta, tema, sair) |
| `AppTabBar` / `PortalTabBar` / `MoreSheet` | no celular, o menu de baixo do admin e do portal e a folha "Mais" (8.2) |
| `PageContainer`      | moldura da tela (largura, margens) e a entrada suave ao trocar de tela (8.1) |
| `PageHeader`         | título, descrição e ações, com altura fixa (8.1)               |
| `PageToolbar` / `PageBody` | linha de filtros e o conteúdo, sempre no mesmo lugar (8.1) |
| `PageMeta`           | etiquetas e dados curtos na linha da descrição (páginas de detalhe) |
| `PageSkeleton` / `PageHeaderSkeleton` | os `loading.tsx`, com a geometria do cabeçalho e da linha de filtros |
| `TaskRow`            | linha de tarefa: checkbox, título e metadados compactos        |
| `TaskSection`        | grupo de tarefas com título, contagem e estado vazio           |
| `TaskSheet`          | detalhes e edição da tarefa no Sheet lateral                   |
| `NewTaskDialog`      | criação rápida (título, responsáveis, prazo) + campos opcionais |
| `TasksProvider`      | estado otimista das tarefas da tela + Sheet aberto             |
| `StatGrid`           | indicadores discretos (tela Hoje)                              |
| `ProgressMeter`      | barra + percentual + "X de Y"                                  |
| `AssigneePicker`     | escolha de responsáveis (uma ou mais pessoas, "Todos")          |
| `DueLabel`           | prazo relativo ("hoje", "amanhã", "venceu 24/09")              |
| `WeekView` / `MonthView` | calendário sem bibliotecas extras (CSS grid + date-fns)    |
| `MeetingsView` / `MeetingView` | lista de reuniões e página da reunião                 |
| `AgreementsCard` / `TopicsCard` | combinados e assuntos, com mudanças otimistas         |
| `TasksAgendaCard`    | pauta automática (por pessoa ou do cliente), ao vivo ou guardada |
| `TranscriptCard`     | transcrição recolhida, com busca e destaque                    |
| `DocsView` / `DocView` | biblioteca de processos e página do documento                 |
| `DocEditor`          | editor de blocos (BlockNote) com salvamento automático e conflito |
| `VersionsSheet`      | histórico de versões com visualização e restauração            |
| `GenerateTasksDialog` | itens do checklist → tarefas                                 |
| `ClientsView` / `ClientView` | lista de clientes e página do cliente                   |
| `ReviewCard`         | revisão mensal: saúde, checklist, notas, próximos passos       |
| `ReviewsDueCard` / `ClientsPulseCard` | revisões por fazer (Hoje) e clientes na weekly |
| `NextMeetingCompact` / `OpenAgreements` / `DocsToReview` | quadros da tela Hoje: próxima reunião, combinados em aberto e processos para revisar |
| `CommandPaletteProvider` / `SearchButton` | busca geral (Ctrl/⌘ + K) e o botão "Buscar…" do topo |
| `TaskTable` / `TaskBoard` | modos Tabela (ordenável) e Quadro (arrastar muda o status) de Tarefas |
| `SavedViewsBar`      | visões salvas da tela Tarefas (salvar, atualizar, renomear, excluir) |
| `ProjectsView` / `ProjectView` / `ProjectDialog` | lista, página e criação de projetos (modelos, repetir, checklist) |
| `ActivityFeed`       | histórico em frases ("mudou o prazo de 10/10 para 12/10") + comentários |
| `DecisionsView` / `DecisionsCard` / `DecisionDialog` | decisões: tela, cartão (reunião, cliente, projeto) e registro |
| `CommunicationsCard` / `CommunicationDialog` | registros de contato: cartão (cliente, projeto), registro e "Virar tarefa" |
| `ChannelsView` / `Conversation` / `ChannelDialog` | Comunicações: lista de canais, conversa (fio, pendentes, busca, menu) e novo canal, conversa direta, nome e participantes |
| `ThreadView` / `MessageItem` / `Composer` / `useThread` | o fio por dia, a mensagem (post, tarefa, resolver, editar) e o campo de escrever; `useThread` busca de novo a cada poucos segundos |
| `NotificationBell`   | sino do topo: contador, lista, "Marcar todas como lidas", som e aviso do navegador (liga e desliga por navegador); avisos na hora pelo Realtime |
| `PostSidePanel` / `ClientChannelCard` / `TodayRequestsCard` / `UnreadProvider` | chat do post (Cliente/Interno), canal na página do cliente, quadro do Hoje e as não lidas da barra lateral |
| `FinanceView` / `FinanceRows` / `FinanceDialog` | financeiro do mês, linhas com recebido/pago otimista, lançamento e recorrência |
| `ClientFinanceCard` / `ProjectFinanceCard` / `FinanceAlertCard` | financeiro na página do cliente, do projeto e na tela Hoje |
| `FinanceShell`       | cabeçalho e abas do Financeiro; o diálogo de lançamento compartilhado (`useFinanceDialog`) |
| `DreView` / `ProjectionView` / `ContractsView` / `LedgerView` / `ClosingView` / `SettingsView` | as abas do Financeiro |
| `DealsView` / `DealBoard` / `DealDialog` / `WinDialog` / `ClientDealsCard` | comercial: resumo do funil, filtros e lista; quadro com pré-venda e saída recolhíveis; negócio, ganhar (cliente, contrato e projeto) e o cartão no cliente |
| `ContentView` / `ContentCalendar` / `ContentBoard` / `UpcomingList` | Central de Conteúdo: calendário, quadro por etapa e próximos 7 dias, com filtros na URL |
| `ContentFeed` | preview do feed do Instagram de um cliente: perfil editável, grid 3:4, filtro e fixados |
| `PostDialog` / `ClientContentCard` / `TodayContentCard` | post (campos, textos por formato, tarefas das frentes, histórico) e os cartões no cliente e no Hoje |
| `IdeasBoard` / `IdeaDialog` / `ClientIdeasCard` | banco de ideias: a visão Ideias do Conteúdo, a ideia (com "Virar post") e o cartão no cliente |
| `ClientDocsCard` | documentos do cliente e os atalhos dos modelos de social media (página do cliente) |
| `MetricsView`        | Indicadores: período, comparação, áreas, KPIs, gráficos e o detalhe de cada número |
| `GoalsView` / `ObjectiveDialog` / `KeyResultDialog` | metas (OKRs) com progresso automático e sugestões de meta |
| `ReportBuilder` / `ReportView` | montar o relatório (período, recorte, seções) e a página para apresentar |
| `ManagementCard`     | quadro "Gestão" da tela Hoje                                   |
| `KpiTile`            | indicador: valor, variação colorida pelo sentido bom, tendência e alerta |
| `ColumnChart` / `LineChart` / `Sparkline` / `BarList` | gráficos em HTML/SVG, com tooltip, teclado (setas), legenda e clique para o detalhe |
| `PanelCard`          | cartão das páginas de detalhe (título, ação, conteúdo)          |
| `PortalSidebar` / `PortalTopbar` | menu lateral do portal (troca de cliente, telas, contadores, "Sair") e o topo com a seção ou o "voltar" (no celular, Calendário e Feed lado a lado) |
| `PortalAlertsProvider` | contadores do menu do portal (não lidas da Comunicação e avisos), pelo Realtime e por consulta |
| `PortalChannel` / `PortalNotificationList` / `StepReviewButtons` | Comunicação, Notificações e a resposta às etapas no portal |
| `ClientApprovalPanel` / `ClientApprovalBadge` / `ProjectApprovalsCard` | aprovação do cliente na tarefa, nas listas e na página do projeto (equipe) |
| `InternalBadge` | marca da mensagem interna no fio da equipe (o cliente não vê) |
| `PendingCard` / `ProjectsCard` / `MessagesCard` / `UpcomingCard` | quadros do Início do portal: o que espera o cliente, projetos, últimas mensagens e próximos posts |

### 8.1 Esqueleto das telas e transição

Toda tela do admin segue o mesmo esqueleto (`src/components/layout/page.tsx`),
para que, ao trocar de tela, o título, a linha de filtros e o primeiro bloco
fiquem sempre no mesmo lugar:

```
PageContainer   moldura: max. 1400px, centralizada; margens 16 / 24 / 40px
│               (celular / sm / lg) e topo 24 / 32 / 40px (celular / md / lg)
├─ PageHeader   altura fixa: título 24px (28px a partir de sm) numa linha só,
│               linha da descrição sempre reservada (20px), ações à direita
│               e alinhadas à base (no celular, abaixo do título)
├─ PageToolbar  opcional: filtros, busca e modos de ver, 24px abaixo do
│               cabeçalho, altura mínima de 36px; o grupo da direita usa ml-auto
└─ PageBody     o conteúdo, 24px abaixo do cabeçalho (ou da linha de
                filtros); 32px entre os blocos
```

Regras:

- **Largura:** a moldura é a mesma em todas as telas (sem `max-w-*` por
  tela). Um conteúdo de leitura (lista, formulário) limita a própria largura
  dentro do `PageBody`, alinhado à esquerda; o cabeçalho ocupa a moldura toda,
  então o título e as ações não mudam de lugar.
- **Cabeçalho:** só o `PageHeader`, sem cabeçalho próprio nas telas. O título
  é curto (o nome da tela, ou do item nas páginas de detalhe) e não quebra
  linha. As ações são a criação da tela (ex.: "Nova tarefa") e, no máximo,
  um atalho secundário; filtros e modos de ver vão no `PageToolbar`.
- **Detalhe:** as páginas de dentro (cliente, projeto, reunião) usam o mesmo
  cabeçalho, com as etiquetas (status, saúde, em foco) e os dados curtos na
  linha da descrição (`PageMeta`). O "voltar" fica no topo, ao lado do botão
  do menu (`AppTopbar`: a seção vira link nas sub-rotas, menos nas abas do
  Financeiro), para o título ficar na mesma altura das listas.
- **Exceções:** Processo (o título é editável no próprio texto; a linha de
  cima tem a área, o salvamento e as ações, na altura do título das outras
  telas) e Comunicações (tela cheia, com a lista de canais; só a entrada
  suave). Indicadores tem o período, a comparação e as áreas num painel de
  destaque logo abaixo do cabeçalho; Financeiro tem, abaixo do cabeçalho, as
  abas das seções. No Quadro do Comercial, a moldura ocupa a altura da janela e o
  quadro preenche o resto, sem rolar a página (`comercial/loading.tsx` tem
  a mesma geometria).
- **Seções:** `SectionTitle` (altura fixa de 24px) e 12px até o conteúdo.
- **Carregamento:** cada `loading.tsx` usa `PageSkeleton`
  (`components/layout/page-skeleton.tsx`: moldura, cabeçalho, linha de
  filtros opcional e corpo) com a geometria da tela; quando a tela chega,
  nada muda de lugar. O esqueleto só aparece depois de 140ms, com fade
  (`animate-skeleton-in`): numa tela rápida ele nem pisca. O genérico de `(app)` tem linha de filtros;
  Hoje, Tarefas, Calendário e Conteúdo têm o próprio; Clientes, Processos,
  Relatórios e as páginas de projeto e reunião, o sem linha de filtros.
- **Transição:** o `PageContainer` entra com `motion-safe:animate-page-in`
  (fade de 0 a 1 e subida de 6px em 300ms, desacelerando, `globals.css`).
  Anima quando a tela monta: troca de tela pelo menu, abrir um detalhe e o
  fim do carregamento. Filtros na URL e `router.refresh()` não animam (a
  moldura continua montada). O menu e o topo ficam no layout e não se mexem.
  Com "reduzir movimento" no sistema, não há animação. Telas fora do
  `PageContainer` (Comunicações, em tela cheia) usam a mesma classe na raiz.
- **Troca de visão na mesma tela** (Calendário | Quadro | 7 dias, Lista |
  Quadro, Mês | Semana, Todas | Minhas, abas do Financeiro e de Indicadores):
  só o miolo entra com o mesmo fade (`useViewFade` ou `ViewFade`, com a
  visão como chave); título, filtros e números ficam parados. Nada é montado
  de novo, então o estado das listas continua.
- **Barra de rolagem:** a área que rola reserva o espaço da barra
  (`scrollbar-gutter: stable`, do md para cima). Sem isso, no Windows a barra
  aparecia e sumia entre visões de alturas diferentes e a tela inteira, com o
  título, pulava para o lado.

Aplicação (issue #40): a base entrou no PR 1, as telas do admin no PR 2 e o
portal no PR 3. No portal, as telas já vinham no esqueleto (#46); o PR 3
trouxe os `loading.tsx` (`portal/` e `portal/calendario/`, antes a tela
anterior ficava parada até a nova chegar), as telas de erro e de "não
encontrado" na moldura e a linha do Calendário na ordem do admin (setas, mês
e "Hoje", que só aparece fora do mês atual). Comunicação e Notificações do
portal entram no esqueleto com as telas delas (PR 3 da issue #39). Mudanças de lugar no PR 2: Minhas/Todas (Hoje) e
Semana/Mês (Calendário) saíram das ações para a linha de filtros; em Tarefas,
as visões salvas ficam abaixo dos filtros; em Conteúdo e Comercial, os
filtros vêm antes dos números; em Reuniões, a busca vem antes da próxima
reunião. Reuniões, Metas e Relatórios usam `PageBody width="reading"`.

Levantamento antes do esqueleto (13/10/2026, 1440 e 1920px de janela; medido
no navegador, com o menu aberto). O título fica na mesma altura nas listas
(y = 97px) e com o mesmo tamanho, mas a moldura muda de largura por tela, o
primeiro bloco começa a uma distância diferente do cabeçalho e as páginas de
detalhe descem o título com o "voltar":

| Tela | Moldura | Título em 1920px (x) | Cabeçalho → 1º bloco | Filtros e modos de ver |
| --- | --- | --- | --- | --- |
| Hoje | 1240 | 504 | 32px (resumo) | Minhas/Todas nas ações |
| Tarefas | 1320 | 464 | 16px (visões salvas) | linha própria, 16px abaixo das visões |
| Projetos | 1240 | 504 | 28px | Em andamento/Todos em linha própria |
| Projeto | 1280 | 484 (y = 163) | 24px | "voltar" acima do título; cabeçalho próprio |
| Calendário | 1400 | 424 | 28px (semana) | Semana/Mês nas ações; navegação e legenda em linha própria |
| Reuniões | 1080 | 584 | 32px | busca dentro do conteúdo |
| Reunião | 1320 | — | — | "voltar" e anterior/próxima acima do título |
| Comercial | 1400 | 424 | 24px (números) | Quadro/Lista abaixo dos números |
| Conteúdo | 1400 | 424 | 24px (números) | modos e filtros abaixo dos números |
| Clientes | 1180 | 534 | 32px | — |
| Cliente | 1240 | 504 (y = 163) | 32px | "voltar" acima do título; cabeçalho próprio |
| Comunicações | tela cheia | 273 (18px) | — | título pequeno na coluna dos canais |
| Indicadores | 1320 | 464 | 24px | período em linha própria; Excel e relatório nas ações |
| Metas | 1100 | 574 | 32px | trimestre em linha própria |
| Financeiro | 1240 | 504 | 24px (abas) | abas; mês dentro de cada aba |
| Relatórios | 920 | 664 | 24px | — (sem ações) |
| Decisões | 1080 | 584 | 28px | busca e filtros em linha própria |
| Processos | 1180 | 534 | 32px | filtro na coluna da esquerda |
| Processo | 1240 | — | — | "voltar" com a área acima do título |

Em 1440px a diferença horizontal aparece nas telas mais estreitas (Reuniões,
Metas, Decisões e Relatórios: o título anda até 127px). O `loading.tsx`
genérico tinha outra altura de título (32px) e de descrição (16px) e o
primeiro bloco 32px abaixo.

Depois do PR 2, em todas as telas (menos Comunicações e Processo): título
em x = 297px (1440) / 424px (1920), y = 97px, e o bloco seguinte em y =
181px.

### 8.2 No celular: cara de aplicativo

Abaixo do `md` (768 px), o admin e o portal funcionam como um aplicativo
(issue #73). Do `md` para cima, nada muda.

- **Menu de baixo** (`components/layout/tab-bar.tsx`), no lugar do menu
  lateral, numa barra de vidro (`glass-surface`). Admin (`AppTabBar`): Hoje (com os pedidos
  de ajuste pendentes), Tarefas, Conteúdo, Comunicações (com as não lidas) e
  Mais. Portal (`PortalTabBar`): Início, Conteúdo (Calendário e Feed, que
  trocam pelo topo), Comunicação e Notificações (com os contadores) e Mais. O
  item ativo brilha no azul elétrico. O topo perde o botão do menu lateral.
- **Mais** (`MoreSheet`): folha de baixo com a conta (Minha conta), o resto
  do menu, a busca e o Claude (admin), a troca de cliente (portal), o tema e
  "Sair".
- **Altura do menu**: `--app-bottom-bar` (3,5rem mais a área segura), posta
  no layout. O conteúdo tem esse espaço embaixo, e o que fica preso embaixo
  (Aprovar e Pedir ajuste do post no portal, Comunicações) fica acima do menu.
- **Área segura**: `viewportFit: "cover"` no layout raiz; o menu de baixo,
  as folhas, o topo e o post em tela cheia usam `env(safe-area-inset-*)`. Com
  o iPhone deitado (que já é `md`), o corpo e o menu lateral se afastam do
  entalhe.
- **Diálogos viram folhas** que sobem de baixo (`DialogContent` e
  `AlertDialogContent`, com `MOBILE_SHEET`); os de formulário mantêm o rodapé
  com os botões no fim. Ficam de fora o post (tela cheia, #74) e a busca, que
  desce do topo (`sheetOnMobile={false}`). Os painéis laterais (tarefa,
  evento, Claude) já ocupam a tela toda.
- **Toque**: botões (`Button`, `Toggle`, o fechar dos diálogos, a busca e o
  sino do topo) têm área de toque de 44 px pela classe `touch-target`
  (`globals.css`), sem mudar o tamanho que se vê; campos com letra de 16 px
  (#70); nada fica só no passar do mouse (as ações das mensagens abrem ao
  segurar a mensagem, `hooks/use-long-press.ts`).
- **Teclado**: `VisualViewportVars` (`components/layout/visual-viewport.tsx`,
  no layout raiz) põe no `<html>` a altura e o topo da parte visível da tela
  com o teclado aberto (`--vv-height`, `--vv-top`) e a área segura de baixo
  (`--vv-safe-bottom`, zero com o teclado aberto). As conversas em tela
  cheia e o post em tela cheia usam essas variáveis, para o campo de
  escrever subir com o teclado sem zoom (#70 continua valendo).
- **Comunicação estilo WhatsApp** (admin e portal):
  - **Lista** (`MobileChannelList` em `channels/channel-list.tsx`; no portal,
    `ConversationList` em `app/portal/comunicacao/page.tsx`): todas as
    conversas, a mais recente primeiro, com a foto, o nome, a última
    mensagem ("Você:" ou o primeiro nome nos canais com várias pessoas), a
    hora (`listTimeLabel`: hora hoje, "Ontem", dia da semana, `dd/MM`) e as
    não lidas. No admin, busca pelo nome, filtros (Não lidas, Pendentes,
    Arquivadas) e o botão de nova conversa (folha com equipe, cliente ou
    canal novo). A última mensagem de cada canal vem de uma consulta só
    (`getChannelPreviews` e `getPortalConversationPreviews`), só leitura.
  - **Conversa em tela cheia**: topo com voltar, foto e nome (no admin, os
    pendentes num botão); balões com a "pontinha", a hora dentro do balão e,
    nas próprias mensagens do admin, os tiques do "Visto por" (#61): ✓ ainda
    ninguém leu, ✓✓ azul alguém leu (`readersByMessage`); nas conversas a
    dois, sem foto e nome em cada balão. Abre na última mensagem e continua
    no fim quando a tela muda de tamanho (teclado, imagens).
  - **Campo** preso embaixo: "Mensagem", botão redondo de enviar (não fecha
    o teclado) e "+" com Pedido de ajuste e Interno, que aparecem como
    etiquetas acima do campo. No celular, Enter pula linha; envia pelo botão.
  - **Segurar a mensagem** abre a folha "Mensagem" (`MessageActionsSheet`):
    o texto, quem viu e as ações do menu "…" do computador (virar tarefa,
    resolver, pedido de ajuste, interna, editar, apagar), mais "Copiar
    texto". Vale no canal, nas conversas diretas, no chat do post e na
    conversa do projeto.
  - No portal, a lista fica no lugar das abas (`?conversa=equipe` ou o id
    da conversa direta abre a conversa); o chat do post e do projeto no
    portal ganham os mesmos balões.
- **Largura**: `scripts/check-mobile-width.mjs` confere o `scrollWidth` de
  todas as rotas em 360, 390 e 430 px (veja o README).

## 9. Definições de negócio

- **Fuso:** `America/Sao_Paulo`. "Hoje" é sempre a data em Curitiba, mesmo
  com o servidor em UTC.
- **Semana:** segunda a domingo (igual ao plano: "Semana 1 — 28/09 a 04/10").
- **Atrasada:** não concluída e prazo antes de hoje.
- **Hoje:** não concluída e prazo = hoje.
- **Esta semana:** não concluída, prazo depois de hoje e até domingo.
- **Depois:** prazo depois deste domingo. **Sem prazo:** sem data.
- **Concluídas na semana:** `completed_at` entre segunda e domingo da semana
  atual.
- **Progresso da semana:** entre as tarefas com prazo nesta semana, quantas
  estão concluídas.
- **Progresso do projeto:** entre as tarefas do projeto, quantas estão
  concluídas (a equipe toda). **Próxima entrega:** o prazo mais próximo, de
  hoje em diante, entre as tarefas abertas; as vencidas contam como
  atrasadas. **Em foco:** projetos fixados e abertos (planejado, em
  andamento ou pausado); em andamento primeiro e, dentro do status, o prazo
  mais próximo.
- **Financeiro:** um item é do mês do vencimento. Recebido/pago = tem data de
  pagamento; **em atraso** = vencido antes de hoje, sem pagamento e não
  pulado (recorrências: até 12 meses para trás). Previsto do mês = tudo o
  que vence nele, menos os pulados. Resultado = recebido − pago. Fee mensal
  do cliente = soma das receitas recorrentes ativas no mês. Recorrência com
  dia 31 vence no último dia dos meses mais curtos.
- **Pedido em aberto:** comunicação do tipo Pedido sem tarefa ligada.
- **Histórico:** mudanças da mesma pessoa no mesmo item se juntam (2 minutos
  depois de criar; 10 minutos entre edições).
- **Pauta da reunião:** "atrasadas" são as abertas com prazo antes de hoje;
  "até domingo" vai de hoje até o domingo da semana da reunião (com cliente,
  pelo menos duas semanas); "concluídas desde" conta `completed_at` a partir
  da reunião anterior da série (ou dos 7 dias anteriores).
- **Combinado em aberto:** o que virou tarefa segue o status da tarefa; o
  resto, o próprio "feito".
- **Processo para revisar:** status "Revisar", ou "Em vigor" com a próxima
  revisão (última revisão + período) vencida.
- **Revisão do cliente:** uma por mês para cada cliente ativo com revisão
  mensal. Vence no `review_day` do mês. Situação: feita (concluída), em
  andamento (começada), pendente (não começada, ainda no prazo) ou atrasada
  (não concluída depois do vencimento).
- **Saúde do cliente:** a da revisão mais recente que tem saúde marcada.

Gestão (dinheiro em centavos; o sinal vem da linha):

- **Receita bruta (faturamento):** receitas de cliente + outras receitas, no
  regime de caixa (data de recebimento; no mês atual e nos futuros, também o
  que vence). Aporte de sócio não é receita.
- **DRE:** receita bruta − imposto (alíquota × receita) − taxas do gateway −
  custos diretos = **margem de contribuição**; − custos fixos − outras
  despesas = **resultado**. Margem líquida = resultado ÷ receita.
- **Situação do mês no DRE:** fechado (conferido com o extrato), realizado
  (mês passado), parcial (mês atual) ou previsto (futuro).
- **MRR:** soma das receitas recorrentes de clientes que valem no mês.
  **Clientes com contrato:** os que têm alguma. **Ticket médio:** MRR ÷
  clientes. **MRR novo/perdido:** contratos que começaram ou terminaram.
- **Margem por cliente:** MRR − imposto − taxa média − custos diretos
  recorrentes do cliente.
- **Saldo em conta:** saldo inicial + entradas − saídas − taxas pagas, até o
  dia. **Caixa mínimo:** meses de custo fixo × custos fixos do mês.
- **Divisão do resultado:** resultado negativo → sai do caixa; caixa abaixo
  do mínimo → tudo para o caixa; senão caixa %, reinvestimento % e o resto
  para o pró-labore, dividido pelos sócios.
- **Receita necessária:** (sócios × alvo de pró-labore ÷ % do pró-labore +
  custos fixos) ÷ (1 − imposto − taxa média − custo direto % da carteira).
- **A receber em atraso:** receitas vencidas e não recebidas (por idade:
  até 30, 31–60, 61–90, mais de 90 dias). **Inadimplência:** do que venceu
  no período, quanto segue sem pagamento.
- **Projeção:** 12 meses pelos contratos (até o fim de cada um), custos
  fixos e lançamentos agendados, com a mesma divisão do resultado.
- **Valor do contrato (negócio):** pontual + mensal × meses (sem prazo, 12).
  **Ponderado:** valor × chance de fechar (padrão por etapa: lead 10%,
  contato 20%, proposta 40%, negociação 60%).
- **Funil do período:** negócios que chegaram no período, contados pela
  etapa mais longe que alcançaram. **Taxa de ganho:** ganhos ÷ (ganhos +
  perdidos) fechados no período. **Conversão de leads:** dos que chegaram no
  período, quantos já foram ganhos. **Ciclo de venda:** dias da chegada ao
  ganho.
- **Período dos indicadores:** mês, trimestre ou ano; o período em andamento
  soma o realizado e o que vence até o fim dele. Comparação com o período
  anterior ou com o mesmo período do ano passado.
- **Progresso de um resultado-chave:** (atual − base) ÷ (meta − base). A base
  padrão é zero para somas no período e o valor no começo do período para
  saldos e proporções. O **esperado** é a fração do período que passou; a
  situação é "no ritmo" até 10 pontos abaixo dele, "atenção" até 30 e
  "atrasada" além disso. O progresso do objetivo é a média dos resultados
  (cada um limitado a 100%).

## 10. Decisões técnicas importantes

1. **Visual: escuro profundo, brilho azul e vidro (repaginada de nov/2026).**
   Veja 10.1. Antes era uma base neutra com a cor da marca só em detalhes
   (5–10% da interface); a pessoa pediu um painel "absurdo de lindo", para a
   equipe e para os clientes, e essa regra deixou de valer. Vermelho, verde e
   laranja continuam reservados para atrasado, concluído e atenção. Logo: o
   "olhar" oficial, o mesmo SVG do favicon do site, sem redesenho.
2. **Sem cache do Next (`cacheComponents` desligado).** As telas dependem da
   sessão e mudam o tempo todo. Renderização dinâmica é simples e correta
   para três usuários.
3. **Otimismo só onde importa.** Concluir tarefa é instantâneo. Criar e editar
   mostram estado de envio e confirmam em cerca de 100–300 ms.
4. **Tarefa recém-concluída fica no lugar.** Ela aparece riscada até a próxima
   carga da tela. Isso evita que a lista "pule", e o toast oferece
   "Desfazer".
5. **Calendário sem biblioteca.** Semana e mês em CSS grid com date-fns cobrem
   o que foi pedido. Bibliotecas completas seriam pesadas e difíceis de
   deixar com a cara do produto.
6. **Recorrência editada como série.** Editar a reunião semanal altera todas
   as ocorrências. Exceções (pular um feriado, por exemplo) ficam para depois.
7. **shadcn/ui:** o registry oficial estava bloqueado no ambiente de
   desenvolvimento. Os componentes foram copiados do repositório oficial
   (estilo new-york v4), que é o mesmo código que o CLI instala. O
   `components.json` está configurado, então `npx shadcn add` funciona
   normalmente na máquina de vocês.
8. **Região:** Supabase em São Paulo (`sa-east-1`) e funções da Vercel em
   `gru1` (`vercel.json`), para reduzir latência.
9. **Tema claro e escuro:** Claro, Escuro ou Sistema no menu da pessoa
   (admin e portal). A escolha fica no `localStorage` (`boop-theme`; sem
   escolha, vale o do sistema). Um script no `<head>` do layout raiz
   (`THEME_SCRIPT`, em `src/lib/theme.ts`) põe a classe `dark` no `<html>`
   antes da primeira pintura, então a página não pisca; `useTheme`
   (`src/hooks/use-theme.ts`) troca na hora e acompanha o sistema e as
   outras abas (toasts e editor dos Processos seguem o tema). A paleta
   escura está em `globals.css` (`.dark`), só nas telas: na impressão vale
   sempre o claro. Cores sempre por token; os novos: `attention-*`
   (avisos e pedidos de ajuste, em âmbar), `tint-foreground` (texto sobre os
   fundos suaves da marca), `success-strong`, `priority` e `overlay`. A
   paleta de identificação dos clientes (`post-meta.tsx`) usa as variantes
   `dark:` do Tailwind.
10. **Layout responsivo por container query.** A linha de tarefa e o
    calendário se adaptam à largura do próprio bloco, não à da tela. Por
    isso a mesma linha funciona na lista larga de Tarefas e na pauta das
    Reuniões.
11. **Estado na URL quando é uma "visão"** (filtros de Tarefas, semana/mês e
    data do Calendário). Preferências pessoais simples, como Todas/Minhas na
    tela Hoje e a sidebar recolhida, ficam em cookie.
12. **Busca geral sem índice novo.** Com o volume da Boop, títulos e nomes são
    filtrados no servidor (sem acento) a cada busca, e os textos longos
    (processos, resumos e transcrições) usam a busca do Postgres que já
    existia. É uma Server Action só (`searchEverything`), com a sessão da
    pessoa e o RLS, chamada 220 ms depois da última tecla.
13. **Criar pela busca com `?novo=`.** A busca leva à tela certa com
    `?novo=<marca>`, e a própria tela abre o diálogo dela (uma vez por marca)
    e limpa o endereço (`useUrlTrigger`). Cada tela continua dona do seu
    diálogo; a busca não duplica formulários.
14. **Um registro, vários lugares.** Decisões, comunicações e financeiro têm
    uma tela própria e um cartão (`DecisionsCard`, `CommunicationsCard`,
    `ClientFinanceCard`/`ProjectFinanceCard`) reaproveitado nas páginas de
    reunião, cliente e projeto, com os vínculos já preenchidos. O mesmo
    registro aparece onde importa, sem telas paralelas.
15. **Financeiro calculado em funções puras.** Com o volume da Boop, a tela
    busca lançamentos e recorrências e calcula meses, atrasados e totais em
    `features/finance/logic.ts`; o banco guarda só o que alguém registrou.
    Marcar como recebido/pago é otimista (`useOptimistic`).
16. **Quadro com arrastar e soltar nativo** (HTML, sem biblioteca). Soltar em
    Feito conclui a tarefa pelo mesmo caminho do checkbox (com "Desfazer").
    Onde arrastar não funciona (alguns celulares), o status muda pelo Sheet.
    As peças dos quadros (Comercial, Conteúdo e Tarefas) ficam em
    `components/kanban.tsx`: `KanbanBoard`, `KanbanColumn` (cabeçalho fixo e
    a lista rolando por dentro), `KanbanRail` (coluna recolhida),
    `KanbanCard` (arrastar, brilho e entrada) e `useKanbanDrop`.
17. **Todo número leva à origem.** Cada indicador tem as linhas que o formam
    e um link para a tela de dados com os filtros certos (`/financeiro/
    lancamentos?mes=…&conta=…`, `/comercial?negocio=…`, `/tarefas?…`). Nas
    tabelas e gráficos do financeiro, clicar num valor abre os lançamentos.
18. **Gráficos acessíveis e sóbrios.** Paleta validada para contraste
    (azul principal, azul claro para o previsto, laranja para a segunda
    série), um eixo só, colunas finas, linha tracejada só para referência
    (caixa mínimo), legenda quando há duas séries, tooltip, navegação pelas
    setas e tabela equivalente onde o valor exato importa. Eixos em "R$ X
    mil" formatados à mão para o servidor e o navegador mostrarem o mesmo
    texto.
19. **Relatório = os mesmos componentes, numa página limpa.** `/relatorio`
    fica fora do layout com sidebar, usa o mesmo catálogo e os mesmos
    gráficos (versões prontas, sem funções vindas do servidor) e tem CSS de
    impressão (A4 deitado, sem quebrar blocos no meio).
20. **Posts nas listas sem os textos longos.** Cada post pode ter vários KB
    de texto (slides, roteiro, legenda), e ele aparece em quatro telas.
    `getContentPosts` busca só o resumo (`PostSummary`) e o diálogo lê o
    post inteiro ao abrir (`loadPost`). A consulta traz tudo o que não foi
    publicado, os sem data e os publicados dos últimos 180 dias, longe do
    limite de 1.000 linhas; um post mais antigo ainda abre por
    `/conteudo?post=<id>`.
21. **Posts e ideias na busca geral, sem coluna de busca nova.** Legendas e
    notas são filtradas sem acento no servidor do app, junto com os
    títulos, como os outros grupos. `getPostsForSearch` lê título e
    legenda dos 1.000 posts editados por último (inclusive publicados
    antigos, que as telas não carregam). A ideia abre por
    `/conteudo?cliente=<id>&ver=ideias&ideia=<id>`, como `?post=` abre o
    post.

22. **Conversa sem Realtime nem Supabase no navegador; o sino, na hora.** A conversa aberta
    (canal ou chat do post) chama uma Server Action com a sessão da pessoa
    a cada 4 segundos, com a aba visível (e ao voltar para ela); só a
    resposta mais nova vale, e a mensagem enviada aparece na hora. A lista
    de canais pergunta as contagens a cada 15 segundos e a barra lateral, a
    cada 30 (`channel_counts()`). O sino é a exceção: o aviso precisa chegar
    na hora (pedido: no máximo 5 s). O navegador escuta pelo Realtime as
    linhas novas e as lidas de `notifications` da pessoa e, ao receber o
    sinal, busca a lista pela Server Action, como as outras telas; com o
    Realtime no ar, ainda confere a cada minuto e, sem ele, pergunta a cada
    10 segundos (também com a aba em segundo plano, para o aviso do
    navegador). O cliente do Supabase do navegador não tem auth: o token é o
    da sessão (o mesmo do cookie), entregue por `getRealtimeToken` e pedido
    de novo perto de vencer; a biblioteca só carrega depois da página. Só o
    que chega depois de a aba abrir toca o som (liberado no primeiro clique
    na página), e com várias abas só uma anuncia cada aviso
    (`localStorage`). Escrever, editar e resolver não recarregam
    o app (o fio busca de novo); criar tarefa e mudar canais recarregam.
    Lido = a hora da mensagem mais nova que a pessoa viu, enviada como veio
    do banco (microssegundos). O portal segue a mesma regra: a Comunicação pergunta a
    cada 5 segundos com a aba visível, e os contadores do menu escutam os
    avisos da conta pelo Realtime (`client_notifications`, mesmo
    `listenToNotifications`, com o token do portal) e, sem ele, perguntam a
    cada 30 segundos.

23. **Transição entre telas em CSS, não com View Transitions.** O Next 16
    traz o `<ViewTransition>` do React, mas a foto da tela antiga não respeita
    o recorte da área que rola: rolada, ela passaria por cima do topo durante
    a animação, e a camada da transição segura os cliques. Uma animação de
    entrada curta no `PageContainer` (montado de novo a cada tela) é mais
    simples, funciona em todos os navegadores, também suaviza a chegada da
    tela depois do esqueleto e não anima filtros nem `router.refresh()`.

### 10.1 Sistema visual (repaginada de dez/2026)

Referências em `docs/design/referencias/`; prints em `docs/design/prints/`.
Tudo em tokens de `src/app/globals.css`, nos dois temas. Nada de cor fixa nas
telas.

Em dez/2026 a pessoa pediu o visual de um painel minimalista de ferramenta
(cinzas neutros, moldura arredondada com grade de pontos, trilho de ícones,
letreiro de pontos), com as cores da Boop e o menu só com o que é mais usado.
O que mudou em relação à repaginada de nov/2026:

- **Casca do admin:** a moldura (`ADMIN_FRAME_CLASS` em `shell-classes.ts`:
  `bg-shell` + `dot-grid`, cantos de 2rem) guarda o trilho de ícones
  (`AppRail`, só no computador) e as telas. No trilho: a marca num círculo
  azul-marinho, a pessoa (conta, tema e "Sair"), as telas mais usadas
  (`RAIL_ITEMS` em `nav-items.ts`: Hoje, Tarefas, o caminho do cliente
  (Onboarding, Briefing, Estratégia, Conteúdo e Ongoing), Studio, Clientes,
  Calendário e Comunicações; em janela baixa os botões encolhem), o "Mais" (as outras telas em blocos, agrupadas,
  e as visões salvas de tarefas) e o Claude. Nenhuma tela saiu: só ficaram
  dentro do "Mais". O topo (`AppTopbar`) tem a seção num cartão com o ícone
  num quadradinho escuro, a busca, o sino e a pílula escura da equipe com o
  "+" de nova tarefa. O portal continua com o menu lateral (`PortalSidebar`),
  sobre a mesma moldura com pontos. No celular, nada mudou de lugar.
- **Cores:** cinzas neutros no claro (fundo `#C6C7CA`, moldura `#DADBDE`,
  cartões de vidro branco) e preto neutro no escuro (fundo `#040405`,
  moldura `#0C0C0E`), sem o tom azulado nem os brilhos dos cantos. O azul
  entra no que está ativo, no botão principal, no progresso e nos painéis de
  destaque (`hero-aurora`: o vidro cinza que vira azul embaixo, com um
  reflexo na diagonal). `--dot` é a cor dos pontos da grade.
- **Tipografia:** `emphasis` passou a ser Doto (letreiro de pontos redondos,
  eixo `ROND`, `--font-dot`); `display-number` é Poppins 500 justa; `eyebrow`
  é Geist Mono (`--font-mono`). A Instrument Serif saiu.

O resto desta seção continua valendo (onde fala em brilhos, serifada ou
lavanda, leia o que está acima).

- **Fundo:** `.app-backdrop`, uma camada fixa atrás de tudo (no
  `layout.tsx` da raiz) com os brilhos azuis dos cantos (gradientes radiais)
  e um ruído bem fraco. Fica numa camada própria: não repinta ao rolar.
  Escuro `#0B0D12`; claro, lavanda `#E9EDF8` com brilhos azul e lilás.
- **Azuis:** `brand` `#2B8FD9` (o azul da Boop: progresso e dados); `glow`
  `#3D7EFF` (o elétrico: brilhos, item ativo, foco, indicadores);
  `primary` `#2F6BF0` (botão principal, texto branco com 4,7:1);
  `brand-ink` (`#1E56C8` no claro, `#8AB8FF` no escuro) quando o azul é texto;
  `--gradient-brand` vai do brand ao glow (barra de progresso).
- **Vidro em três níveis:** `shell` (o painel das telas, `SidebarInset`),
  `card` (cartões e listas, translúcido, sem desfoque; a regra
  `.bg-card.border` põe a borda clara e o brilho no topo) e `glass` /
  `glass-strong` (com desfoque: `glass-panel` nos painéis de destaque,
  `glass-surface` no topo do celular, no menu de baixo, nas folhas, nos
  diálogos e nos menus). O desfoque só vai em superfícies grandes; tabela
  densa usa `card-solid`. `--background` continua opaco (telas cheias no
  celular e fundos de campo).
- **Tipografia:** Inter no texto; Poppins (500) nos títulos; Instrument Serif
  itálica (`--font-serif`, via `next/font`) na palavra de ênfase
  (`emphasis`, ou `<em>` dentro do `PageHeader`) e nos números grandes
  (`display-number`); `eyebrow` para rótulos de 11 px em caixa alta e
  espaçados.
- **Peças:** botão `primary` com brilho, `outline` e `glass` de contorno
  fino, `size="circle"` (o redondo da seta); `Badge` `pill`, `seal` (selo
  branco) e `glass`. Uma peça para cada papel, a mesma no admin e no portal:
  - **Destaque de topo:** `HeroPanel` (`components/hero-panel.tsx`), o
    `glass-panel` de uma tela, com `light="corner"` (luz azul do canto:
    Financeiro, Indicadores, Metas, projeto), `"aurora"` (faixas verticais:
    Hoje e Início do portal; o login tem a sua) ou `"none"` (a tela põe a
    própria luz, como o âmbar do financeiro do portal com atraso).
    `HeroEyebrow` é a pílula de contorno com o ponto azul (a data, o
    cliente, o período).
  - **Números grandes:** `StatGrid` (`components/stat-grid.tsx`), em
    cartões (`variant="cards"`, topo de Conteúdo, Comercial e cliente) ou em
    linha (`variant="line"`, linha-guia fina: dentro do `HeroPanel` e no
    cabeçalho do portal; `size="lg"` nas aberturas). Texto passa pelo
    `DisplayValue` (`components/display-value.tsx`: "R$", centavos e unidade
    menores, sem mudar o valor). `KpiTile` continua à parte, porque traz
    variação e tendência (`display` é o número grande das telas de gestão).
  - **Vazio:** `EmptyPanel` (`components/empty-panel.tsx`), com `compact` e
    `framed={false}` dentro de um cartão.
  - **Abas em pílula:** `PillTabs` (seções do cliente); filtros e modos de
    ver usam `SegmentedControl`.
  - **Cabeçalho:** `PageHeader` no admin (altura fixa, título numa linha);
    `PortalHeader` no portal (título grande que quebra linha, pílula do
    cliente e números ao lado), que são papéis diferentes.
- **Telas de gestão (lote 2C):** `KpiTile` ganhou `display` (número grande);
  os gráficos usam o gradiente do azul da marca ao elétrico e a segunda
  série neutra (o laranja fica para status). `MonthTitle`/`PeriodTitle` põem
  o mês na serifada itálica. O relatório (`/relatorio`) tira o tema escuro
  na hora de imprimir.
- **Editor dos Processos (BlockNote):** o CSS mora em `globals.css`
  (`.boop-editor`): texto em Inter 15 px, títulos em Poppins, cursor, foco,
  seleção e links no azul; os menus do editor (o "/", a barra de formatação,
  o menu do bloco) usam o mesmo vidro dos menus do app, com o item ativo em
  `brand-soft`.
- **Quadros:** a coluna é um fundo rebaixado (`--board`: lavanda um tom
  abaixo no claro, quase preto translúcido no escuro) e o cartão é sólido e
  mais claro (`--board-card`), para o cartão se separar bem do fundo. As
  colunas e as listas longas usam `scrollbar-soft`: sem a barra grossa do
  sistema, só um fio que aparece ao passar o mouse. Movimento dos quadros
  (`kanban.tsx` e o bloco `kanban-*` do `globals.css`): na entrada, as
  colunas sobem uma a uma e os cartões em cascata (CSS, enquanto o quadro
  tem `data-kanban-intro="true"`, 1,6 s); depois, a coluna que abre se
  desdobra (`clip-path`), a faixa que recolhe aparece de lado e os cartões
  novos surgem (Web Animations, ao montar). Ao arrastar, a imagem é uma
  cópia inclinada e o lugar do cartão fica tracejado; a coluna de destino
  pulsa (`kanban-over`); ao soltar, o cartão voa do ponto onde foi solto
  até o lugar dele e acende o anel `data-kanban-landed`. O cartão tem um
  brilho que segue o mouse (`--spot-x`/`--spot-y`) e os números usam
  `CountUp` (`components/count-up.tsx`). Com "reduzir movimento", nada se
  move.
- **Movimento:** `--ease-glide` e `--ease-swift`, tempos de 150, 240 e 480 ms;
  tudo com `motion-safe:` ou `prefers-reduced-motion`.
- **Reduzir transparência:** com `prefers-reduced-transparency`, os tokens de
  vidro viram sólidos, os brilhos e a aurora somem e não há desfoque.
- **Vitrine** (`/vitrine`, só em desenvolvimento; em produção, `notFound()`):
  as peças e as telas Hoje, Início do portal e Tarefas com dados de exemplo
  (`src/app/vitrine/fixtures.ts`), sem consultar o banco. A página
  `/vitrine` leva aos índices de cada lote: `/vitrine/admin-a` (Tarefas,
  Projetos, Calendário e Reuniões, exemplos em `admin-a/fixtures.ts`),
  `/vitrine/admin-b`, `/vitrine/admin-c` e `/vitrine/portal-telas`. As telas de gestão
  (lote 2C: Indicadores, Metas, Financeiro, Relatórios, Decisões e Processos)
  ficam em `/vitrine/admin-c`, com os exemplos em
  `src/app/vitrine/admin-c/fixtures.ts`. As outras telas do portal ficam em
  `/vitrine/portal-telas` (exemplos em `exemplos.ts`, ao lado): cada tela do
  portal é uma view com props (`features/portal/*-view.tsx`), e a página só
  busca os dados. A casca da vitrine
  usa as mesmas classes do admin e do portal
  (`components/layout/shell-classes.ts`).
  As telas de relacionamento (Conteúdo, post, Clientes, cliente,
  Comunicações e Comercial) ficam em `/vitrine/admin-b`, com os exemplos em
  `admin-b/fixtures.ts`; as leituras que buscam pelo servidor ao abrir
  (conversa, textos do post, publicação e desempenho) vêm de
  `DemoLoadersProvider` (`lib/demo-loaders.tsx`), que fora da vitrine não
  existe.

## 11. Plano de implementação

### Etapa 1 — protótipo visual ✅

Scaffold, domínio, layout, as quatro telas com dados em memória, estados de
loading/vazio/erro e responsivo. Aprovada visualmente.

### Etapa 2 — V1 real ✅

1. Refinamentos de identidade: logo oficial, cor da marca nos detalhes,
   Poppins nos títulos; "Minhas" como padrão e progresso do plano em
   destaque na tela Hoje.
2. Supabase: organização "Boop", projeto `boop-admin` (`sa-east-1`),
   migration com schema, trigger e RLS; três contas e seed com os dados reais
   (sem nada de demonstração).
3. `@supabase/ssr`: sessão no `proxy.ts`, login e logout reais, queries e
   Server Actions no banco; mock removido; tipos gerados do banco.
4. Vercel: projeto `boop-admin` ligado só a este repositório, variáveis de
   ambiente, deploy de produção e domínio `admin.deumboop.com.br`.

### Etapa 3 — sair do Notion: tudo num lugar só ✅

1. **Reuniões** ✅: weekly e reuniões com clientes, pauta automática,
   assuntos, combinados que viram tarefa, resumo e transcrição com busca.
   Visita diária ao banco para o Supabase gratuito não pausar.
2. **Processos** ✅: documentação interna com editor de blocos, modelos e
   sugestões, responsável, revisão periódica, versões com restauração, busca
   no texto, imagens privadas; organizada por área e por cliente; checklists
   viram tarefas.
3. **Clientes** ✅: cadastro completo no portal, semáforo de saúde, revisão
   mensal (checklist, notas, próximos passos que viram tarefas, histórico),
   página do cliente reunindo tarefas, reuniões e processos; revisões por
   fazer na tela Hoje e na weekly.
4. **Unificação** ✅: busca geral (Ctrl/⌘ + K) em tarefas, reuniões,
   processos e clientes, com ações rápidas; tela Hoje como painel do dia
   (próxima reunião, combinados em aberto, revisões de clientes e processos
   para revisar); links que abrem a tarefa ou o diálogo de criar.

### Etapa 4 — operação real ✅

1. **Projetos** no lugar do plano: de cliente ou internos, com status,
   responsável, prazo, foco, progresso pelas tarefas e página própria.
   **Modelos** (site, identidade, social media, tráfego pago, plano interno),
   repetir outro projeto ou usar o checklist de um processo.
2. **Tarefas** em Lista, Tabela e Quadro, filtro por projeto e **visões
   salvas** da equipe (também no menu lateral).
3. **Histórico** (quem mudou o quê, gravado pelo banco) e **comentários** nas
   tarefas e nos projetos.
4. **Decisões** como registro próprio (em vigor ou revogadas), nas reuniões,
   clientes e projetos.
5. **Comunicações** com clientes (pedidos, aprovações, retornos) que viram
   tarefas.
6. **Financeiro básico**: receitas e despesas, fees e assinaturas mensais,
   atrasados, resultado do mês e histórico; resumo no cliente, no projeto e
   na tela Hoje.
7. Busca geral e menu lateral com tudo isso.

### Etapa 5 — gestão ✅

1. **Financeiro gerencial** com a lógica da planilha "Financeiro - Boop":
   categorias gerenciais, taxa do gateway, DRE mês a mês, projeção de 12
   meses, divisão do resultado, receita necessária, contratos e margem por
   cliente, extrato filtrável, fechamento do mês e parâmetros.
2. **Comercial**: funil (lead → ganho/perdido), quadro e lista, origem,
   valor mensal e pontual, chance, motivo de perda; ganhar cria cliente,
   contrato e projeto.
3. **Indicadores**: financeiro, comercial e operacional por mês, trimestre
   ou ano, com comparação, tendência, gráficos e detalhamento até a origem.
4. **Metas (OKRs)** com resultados-chave ligados aos indicadores e progresso
   automático.
5. **Relatórios**: Excel com fórmulas e relatório para apresentar,
   escolhendo período, recorte e seções.
6. Integrações: quadro "Gestão" na tela Hoje, financeiro e negócios na
   página do cliente, busca e ações rápidas para negócios e metas.

### Próximos passos

1. Cada pessoa troca a senha temporária.
2. Confirmar com o contador a alíquota (6% é premissa da planilha) e marcar
   "Confirmada" em Parâmetros.
3. Se quiserem o histórico da planilha no sistema: importar os lançamentos
   de setembro e outubro (contratos, custos e recebimentos) em vez de
   recriá-los à mão.

## 12. Infraestrutura e variáveis de ambiente

| Peça        | Onde                                                                 |
| ----------- | -------------------------------------------------------------------- |
| Banco/Auth  | Supabase, organização "Boop", projeto `boop-admin` (`zqugfixszhfoochvaaol`), região `sa-east-1` |
| Hospedagem  | Vercel, projeto `boop-admin` (só este repositório), funções em `gru1` |
| Produção    | branch `main` → <https://admin.deumboop.com.br> e <https://boop-admin.vercel.app> |
| Domínio     | `admin.deumboop.com.br`: CNAME e TXT `_vercel` na zona `deumboop.com.br` (Registro.br) |
| Visita diária | cron da Vercel (`vercel.json`) abre `/api/keepalive` às 08:00 e às 20:00 (Brasília) |

- As URLs `*.vercel.app` ficam atrás da autenticação da Vercel (só quem é da
  conta na Vercel abre). O domínio próprio é público, e o app exige login.
- O projeto do site (`boop`, com `deumboop.com.br` e `www`) não foi alterado.
- **Conector do Claude:** no Supabase, Authentication → OAuth Server com o
  servidor OAuth 2.1 ligado, o Authorization Path `/oauth/consent` e o
  registro dinâmico de clientes permitido; o Site URL (Authentication → URL
  Configuration) é `https://admin.deumboop.com.br`. Os aplicativos que se
  registraram ficam em Authentication → OAuth Apps.
- O Supabase gratuito pausa o projeto depois de 7 dias com pouca atividade.
  A visita diária faz quatro consultas sem sessão (o RLS devolve zero
  linhas, mas o banco conta o uso). A rota é pública porque não expõe nada
  além do que a chave publicável já permite.

| Variável                               | Tipo   | Onde                          |
| -------------------------------------- | ------ | ----------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | CONFIG | Vercel (Production, Preview e Development) e `.env.local` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | CONFIG | Vercel (Production, Preview e Development) e `.env.local` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`         | CONFIG | Vercel (todos os ambientes): chave pública do Web Push |
| `VAPID_PRIVATE_KEY`                    | SECRET | Vercel (todos os ambientes), sensível: assina o Web Push |
| `PUSH_WEBHOOK_SECRET`                  | SECRET | Vercel (todos os ambientes), sensível: o mesmo valor de `push_webhook_secret` no Vault |
| `INSTAGRAM_APP_ID`                     | CONFIG | Vercel (todos os ambientes): ID do app da Meta (Configurações do app → Básico) |
| `INSTAGRAM_APP_SECRET`                 | SECRET | Vercel (todos os ambientes), sensível: chave secreta do app da Meta; também assina o `state` e confere o `signed_request` da Meta |
| `INSTAGRAM_CONFIG_ID`                  | CONFIG | Vercel (todos os ambientes): "Identificação da configuração" do login unificado (`config_id`), de onde saem as permissões pedidas |
| `INSTAGRAM_JOBS_SECRET`                | SECRET | Vercel (Production), sensível: o mesmo valor de `instagram_jobs_secret` no Vault (jobs e avisos da Meta) |
| `HIGGSFIELD_API_KEY_ID` / `HIGGSFIELD_API_KEY_SECRET` | SECRET | Vercel, sensível: chave da API da Higgsfield (Studio) |
| `GOOGLE_DRIVE_CLIENT_ID` / `GOOGLE_DRIVE_CLIENT_SECRET` / `GOOGLE_DRIVE_REFRESH_TOKEN` | SECRET | Vercel, sensível: cliente OAuth do Google e token de atualização (escopo `drive.file`) para salvar os vídeos do Studio |
| `GOOGLE_DRIVE_FOLDER_ID`               | CONFIG | Vercel, opcional: pasta raiz do Studio no Drive (criada pelo app) |

- **CONFIG**: valores públicos por natureza. A chave publicável
  (`sb_publishable_…`) pode estar no navegador; quem protege os dados é o RLS.
- **SECRET**: só as do push, as do Instagram e as do Studio (Higgsfield e Google Drive). O app não usa `service_role` nem chave secreta
  (`sb_secret_…`) do Supabase. Se um dia alguma rotina administrativa
  precisar, ela deve ficar só no servidor, como variável sensível, e nunca
  com prefixo `NEXT_PUBLIC_`.
- **Notificações no celular (Web Push):** toda linha nova em `notifications`
  ou `client_notifications` dispara um trigger que junta as inscrições de
  quem recebe (`push_subscriptions`) e faz um POST (pg_net) para
  `/api/push`, com o segredo do Vault (`push_webhook_url` e
  `push_webhook_secret`). A rota confere o segredo, monta a frase (a mesma do
  sino), assina com as chaves VAPID e avisa o banco dos aparelhos encerrados
  (`forget_push_endpoints`). Sem os segredos no Vault, nada sai. O POST vai
  sempre para a produção, já que prévias e produção usam o mesmo banco.
- **Instagram dos clientes (issue #89):** o OAuth começa em
  `/api/instagram/conectar` (equipe ou conta do cliente; `state` assinado
  com HMAC, amarrado à pessoa, ao cliente e a um cookie do navegador, vale
  10 min), passa pelo **login unificado** da Meta
  (`facebook.com/dialog/oauth` com `config_id`; apps novos não têm mais o
  login do Instagram) e volta em `/api/instagram/callback`. A volta troca o
  código pelo token (Graph API v27.0, `graph.facebook.com`), lê as
  permissões e a validade no `/debug_token` e as contas liberadas em
  `/me/assigned_instagram_accounts`, e grava por `save_instagram_account`. O
  token é do portfólio empresarial do cliente e pode valer para várias
  contas: fica a do `instagram_handle` do cliente, ou a única; várias sem o @
  bater são recusadas (`pickAccount`), para não ligar o Instagram de outro
  cliente. A Meta só libera conta profissional e não diz o tipo:
  `account_type` grava sempre `business` e a tela não mostra. A tela lê
  `social_accounts` (sem token; equipe vê todas, cliente a própria); o token
  fica em `private.social_account_tokens`, que só funções `security definer`
  leem. O `pg_cron` (job `instagram-refresh-tokens`, todo dia às 06:17 de
  Brasília) chama `private.run_instagram_job`, que faz um POST (pg_net) para
  `/api/instagram/jobs` com o segredo do Vault (`instagram_jobs_url` e
  `instagram_jobs_secret`); a rota só marca os acessos vencidos
  (`instagram_tokens_to_refresh`). O token não vence (o padrão da
  configuração; grava 10 anos em `token_expires_at`); se a configuração usar
  60 dias, a pessoa reconecta, porque a Meta só renova com
  `business_management`, que o app não pede. `instagram_token_refreshed`
  ficou sem uso. `instagram_account_token` entrega o token de um cliente aos
  próximos jobs (publicar, métricas). A URL de retorno sai da origem da
  requisição: cada endereço (produção e prévia) precisa estar cadastrado no
  app da Meta. O app usa o ID e a chave secreta do app da Meta. O portfólio
  dono do app precisa ser outro que não o do cliente. Os avisos da Meta chegam sem sessão em
  `/api/instagram/deauthorize` (a pessoa tirou o app) e
  `/api/instagram/data-deletion` (pedido de exclusão): as rotas conferem o
  `signed_request` (HMAC-SHA256 com a chave secreta do app) e apagam as
  contas da pessoa, com o token, por `instagram_forget_user` (com o segredo
  dos jobs). A exclusão devolve o JSON da Meta (`url` de status e
  `confirmation_code`); o código é assinado, e a página de status
  (`GET /api/instagram/data-deletion?codigo=`) o reconhece sem guardar nada.
- **Publicação automática no Instagram (issue #89, PR 2/3):** colunas novas
  em `content_posts` (`auto_publish`, `publish_status` — `queued`,
  `publishing`, `published`, `failed` —, `publish_error`,
  `publish_attempts`, `instagram_media_id`, `instagram_permalink`,
  `publish_jpeg_paths`), que só mudam pelas funções (o trigger
  `guard_content_post_publish` devolve o valor antigo quando vem da API).
  Ligar (`publish.ts`, com a sessão de quem agenda): confere as regras
  (`publish-logic.ts`), converte cada imagem para JPEG sRGB com o `sharp`
  (a Meta só aceita JPEG), grava as cópias no bucket `content`, assina as
  URLs até 3 dias depois do horário e chama `schedule_instagram_publish`,
  que guarda as URLs em `private.content_post_publish_media` (fora da API)
  com a assinatura do cliente, formato e imagens. O `pg_cron` (job
  `instagram-publish-due`, a cada 5 minutos) chama
  `private.run_instagram_job('publish_due')`; a rota pede
  `instagram_posts_due` (desiste e avisa dos que não têm como sair — horário
  vencido há mais de 24 h, imagens mudadas, links vencidos, conta
  desconectada, publicação interrompida — e trava até 3 no estado
  `publishing` com `for update skip locked`), cria os contêineres
  (`/{ig-user-id}/media`, itens do carrossel com `is_carousel_item`, story
  com `media_type=STORIES`), espera `status_code=FINISHED`, confere
  `content_publishing_limit`, publica (`/media_publish`), lê o `permalink`
  e devolve por `instagram_post_published` / `instagram_post_failed` (até 3
  tentativas; na última, aviso `instagram_publish_failed` para a equipe) /
  `instagram_post_deferred` (Meta processando, limite atingido ou tempo da
  rodada: sem contar tentativa, com o contêiner guardado por até 23 h). Sem
  resposta da Meta ao publicar, desiste na hora para não publicar duas
  vezes.
- **Métricas do Instagram (issue #89, PR 3/3):** tabela
  `content_post_metrics` (uma linha por post e momento — `checkpoint`
  `1h`, `12h`, `23h`, `24h`, `3d`, `7d`, `30d` —, com visualizações,
  alcance, curtidas, comentários, salvos, compartilhamentos, interações,
  seguidores, visitas ao perfil, respostas, navegação, tempo de reels, o
  erro da Meta e o JSON bruto em `raw`) e a view `content_post_latest_metrics`
  (`security_invoker`, a última leitura sem erro de cada post). Equipe lê
  tudo; o cliente, as leituras sem erro dos posts publicados dele
  (`private.portal_can_see_post_metrics`). `raw` não tem permissão de
  leitura pela API (grant por coluna). Grava só `instagram_metrics_save`
  (com o segredo). O `pg_cron` (job `instagram-collect-metrics`, de hora em
  hora aos 23 min) chama `private.run_instagram_job('collect_metrics')`; a
  rota pede `instagram_metrics_due` (publicados com `instagram_media_id`, há
  menos de 35 dias — stories, 24 h —, conta conectada, sem leitura nos
  últimos 30 min, com os momentos já lidos), escolhe os vencidos
  (`metrics-logic.ts`: o último momento que passou e ainda não foi lido;
  stories primeiro; até 20 por rodada), lê `GET /{ig-media-id}`
  (`media_type`, curtidas, comentários, link) e `GET /{ig-media-id}/insights`
  com as métricas do tipo (sem `impressions` e `plays`, trocadas por
  `views`; se a Meta recusa, tenta só as comuns aos três tipos). Erro da
  Meta grava a leitura com o erro (não insiste no momento); sem resposta,
  fica para a próxima rodada; token recusado deixa a conta vencida. Ligar à
  mão (`metrics-actions.ts`, sessão da equipe): o servidor lê o token com o
  segredo dos jobs, lista `GET /{ig-user-id}/media`, confere que a
  publicação escolhida está entre as recentes da conta e chama
  `link_instagram_media` (equipe; post publicado, do Instagram, sem
  publicação ligada; uma publicação por post), que grava o id, o link, a
  data da publicação e `publish_status = published`.

## 13. Fora do escopo (por enquanto)

Do portal do cliente: documentos, login por link no e-mail e avisos por
e-mail. Tempo real, emissão de nota fiscal, conciliação bancária
automática (o fechamento confere o saldo com o extrato à mão), aprovações
formais, IA, notificações por push no celular e por e-mail, automações, integrações (WhatsApp, e-mail, banco,
gateway de pagamento), permissões por cargo, várias moedas e importação de
planilhas pela interface.
