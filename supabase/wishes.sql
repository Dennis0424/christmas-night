-- The Wishing Tree's shared wishes (play/wishes.js). Run once in the Supabase project's SQL Editor.
-- A visitor (the publishable / anon key) may read the shown wishes and add one; nothing else: no edits, no deletes.
-- To take a wish down, set its "hidden" to true in the Table Editor.

create table public.wishes (
  id bigint generated always as identity primary key,
  text text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  constraint wish_length check (char_length(text) between 1 and 60),
  -- no links, and a short list of words the tree turns down (the page says "That one can't go on the tree")
  constraint wish_kind check (text !~* '(https?://|www\.|\m(fuck\w*|shit\w*|bitch\w*|cunt\w*|whore\w*|slut\w*|nigg\w*|fag\w*|retard\w*|rape\w*|kys)\M)')
);

alter table public.wishes enable row level security;
create policy "visitors read shown wishes" on public.wishes for select to anon, authenticated using (not hidden);
create policy "visitors add a wish" on public.wishes for insert to anon, authenticated with check (not hidden);

revoke all on public.wishes from anon, authenticated;
grant select on public.wishes to anon, authenticated;
grant insert (text) on public.wishes to anon, authenticated;   -- only the words: id, hidden and created_at are the table's

-- At most 20 new wishes a minute across everyone, so a script cannot flood the tree.
-- ponytail: one global limit; a per-visitor limit would need an Edge Function in front.
create function public.wishes_slow_down() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.wishes where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'The tree is busy';
  end if;
  return new;
end $$;
create trigger wishes_slow_down before insert on public.wishes for each row execute function public.wishes_slow_down();
