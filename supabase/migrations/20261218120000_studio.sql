-- Boop Admin: Studio criativo, a geração de vídeos (1ª etapa).
--
-- A equipe gera vídeos dos clientes pela API da Higgsfield (criar, editar,
-- estender e efeitos) e cada vídeo pronto vai para o Google Drive, numa pasta
-- por cliente. O pedido roda na Higgsfield (fila e status); aqui fica o
-- histórico da galeria:
--
--   * `studio_generations`: um vídeo pedido (o modo, o modelo, o prompt, os
--     parâmetros e as referências), o id e o status do pedido na Higgsfield,
--     o link do resultado (vale ~7 dias lá), o custo estimado e o arquivo no
--     Drive. Um lote (vários de uma vez) divide o mesmo `batch_id`;
--   * bucket privado `studio`: as referências enviadas pela equipe (imagens,
--     vídeos e áudios), "<cliente ou geral>/<arquivo>". O servidor passa um
--     link assinado e temporário para a Higgsfield.
--
-- Sem chave estrangeira para `clients` e `profiles`: é histórico (a tela só
-- mostra o nome do cliente que existe). As chaves da Higgsfield e do Google
-- ficam só no servidor (variáveis da Vercel), nunca no banco.
--
-- RLS: só a equipe lê, cria, atualiza e apaga.
--
-- Aditivo para o código que está na main: um tipo, uma tabela, um bucket e
-- políticas novos.

create type public.studio_status as enum ('queued', 'in_progress', 'completed', 'failed', 'nsfw', 'canceled');

create table public.studio_generations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid,
  batch_id uuid not null,
  -- create, edit, extend ou effect (a aba do Studio).
  mode text not null check (mode in ('create', 'edit', 'extend', 'effect')),
  -- Modelo do catálogo do app (src/features/studio/catalog.ts) e o caminho chamado na Higgsfield.
  model text not null check (length(model) between 1 and 80),
  endpoint text not null check (length(endpoint) between 1 and 200),
  -- Predefinição dos Efeitos (só no modo effect).
  preset text check (preset is null or length(preset) <= 80),
  prompt text not null default '' check (length(prompt) <= 5000),
  -- Duração, formato, resolução, áudio etc., como foram pedidos.
  params jsonb not null default '{}'::jsonb,
  -- Caminhos no bucket `studio` (ou links) das referências, na ordem.
  reference_paths text[] not null default '{}',
  request_id text unique,
  status public.studio_status not null default 'queued',
  error text check (error is null or length(error) <= 2000),
  output_url text,
  output_expires_at timestamptz,
  cost_usd numeric(10, 4),
  -- null: ainda não; uploading: enviando agora; done; failed (pode tentar de novo).
  drive_status text check (drive_status is null or drive_status in ('uploading', 'done', 'failed')),
  drive_file_id text,
  drive_url text,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.studio_generations is
  'Studio criativo: cada vídeo pedido à Higgsfield (modo, modelo, prompt, parâmetros), o status, o resultado e o arquivo no Drive.';

create index studio_generations_created_idx on public.studio_generations (created_at desc);
create index studio_generations_client_idx on public.studio_generations (client_id, created_at desc);
create index studio_generations_open_idx on public.studio_generations (status) where status in ('queued', 'in_progress');

create trigger touch_updated_at before update on public.studio_generations
  for each row execute function private.touch_updated_at();

alter table public.studio_generations enable row level security;

create policy "equipe vê o studio" on public.studio_generations
  for select to authenticated using ((select private.is_team_member()));
create policy "equipe gera no studio" on public.studio_generations
  for insert to authenticated with check ((select private.is_team_member()));
create policy "equipe atualiza o studio" on public.studio_generations
  for update to authenticated using ((select private.is_team_member())) with check ((select private.is_team_member()));
create policy "equipe apaga do studio" on public.studio_generations
  for delete to authenticated using ((select private.is_team_member()));

-- Referências do Studio ---------------------------------------------------------
-- Bucket privado: o navegador envia direto ao Storage por uma URL assinada de
-- envio (sem o limite de tamanho das Server Actions); a Higgsfield lê por um
-- link assinado e temporário.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'studio', 'studio', false, 52428800,
  array['image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'audio/wav', 'audio/x-wav']
)
on conflict (id) do nothing;

create policy "equipe vê as referências do studio" on storage.objects
  for select to authenticated
  using (bucket_id = 'studio' and (select private.is_team_member()));
create policy "equipe envia referências do studio" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'studio' and (select private.is_team_member()));
create policy "equipe apaga referências do studio" on storage.objects
  for delete to authenticated
  using (bucket_id = 'studio' and (select private.is_team_member()));
