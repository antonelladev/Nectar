-- NECTAR initial content. Everything here is editable from the admin dashboard.

insert into public.store_settings (id, brand_name, tagline, currency, locale, timezone, contact, social,
  pickup_enabled, delivery_enabled, delivery_fee, delivery_min_order, delivery_notes)
values (true, 'NECTAR', 'Every sip, a new experience.', 'USD', 'en-US', 'America/La_Paz',
  '{"email":"hello@nectar.antonella.cloud","phone":"","address":"Pickup counter — address to be confirmed","hours_note":"Fresh to order, every day."}',
  '{"instagram":"","tiktok":"","facebook":""}',
  true, false, 2.50, 12.00, 'Delivery within 4 km of the store.')
on conflict (id) do nothing;

insert into public.schedule_config (id) values (true) on conflict do nothing;
insert into public.business_hours (weekday, is_open, opens_at, closes_at) values
  (0, true, '09:00', '19:00'), (1, true, '08:00', '20:00'), (2, true, '08:00', '20:00'),
  (3, true, '08:00', '20:00'), (4, true, '08:00', '20:00'), (5, true, '08:00', '21:00'), (6, true, '09:00', '21:00')
on conflict do nothing;

insert into public.payment_methods (slug, name, instructions, sort_order) values
  ('pay-at-store', 'Pay at the store', 'Pay with card or cash when you collect your order.', 1),
  ('cash-on-pickup', 'Cash on pickup', 'Please bring the exact amount if you can.', 2);

insert into public.categories (slug, name, description, sort_order) values
  ('signature', 'Signature Drinks', 'The six NECTAR universes.', 1),
  ('matcha', 'Matcha', 'Ceremonial-grade matcha, whisked to order.', 2),
  ('coffee', 'Coffee', 'Specialty espresso, cold and bold.', 3),
  ('fruit', 'Fruit Drinks', 'Real fruit, blended bright.', 4),
  ('seasonal', 'Seasonal Specials', 'Limited universes, here for a moment.', 5),
  ('desserts', 'Desserts', 'Sweet companions for every sip.', 6),
  ('bites', 'Bites', 'Small savoury things.', 7);

insert into public.ingredients (slug, name, image_path) values
  ('strawberry', 'Strawberry', '/assets/particles/strawberry.webp'),
  ('strawberry-halves', 'Strawberry halves', '/assets/particles/strawberry-halves.webp'),
  ('blueberry', 'Blueberry', '/assets/particles/blueberry.webp'),
  ('mango', 'Mango', '/assets/particles/mango-slice.webp'),
  ('passion-fruit', 'Passion fruit', '/assets/particles/passion-fruit.webp'),
  ('tea-leaf', 'Green tea leaf', '/assets/particles/tea-leaf.webp'),
  ('matcha', 'Matcha', '/assets/particles/matcha-powder.webp'),
  ('ice', 'Ice', '/assets/particles/ice-cube.webp'),
  ('coffee-bean', 'Coffee bean', '/assets/particles/coffee-bean.webp'),
  ('lavender', 'Lavender', '/assets/particles/lavender.webp'),
  ('whipped-cream', 'Whipped cream', '/assets/particles/whipped-cream.webp'),
  ('caramel', 'Caramel', '/assets/particles/caramel-splash.webp'),
  ('milk', 'Milk', '/assets/particles/milk-splash.webp'),
  ('tapioca', 'Tapioca pearls', '/assets/particles/tapioca-pearl.webp'),
  ('white-chocolate', 'White chocolate', '/assets/particles/white-chocolate.webp'),
  ('cookie', 'Cookie crumbs', '/assets/particles/cookie-crumb.webp');

-- ───────── Customization groups ─────────
insert into public.option_groups (slug, name, selection, required, max_select, sort_order) values
  ('size', 'Size', 'single', true, null, 1),
  ('milk', 'Milk', 'single', true, null, 2),
  ('sweetness', 'Sweetness', 'single', true, null, 3),
  ('cream', 'Cream', 'single', true, null, 4),
  ('toppings', 'Toppings', 'multiple', false, 3, 5),
  ('extras', 'Extras', 'multiple', false, null, 6);

