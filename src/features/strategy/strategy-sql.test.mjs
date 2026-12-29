// Testa a migration da estratégia do mês num Postgres descartável, com todas
// as migrations do repositório aplicadas em ordem: a ligação do post, quem
// pode mudar cada situação, a volta para aprovação, o que o portal mostra e as
// respostas do cliente. Precisa do psql e de um servidor local onde se possa
// criar um banco (nunca o Supabase):
//   STRATEGY_SQL_TEST_DB="host=/var/run/postgresql port=5432 user=postgres" \
//     node --test src/features/strategy/strategy-sql.test.mjs
// Sem a variável, o teste é pulado.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { readdirSync, readFileSync } from "node:fs"
import { after, before, test } from "node:test"

const server = process.env.STRATEGY_SQL_TEST_DB
const database = `strategy_sql_test_${process.pid}`
const migrationsDir = new URL("../../../supabase/migrations/", import.meta.url)

function psql(sql, { db = database, transaction = false } = {}) {
  const args = [`${server} dbname=${db}`, "-v", "ON_ERROR_STOP=1", "-X", "-q", "-At", ...(transaction ? ["--single-transaction"] : [])]
  return execFileSync("psql", args, { input: sql, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim()
}

/** Roda como uma conta logada (com o RLS valendo) e devolve a última linha. */
const as = (uid, sql) =>
  psql(`set role authenticated; select set_config('test.uid', '${uid}', false);\n${sql}`).split("\n").pop() ?? ""

function fails(uid, sql, message) {
  assert.throws(
    () => as(uid, sql),
    (error) => {
      assert.match(String(error.stderr), message)
      return true
    }
  )
}

// O mínimo do Supabase que as migrations usam.
const BOOT = `
do $$ begin
 if not exists (select 1 from pg_roles where rolname='anon') then create role anon; end if;
 if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
 if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role; end if;
 if not exists (select 1 from pg_roles where rolname='supabase_auth_admin') then create role supabase_auth_admin; end if;
end $$;
create schema auth; create schema extensions; create schema cron; create schema vault; create schema net; create schema storage;
create extension pgcrypto with schema extensions;
create table auth.users(id uuid primary key default gen_random_uuid(), email text, encrypted_password text, instance_id uuid, aud text, role text, email_confirmed_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb, created_at timestamptz, updated_at timestamptz, confirmation_token text, recovery_token text, email_change text, email_change_token_new text, last_sign_in_at timestamptz, banned_until timestamptz);
create table auth.identities(id uuid default gen_random_uuid(), user_id uuid, provider_id text, identity_data jsonb, provider text, last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz);
create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('test.uid', true),'')::uuid $f$;
create function auth.jwt() returns jsonb language sql stable as $f$ select '{}'::jsonb $f$;
create table vault.decrypted_secrets(name text, decrypted_secret text);
create function cron.schedule(text,text,text) returns bigint language sql as 'select 1::bigint';
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as 'select 1::bigint';
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text, owner uuid, owner_id text, metadata jsonb, created_at timestamptz default now());
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $f$ select string_to_array(name,'/') $f$;
create publication supabase_realtime;
grant usage on schema auth, public, storage, extensions to anon, authenticated;
grant select on auth.users to authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
`

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`
const TEAM = id(1)
const MARINA = id(2)
const OTHER = id(3)
const AURORA = id(11)
const NORTE = id(12)
const JAN = id(21)
const POST = id(31)
const HIDDEN = id(32)
const NORTE_POST = id(33)

const row = () => psql(`select status from public.content_strategies where id = '${JAN}'`)
const seen = () => psql(`select updated_at from public.content_strategies where id = '${JAN}'`)
const review = (decision, comments = "[]", at = seen()) =>
  `select public.portal_review_strategy('${JAN}', '${decision}', '${at}', '${comments}');`
const send = () => as(TEAM, `update public.content_strategies set status = 'awaiting_approval' where id = '${JAN}';`)

before(() => {
  if (!server) return
  psql(`create database ${database}`, { db: "postgres" })
  psql(BOOT)
  for (const file of readdirSync(migrationsDir).sort()) {
    const sql = readFileSync(new URL(file, migrationsDir), "utf8").replace(/create extension if not exists pg_(cron|net).*;/gi, "")
    psql(sql, { transaction: true })
  }
  psql(`
    insert into auth.users (id, email) values ('${TEAM}', 'a@x'), ('${MARINA}', 'm@x'), ('${OTHER}', 'o@x');
    insert into public.profiles (id, full_name) values ('${TEAM}', 'Jabez') on conflict (id) do nothing;
    select set_config('test.uid', '${TEAM}', false);
    insert into public.clients (id, name) values ('${AURORA}', 'Aurora'), ('${NORTE}', 'Norte');
    insert into public.client_members (client_id, user_id, full_name, email, created_by) values
      ('${AURORA}', '${MARINA}', 'Marina', 'm@x', '${TEAM}'), ('${NORTE}', '${OTHER}', 'Otávio', 'o@x', '${TEAM}');
    insert into public.content_posts (id, client_id, title, format, stage, created_by, cover_path) values
      ('${POST}', '${AURORA}', 'Visível', 'reels', 'approved', '${TEAM}', '${AURORA}/a.jpg'),
      ('${HIDDEN}', '${AURORA}', 'Em produção', 'reels', 'internal_review', '${TEAM}', '${AURORA}/b.jpg'),
      ('${NORTE_POST}', '${NORTE}', 'De outro', 'reels', 'approved', '${TEAM}', null);
  `)
})

after(() => {
  if (server) psql(`drop database if exists ${database}`, { db: "postgres" })
})

test("estratégia do mês no banco", { skip: server ? false : "sem STRATEGY_SQL_TEST_DB" }, async (t) => {
  await t.test("nasce rascunho, uma por cliente e mês, e o cliente não vê", () => {
    as(TEAM, `insert into public.content_strategies (id, client_id, month, status) values ('${JAN}', '${AURORA}', '2027-01-01', 'approved');`)
    assert.equal(row(), "draft")
    fails(TEAM, `insert into public.content_strategies (client_id, month) values ('${AURORA}', '2027-01-01');`, /duplicate key/)
    fails(TEAM, `insert into public.content_strategies (client_id, month) values ('${AURORA}', '2027-02-02');`, /check constraint/)
    fails(MARINA, `insert into public.content_strategies (client_id, month) values ('${AURORA}', '2027-03-01');`, /row-level security/)
    assert.equal(as(MARINA, "select count(*) from public.content_strategies;"), "0")
    assert.equal(as(MARINA, `select public.portal_strategies('${AURORA}');`), "[]")
    fails(MARINA, review("approve"), /strategy_not_found/)
  })

  await t.test("o post se liga inteiro, só a uma estratégia do mesmo cliente", () => {
    const link = (post, extra = "strategy_stage = 'trust', strategy_week = 2") =>
      `update public.content_posts set strategy_id = '${JAN}', ${extra}, strategy_reason = 'motivo', strategy_model = 'React' where id = '${post}';`
    fails(TEAM, link(NORTE_POST), /strategy_not_found/)
    fails(TEAM, link(POST, "strategy_stage = 'trust'"), /strategy_link_check/)
    as(TEAM, link(POST))
    as(TEAM, link(HIDDEN))
  })

  await t.test("a equipe envia, mas não aprova pelo cliente; o cliente é avisado", () => {
    fails(TEAM, `update public.content_strategies set status = 'approved' where id = '${JAN}';`, /invalid_status/)
    send()
    assert.equal(row(), "awaiting_approval")
    fails(TEAM, `update public.content_strategies set status = 'approved' where id = '${JAN}';`, /invalid_status/)
    assert.equal(
      psql("select user_id, kind, title, link from public.client_notifications"),
      `${MARINA}|strategy_review|Estratégia de janeiro|/portal/estrategia?cliente=${AURORA}&mes=2027-01`
    )
  })

  await t.test("o portal mostra o plano, sem a imagem nem a etapa do post em produção", () => {
    const [strategy] = JSON.parse(as(MARINA, `select public.portal_strategies('${AURORA}');`))
    const post = (postId) => strategy.posts.find((item) => item.id === postId)
    assert.deepEqual([post(POST).visible, post(POST).stage, post(POST).cover_path], [true, "approved", `${AURORA}/a.jpg`])
    assert.deepEqual([post(HIDDEN).visible, post(HIDDEN).stage, post(HIDDEN).cover_path], [false, "production", null])
    assert.deepEqual([post(HIDDEN).strategy_reason, post(HIDDEN).strategy_model], ["motivo", "React"])
    assert.equal(as(OTHER, `select public.portal_strategies('${AURORA}');`), "[]")
    fails(OTHER, review("approve"), /strategy_not_found/)
  })

  await t.test("pedir ajuste precisa de comentário numa parte que existe, e do que estava na tela", () => {
    fails(MARINA, review("changes"), /note_required/)
    fails(MARINA, review("changes", '[{"part":"week_9","body":"x"}]'), /invalid_comments/)
    fails(MARINA, review("changes", '[{"part":"objective","body":" "}]'), /invalid_comments/)
    fails(MARINA, review("changes", '["x"]'), /invalid_comments/)
    fails(MARINA, review("approve", "[]", "2020-01-01"), /strategy_changed/)
    as(MARINA, review("changes", '[{"part":"week_2","body":" Trocar o tema "}]'))
    assert.equal(row(), "changes_requested")
    assert.equal(psql("select decision, comments, author_name from public.content_strategy_reviews"), 'changes|[{"body": "Trocar o tema", "part": "week_2"}]|Marina')
    assert.equal(
      psql("select kind, actor_name, title, body, link from public.notifications"),
      `client_change_request|Marina|Estratégia de janeiro|Trocar o tema|/estrategia?cliente=${AURORA}&mes=2027-01`
    )
    assert.equal(psql("select count(*) from public.client_notifications where read_at is null"), "0")
    fails(MARINA, review("approve"), /not_awaiting_approval/)
  })

  await t.test("aprovar registra quem e não mexe nos posts; depois do ok, só o que é chave volta", () => {
    const stages = "select string_agg(stage::text, ',' order by id) from public.content_posts"
    const before = psql(stages)
    send()
    as(MARINA, review("approve"))
    assert.equal(row(), "approved")
    assert.equal(psql(stages), before)
    as(TEAM, `update public.content_posts set publish_on = '2027-01-20' where id = '${POST}';`)
    as(TEAM, `update public.content_strategies set measures = 'Alcance', trust_name = 'Provar', trust_goal = '80 salvamentos', models = '{React,Podcast}' where id = '${JAN}';`)
    assert.equal(row(), "approved")
    as(TEAM, `update public.content_strategies set week_ideas = '{Outra}' where id = '${JAN}';`)
    assert.equal(row(), "awaiting_approval")
  })

  await t.test("encerrada não muda a parte chave", () => {
    as(MARINA, review("approve"))
    as(TEAM, `update public.content_strategies set status = 'closed' where id = '${JAN}';`)
    fails(TEAM, `update public.content_strategies set objective = 'x' where id = '${JAN}';`, /strategy_closed/)
  })

  await t.test("post levado para outro cliente se desliga; excluir o cliente leva a estratégia", () => {
    as(TEAM, `update public.content_posts set client_id = '${NORTE}' where id = '${POST}';`)
    assert.equal(psql(`select strategy_id is null and strategy_stage is null and strategy_reason is null and strategy_model is null from public.content_posts where id = '${POST}'`), "t")
    psql(`delete from public.clients where id = '${AURORA}'`)
    assert.equal(psql("select count(*) from public.content_strategies"), "0")
  })
})
