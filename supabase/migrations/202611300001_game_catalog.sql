create table public.categories (
  id text primary key,
  name text not null,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.challenges (
  id text primary key,
  category_id text not null references public.categories(id) on delete restrict,
  title text not null,
  description text not null default '',
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (category_id, sort_order)
);

create index challenges_published_category_order_idx
  on public.challenges (category_id, sort_order)
  where is_published = true;

alter table public.categories enable row level security;
alter table public.challenges enable row level security;

revoke all on public.categories from anon, authenticated;
revoke all on public.challenges from anon, authenticated;
grant select on public.categories to authenticated;
grant select on public.challenges to authenticated;

create policy "Players can read published categories"
  on public.categories for select to authenticated
  using (is_published);

create policy "Players can read published challenges"
  on public.challenges for select to authenticated
  using (is_published);

insert into public.categories (id, name, sort_order, is_published) values
  ('minecraft', 'ماينكرافت', 1, true),
  ('gta-6', 'GTA 6', 2, true),
  ('fortnite', 'فورتنايت', 3, true),
  ('roblox', 'روبلوكس', 4, true)
on conflict (id) do nothing;

insert into public.challenges (id, category_id, title, description, difficulty, sort_order, is_published) values
  ('minecraft-mobs', 'minecraft', 'توب 10 موبّات', 'كريبر، إندرمان، زومبي... كم موب بتعرف؟', 'medium', 1, true),
  ('minecraft-blocks', 'minecraft', 'توب 10 بلوكات', 'أشهر البلوكات اللي بنستخدمها كل يوم.', 'easy', 2, true),
  ('minecraft-tools', 'minecraft', 'توب 10 أسلحة وأدوات', 'من السيف الخشبي للنترايت.', 'medium', 3, true),
  ('minecraft-biomes', 'minecraft', 'توب 10 بيومات', 'غابات، صحارى، وجبال متجمدة.', 'hard', 4, true),
  ('minecraft-ores', 'minecraft', 'توب 10 خامات', 'الموارد اللي بنحفر عليها.', 'easy', 5, true),
  ('minecraft-achievements', 'minecraft', 'توب 10 إنجازات', 'الإنجازات الأصعب بالعالم.', 'hard', 6, true),
  ('minecraft-survival', 'minecraft', 'توب 10 تحديات البقاء', 'أسئلة سريعة عن النجاة والاستكشاف.', 'medium', 7, true),
  ('minecraft-builds', 'minecraft', 'توب 10 أفكار بناء', 'خمّن تفاصيل البناء من التلميحات.', 'easy', 8, true),
  ('minecraft-secrets', 'minecraft', 'توب 10 أسرار ماينكرافت', 'تحديات إضافية لتجربة قائمة أطول.', 'hard', 9, true),
  ('gta-cars', 'gta-6', 'توب 10 سيارات GTA', 'تعرّف على السيارات من تلميحات قصيرة.', 'medium', 1, true),
  ('gta-missions', 'gta-6', 'توب 10 مهمات GTA', 'رتّب أشهر المهمات في تحدٍ سريع.', 'hard', 2, true),
  ('gta-characters', 'gta-6', 'توب 10 شخصيات GTA', 'تحديات تجريبية عن شخصيات اللعبة.', 'easy', 3, true),
  ('roblox-games', 'roblox', 'توب 10 ألعاب Roblox', 'اكتشف الألعاب من وصفها المختصر.', 'easy', 1, true),
  ('roblox-items', 'roblox', 'توب 10 عناصر Roblox', 'تحديات تجريبية عن العناصر داخل اللعبة.', 'medium', 2, true),
  ('roblox-avatars', 'roblox', 'توب 10 شخصيات Roblox', 'اختبر أفكارك عن الشخصيات والتصاميم.', 'hard', 3, true)
on conflict (id) do nothing;