insert into public.options (group_id, slug, name, price_delta, is_default, layer_kind, layer_image, meta, sort_order)
select g.id, v.slug, v.name, v.price, v.def, v.kind, v.img, v.meta::jsonb, v.ord
from (values
  ('size','small','Small · 12 oz',-0.60,false,'size',null,'{"scale":0.86,"oz":12}',1),
  ('size','medium','Medium · 16 oz',0,true,'size',null,'{"scale":1,"oz":16}',2),
  ('size','large','Large · 22 oz',0.90,false,'size',null,'{"scale":1.1,"oz":22}',3),
  ('milk','regular','Regular milk',0,true,'milk',null,'{}',1),
  ('milk','oat','Oat milk',0.70,false,'milk',null,'{}',2),
  ('milk','almond','Almond milk',0.70,false,'milk',null,'{}',3),
  ('milk','coconut','Coconut milk',0.70,false,'milk',null,'{}',4),
  ('sweetness','none','No sugar',0,false,'sweetness',null,'{"level":0}',1),
  ('sweetness','less','Less sweet',0,false,'sweetness',null,'{"level":1}',2),
  ('sweetness','regular','Regular',0,true,'sweetness',null,'{"level":2}',3),
  ('sweetness','extra','Extra sweet',0,false,'sweetness',null,'{"level":3}',4),
  ('cream','none','No cream',0,true,'cream',null,'{}',1),
  ('cream','whipped','Whipped cream',0.60,false,'cream','/assets/particles/whipped-cream.webp','{"anchor":"top","width":0.42,"y":0.06}',2),
  ('cream','cold-foam','Cold foam',0.80,false,'cream','/assets/particles/milk-splash.webp','{"anchor":"top","width":0.46,"y":0.07}',3),
  ('toppings','strawberries','Fresh strawberries',0.80,false,'topping','/assets/particles/strawberry-halves.webp','{"orbit":true}',1),
  ('toppings','tapioca','Tapioca pearls',0.70,false,'topping','/assets/particles/tapioca-pearl.webp','{"orbit":true,"count":5}',2),
  ('toppings','matcha-powder','Matcha powder',0.50,false,'topping','/assets/particles/matcha-powder.webp','{"orbit":true}',3),
  ('toppings','cookie-crumbs','Cookie crumbs',0.60,false,'topping','/assets/particles/cookie-crumb.webp','{"orbit":true,"count":4}',4),
  ('toppings','white-chocolate','White chocolate',0.70,false,'topping','/assets/particles/white-chocolate.webp','{"orbit":true,"count":3}',5),
  ('toppings','blueberries','Blueberries',0.70,false,'topping','/assets/particles/blueberry.webp','{"orbit":true,"count":4}',6),
  ('extras','espresso','Extra espresso shot',0.90,false,'extra','/assets/particles/coffee-bean.webp','{"orbit":true,"count":3}',1),
  ('extras','extra-matcha','Extra matcha',0.90,false,'extra','/assets/particles/tea-leaf.webp','{"orbit":true,"count":3}',2),
  ('extras','syrup','Extra syrup',0.50,false,'extra','/assets/particles/caramel-splash.webp','{"orbit":true,"count":1}',3)
) as v(grp, slug, name, price, def, kind, img, meta, ord)
join public.option_groups g on g.slug = v.grp;

-- ───────── Products & universes ─────────
insert into public.products (slug, name, subtitle, headline, description, long_description, category_id, base_price,
  image_path, ingredients, tags, is_featured, sort_order, calories, theme)
select v.slug, v.name, v.subtitle, v.headline, v.descr, v.longd, c.id, v.price, v.img, v.ingr, v.tags, v.featured, v.ord, v.cal, v.theme::jsonb
from (values
 ('matcha-ritual','Matcha Ritual','Iced Matcha Latte','FIND YOUR GREEN MOMENT.',
  'Earthy matcha meets silky milk in a beautifully balanced iced creation.',
  'Ceremonial-grade matcha whisked by hand, poured over cold milk and ice so it ribbons through the glass. Grassy, creamy and quietly energising.',
  'matcha', 5.90, '/assets/drinks/matcha-ritual.webp', array['Ceremonial matcha','Milk','Ice','Cane syrup'], array['bestseller'], true, 1, 210,
  '{"word":"MATCHA","colors":{"primary":"#294D32","secondary":"#8EAB5D","accent":"#E3EBC8","text":"#F3F6E6","surface":"#1C3523"},
    "background":"/assets/backgrounds/matcha-bg.webp",
    "particles":[{"src":"/assets/particles/tea-leaf.webp","layer":"mid","count":4,"scale":[0.55,0.85],"spin":40},
                 {"src":"/assets/particles/tea-leaf.webp","layer":"back","count":3,"scale":[0.3,0.45],"spin":60},
                 {"src":"/assets/particles/matcha-powder.webp","layer":"back","count":2,"scale":[0.6,0.9],"spin":8},
                 {"src":"/assets/particles/ice-cube.webp","layer":"front","count":2,"scale":[0.7,0.95],"spin":20},
                 {"src":"/assets/particles/milk-splash.webp","layer":"mid","count":1,"scale":[0.9,1.1],"spin":4}],
    "motion":{"float":14,"tilt":5,"enter":"rise"}}'),
 ('caramel-cloud','Caramel Cloud','Iced Caramel Coffee','SWEET MEETS BOLD.',
  'Rich espresso, golden caramel and silky cream in every indulgent sip.',
  'A double shot of our house espresso folded into cold milk, laced with slow-cooked caramel and crowned with cream. Warm notes, cold glass.',
  'coffee', 6.20, '/assets/drinks/caramel-cloud.webp', array['Espresso','Caramel','Milk','Cream','Ice'], array['bestseller'], true, 2, 290,
  '{"word":"CARAMEL","colors":{"primary":"#271610","secondary":"#C88A42","accent":"#EED4AD","text":"#F6E6CC","surface":"#3A2318"},
    "background":"/assets/backgrounds/caramel-bg.webp",
    "particles":[{"src":"/assets/particles/coffee-bean.webp","layer":"mid","count":4,"scale":[0.45,0.7],"spin":50},
                 {"src":"/assets/particles/coffee-bean.webp","layer":"back","count":4,"scale":[0.25,0.38],"spin":70},
                 {"src":"/assets/particles/caramel-splash.webp","layer":"back","count":1,"scale":[1.2,1.4],"spin":4},
                 {"src":"/assets/particles/ice-cube.webp","layer":"front","count":2,"scale":[0.7,0.9],"spin":20},
                 {"src":"/assets/particles/whipped-cream.webp","layer":"mid","count":1,"scale":[0.6,0.75],"spin":6}],
    "motion":{"float":12,"tilt":4,"enter":"swirl"}}'),
 ('strawberry-crush','Strawberry Crush','Strawberry Cream Frappé','A LITTLE PINK MAGIC.',
  'Fresh strawberries meet silky cream in a dreamy, refreshing creation.',
  'Crushed ripe strawberries at the bottom, cold cream through the middle and a soft whipped top dotted with fresh fruit. Bright, creamy, unapologetically pink.',
  'fruit', 6.40, '/assets/drinks/strawberry-crush.webp', array['Fresh strawberries','Cream','Milk','Ice'], array['new'], true, 3, 260,
  '{"word":"STRAWBERRY","colors":{"primary":"#B72C50","secondary":"#F19CB3","accent":"#FFE3E9","text":"#FFF2F5","surface":"#8E1F3D"},
    "background":"/assets/backgrounds/strawberry-bg.webp",
    "particles":[{"src":"/assets/particles/strawberry.webp","layer":"mid","count":3,"scale":[0.55,0.8],"spin":30},
                 {"src":"/assets/particles/strawberry-halves.webp","layer":"mid","count":2,"scale":[0.5,0.7],"spin":45},
                 {"src":"/assets/particles/strawberry.webp","layer":"back","count":4,"scale":[0.25,0.38],"spin":50},
                 {"src":"/assets/particles/strawberry-halves.webp","layer":"front","count":1,"scale":[0.9,1.05],"spin":25},
                 {"src":"/assets/particles/tea-leaf.webp","layer":"back","count":2,"scale":[0.28,0.36],"spin":60}],
    "motion":{"float":16,"tilt":6,"enter":"burst"}}'),
 ('tropical-escape','Tropical Escape','Mango & Passion Fruit Cooler','A LITTLE TASTE OF PARADISE.',
  'Sun-ripened mango and tangy passion fruit create a refreshing tropical escape.',
  'Alphonso-style mango purée shaken with passion fruit pulp, layered over cold cream and finished with fresh mango. Sunshine you can drink.',
  'fruit', 6.40, '/assets/drinks/tropical-escape.webp', array['Mango','Passion fruit','Cream','Ice'], array[]::text[], true, 4, 230,
  '{"word":"TROPICAL","colors":{"primary":"#F47C35","secondary":"#F2B632","accent":"#FFE7A5","text":"#FFF6DE","surface":"#C85A1E"},
    "background":"/assets/backgrounds/tropical-bg.webp",
    "particles":[{"src":"/assets/particles/mango-slice.webp","layer":"mid","count":3,"scale":[0.6,0.85],"spin":35},
                 {"src":"/assets/particles/passion-fruit.webp","layer":"mid","count":2,"scale":[0.5,0.7],"spin":20},
                 {"src":"/assets/particles/mango-slice.webp","layer":"back","count":3,"scale":[0.28,0.4],"spin":50},
                 {"src":"/assets/particles/ice-cube.webp","layer":"front","count":2,"scale":[0.7,0.9],"spin":20},
                 {"src":"/assets/particles/passion-fruit.webp","layer":"back","count":2,"scale":[0.3,0.4],"spin":30}],
    "motion":{"float":15,"tilt":5,"enter":"burst"}}'),
 ('berry-dream','Berry Dream','Blueberry Lavender Cooler','SIP SOMETHING DREAMY.',
  'A delicate blend of juicy berries and floral lavender in a beautifully refreshing drink.',
  'Wild blueberry compote swirled into cold milk with a whisper of lavender, topped with fresh berries and a lavender sprig. Floral, juicy and calm.',
  'fruit', 6.60, '/assets/drinks/berry-dream.webp', array['Blueberries','Lavender','Milk','Ice'], array[]::text[], true, 5, 240,
  '{"word":"BERRY","colors":{"primary":"#563A86","secondary":"#A98BD4","accent":"#E6D9F5","text":"#F5EEFC","surface":"#3F2A66"},
    "background":"/assets/backgrounds/berry-bg.webp",
    "particles":[{"src":"/assets/particles/blueberry.webp","layer":"mid","count":4,"scale":[0.4,0.6],"spin":30},
                 {"src":"/assets/particles/lavender.webp","layer":"mid","count":2,"scale":[0.6,0.8],"spin":25},
                 {"src":"/assets/particles/blueberry.webp","layer":"back","count":5,"scale":[0.2,0.32],"spin":40},
                 {"src":"/assets/particles/lavender.webp","layer":"back","count":2,"scale":[0.35,0.45],"spin":30},
                 {"src":"/assets/particles/ice-cube.webp","layer":"front","count":1,"scale":[0.8,0.95],"spin":20}],
    "motion":{"float":13,"tilt":4,"enter":"swirl"}}'),
 ('vanilla-cloud','Vanilla Cloud','Iced Vanilla Latte','SOFT. SILKY. STILL.',
  'Madagascar vanilla and smooth espresso under a cloud of cream.',
  'Real vanilla bean steeped into cold milk, a gentle shot of espresso and a soft whipped crown. Our quietest universe, for slow afternoons.',
  'seasonal', 6.10, '/assets/drinks/vanilla-cloud.webp', array['Vanilla bean','Espresso','Milk','Cream','Ice'], array['seasonal'], true, 6, 250,
  '{"word":"VANILLA","colors":{"primary":"#6B4A33","secondary":"#D9BE97","accent":"#F7EBD8","text":"#FFF8EC","surface":"#4E3423"},
    "particles":[{"src":"/assets/particles/white-chocolate.webp","layer":"mid","count":3,"scale":[0.45,0.65],"spin":30},
                 {"src":"/assets/particles/coffee-bean.webp","layer":"back","count":4,"scale":[0.25,0.35],"spin":60},
                 {"src":"/assets/particles/whipped-cream.webp","layer":"mid","count":1,"scale":[0.6,0.75],"spin":6},
                 {"src":"/assets/particles/milk-splash.webp","layer":"back","count":1,"scale":[1,1.2],"spin":4},
                 {"src":"/assets/particles/ice-cube.webp","layer":"front","count":2,"scale":[0.7,0.9],"spin":20}],
    "motion":{"float":12,"tilt":4,"enter":"rise"}}'),
 ('midnight-mocha','Midnight Mocha','Dark Chocolate Coffee','DARK. BOLD. IRRESISTIBLE.',
  'Intense espresso and rich dark chocolate blended into a decadent creation.',
  'Seventy-percent dark chocolate melted into a double espresso, poured over cold milk and finished with cocoa. Dramatic from the first sip.',
  'coffee', 6.50, null, array['Espresso','Dark chocolate','Milk','Cocoa','Ice'], array['coming-soon'], true, 7, 320,
  '{"word":"MOCHA","colors":{"primary":"#2B1610","secondary":"#48261D","accent":"#E6C6A5","text":"#F4E3D1","surface":"#1E0F0A"},
    "particles":[{"src":"/assets/particles/coffee-bean.webp","layer":"mid","count":5,"scale":[0.45,0.7],"spin":50},
                 {"src":"/assets/particles/cookie-crumb.webp","layer":"mid","count":3,"scale":[0.5,0.7],"spin":40},
                 {"src":"/assets/particles/coffee-bean.webp","layer":"back","count":5,"scale":[0.22,0.34],"spin":70},
                 {"src":"/assets/particles/whipped-cream.webp","layer":"front","count":1,"scale":[0.8,0.9],"spin":6}],
    "motion":{"float":12,"tilt":4,"enter":"swirl"}}')
) as v(slug,name,subtitle,headline,descr,longd,cat,price,img,ingr,tags,featured,ord,cal,theme)
join public.categories c on c.slug = v.cat;

-- Signature collection membership
insert into public.product_extra_categories (product_id, category_id)
select p.id, c.id from public.products p, public.categories c where c.slug = 'signature' and p.is_featured;

-- Every drink offers size/sweetness/cream/toppings/extras; milk only for milk-based drinks.
insert into public.product_option_groups (product_id, group_id, sort_order)
select p.id, g.id, g.sort_order from public.products p cross join public.option_groups g
where p.is_customizable;

-- Product-specific exclusions (keep the menu sensible)
insert into public.product_excluded_options (product_id, option_id)
select p.id, o.id from public.products p join public.options o on true join public.option_groups g on g.id = o.group_id
where (p.slug in ('matcha-ritual','strawberry-crush','tropical-escape','berry-dream') and o.slug = 'espresso')
   or (p.slug in ('caramel-cloud','vanilla-cloud','midnight-mocha','tropical-escape','berry-dream') and o.slug = 'extra-matcha');

-- ───────── Editable content ─────────
insert into public.content_blocks (key, data) values
 ('home.intro', '{"tagline":"EVERY SIP, A NEW EXPERIENCE."}'),
 ('home.hero', '{"eyebrow":"The NECTAR collection","cta_primary":"Customize","cta_secondary":"Explore universe","hint":"Drag or swipe to explore"}'),
 ('home.explorer', '{"eyebrow":"Drink explorer","title":"Six universes.","title_accent":"One sip away.","body":"Every NECTAR drink is built around a single flavour story — its own colours, ingredients and mood. Step inside."}'),
 ('home.manifesto', '{"title":"Made to order.","accent":"Made to remember.","body":"We whisk, pour and shake every drink when you order it, with real fruit, ceremonial matcha and specialty espresso. No powders pretending to be fruit. No shortcuts.","stats":[{"value":"6","label":"Flavour universes"},{"value":"100%","label":"Real fruit & matcha"},{"value":"4 min","label":"Average prep time"}]}'),
 ('story.intro', '{"eyebrow":"Our story","title":"We started with","accent":"a single sip.","body":"NECTAR began as a simple question: what if every drink felt like stepping into a different place? A matcha garden at dawn. A caramel-warm café. A tropical afternoon. We built a menu of universes, and a counter where each one is made by hand."}'),
 ('story.philosophy', '{"title":"Philosophy","body":"Flavour first, always. We design each drink around one honest ingredient and build everything else — colour, texture, garnish — to make that ingredient shine."}'),
 ('story.quality', '{"title":"Quality","body":"Ceremonial-grade matcha from Uji, specialty espresso roasted weekly, fruit bought ripe and prepared the same day. Our milks include oat, almond and coconut at the same care as dairy."}'),
 ('story.ingredients', '{"title":"Ingredients","body":"Real strawberries, real mango and passion fruit, wild blueberries, culinary lavender, slow-cooked caramel and 70% dark chocolate. If we cannot name it, it does not go in the glass."}'),
 ('story.values', '{"title":"What we value","items":[{"title":"Craft","body":"Every drink is made to order, by hand."},{"title":"Honesty","body":"Real ingredients, clear prices, no surprises."},{"title":"Joy","body":"A drink should make your day a little brighter."},{"title":"Care","body":"For our team, our growers and our neighbourhood."}]}'),
 ('footer', '{"blurb":"Premium drinks, made to order. Every sip, a new experience."}');

insert into public.promotions (title, body, cta_label, cta_href, sort_order) values
 ('Vanilla Cloud is here', 'Our seasonal universe — soft vanilla bean, espresso and cream. For a limited time.', 'Try it', '/drinks/vanilla-cloud', 1);

-- Midnight Mocha has no product photography yet: listed as "coming soon", not orderable until an image is uploaded.
update public.products set available = false where slug = 'midnight-mocha';
