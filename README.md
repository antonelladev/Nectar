<div align="center">

<img src="public/brand/drop.svg" alt="" width="56" />

# NECTAR

### Every sip, a new experience.

**Una experiencia web cinematográfica para descubrir, personalizar y pedir bebidas,<br/>con un sistema de pedidos real detrás de cada animación.**

[**🌐 Ver en vivo → nectar.antonella.cloud**](https://nectar.antonella.cloud)

![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19.3-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-3-0AE448?logo=greensock&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_17-3FCF8E?logo=supabase&logoColor=white)
![AWS Amplify](https://img.shields.io/badge/AWS_Amplify-Hosting-FF9900?logo=awsamplify&logoColor=white)
![Resend](https://img.shields.io/badge/Resend-Email-000000?logo=resend&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-DNS-F38020?logo=cloudflare&logoColor=white)

<br/>

<img width="1822" height="1098" alt="Captura de pantalla 2026-12-18 a las 2 23 10 a  m" src="https://github.com/user-attachments/assets/90fd7ccf-3b4c-4412-a611-4e839cdb002e" />

<img src="docs/screenshots/hero.webp" alt="Hero de NECTAR con el universo Matcha Ritual" width="100%" />

<img width="1600" height="795" alt="Screenshot" src="https://github.com/user-attachments/assets/8414ec6d-1c5d-41be-8bb6-31efdb226e98" />

<img width="2618" height="1292" alt="Screenshot2" src="https://github.com/user-attachments/assets/da9bf55e-9d8c-4cda-b76c-9e988d8bc81b" />

</div>

---

## Índice

- [¿Qué es NECTAR?](#qué-es-nectar)
- [Funciones](#funciones)
- [Capturas](#capturas)
- [Stack](#stack)
- [Arquitectura](#arquitectura)
- [Cómo viaja un pedido](#cómo-viaja-un-pedido)
- [Seguridad](#seguridad)
- [Desarrollo local](#desarrollo-local)
- [Variables de entorno](#variables-de-entorno)
- [Despliegue](#despliegue)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Documentación](#documentación)
- [Derechos de autor](#derechos-de-autor)

---

## ¿Qué es NECTAR?

NECTAR no es la típica plantilla de cafetería. Cada bebida es **un universo propio**, con su paleta, su tipografía gigante de fondo, sus ingredientes flotando en capas y sus transiciones. Entras por una apertura animada, recorres los sabores deslizando o con flechas, armas tu bebida ingrediente por ingrediente y la pides de verdad.

Detrás de la parte visual hay un comercio completo: catálogo en Postgres, precios recalculados en el servidor, cuentas de cliente, pago por QR bancario verificado por el personal, correos transaccionales y un panel de administración con el que el negocio se maneja sin tocar código.

**La colección inicial** tiene seis universos: Matcha Ritual, Caramel Cloud, Strawberry Crush, Tropical Escape, Berry Dream y Midnight Mocha. No es un límite: cada producto lleva su tema (colores, palabra de fondo, partículas, movimiento) guardado en la base de datos, así que **una bebida nueva creada desde el panel se convierte en un universo nuevo sin escribir una línea de código**.

---

## Funciones

### 🎬 Experiencia pública

- **Apertura cinematográfica** breve, que se puede saltar y respeta `prefers-reduced-motion`.
- **Hero inmersivo** con navegación circular entre sabores. Fondo, tipografía, producto y partículas cambian coordinados con GSAP.
- **Gestos táctiles y mouse**: swipe en el teléfono, flechas y selector inferior en desktop.
- **Explorador de bebidas** y **menú completo** con categorías, búsqueda, filtros y orden.
- **Página de cada bebida** pre-renderizada desde la base de datos, con SEO, Open Graph, `sitemap.xml` y `robots.txt`.
- **Página *Our Story*** con contenido editable desde el panel.
- **Diseño responsive de verdad**: el móvil tiene su propio diseño, no una versión encogida del desktop.

### 🧋 Personalizador en vivo

- Tamaño, leche, dulzor, crema, toppings y extras, **configurables por producto**.
- **Vista previa por capas**: los toppings aparecen sobre el vaso a medida que los eliges.
- **Precio en tiempo real** con cada recargo, recalculado otra vez en el servidor al confirmar.

### 🛍️ Bolsa, cuentas y checkout

- **Bolsa persistente** entre páginas y recargas, con cada personalización visible.
- **Cuentas de cliente** con registro, confirmación por correo e historial en *Mis pedidos* (incluye el estado del pago).
- **Checkout con inicio de sesión obligatorio**: la bolsa se conserva mientras el cliente entra o crea su cuenta.
- **Validación de celular boliviano** (+591) y aviso claro de lo que falta antes de confirmar.
- **Retiro con fecha y hora** según horarios, días bloqueados y capacidad por franja.
- **Número de pedido oficial generado por el servidor** (`NECTAR-2026-0001`) y una página de confirmación protegida con un token.

### 📱 Pago por QR bancario

- Al confirmar, el cliente ve **el QR de la tienda con el monto exacto** y paga desde la app de su banco.
- Toca *Ya pagué*; la página se actualiza sola mientras la tienda revisa.
- El personal **marca el pago como recibido desde el panel**. Hasta entonces, la base de datos **no deja confirmar ni preparar el pedido**.
- Los QR vencidos no se ofrecen en el checkout.
- También hay métodos manuales configurables, como pagar en la tienda.

### ✉️ Correos con Resend

- **Alerta a la tienda** por cada pedido nuevo y por cada pago QR reportado, a un correo privado que se configura en el panel.
- **Confirmación al cliente** con el resumen del pedido, en su idioma.
- **Aviso de pago recibido** al cliente.
- Cada envío queda en los registros del servidor, y un correo que falla nunca hace fallar un pedido.

### 🌎 Español e inglés

- Selector **ES / EN** en el encabezado y en el menú del teléfono.
- Detecta el idioma del navegador, recuerda la elección y **cambia al instante, sin recargar ni parpadear**: las páginas siguen pre-renderizadas.
- Las fechas siguen el idioma elegido.

### 🛠️ Panel de administración

- **Resumen** del día y **cola de pedidos** con filtros por estado y búsqueda por número, nombre o teléfono.
- **Detalle de pedido** con línea de tiempo: pendiente → confirmado → en preparación → listo → entregado.
- **Productos**: precios, descripciones, fotos (Supabase Storage), disponibilidad, archivado y el **editor del universo visual** (colores, palabra, partículas).
- **Categorías**, **grupos de personalización** con sus opciones y recargos, y exclusiones por producto.
- **Horarios**, días de atención, franjas bloqueadas y capacidad de retiro.
- **Contenido** de la web, **ajustes de la tienda**, redes, **métodos de pago** (incluido el QR y su vencimiento) y correo de alertas.
- **Roles** `owner` > `manager` > `staff`, cada uno con lo suyo.
- Cada cambio se refleja en el sitio público sin redeploy.

---

## Capturas

Tomadas del sitio en vivo, [nectar.antonella.cloud](https://nectar.antonella.cloud), en diciembre de 2026.

### Inicio y bebidas

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/hero.webp" alt="Hero con el universo Matcha Ritual" /></td>
    <td width="50%"><img src="docs/screenshots/explorer.webp" alt="Explorador de bebidas" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Hero con un universo por bebida</sub></td>
    <td align="center"><sub>Seis universos, a un sorbo de distancia</sub></td>
  </tr>
</table>

### Menú, personalizador y pedido

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/menu.webp" alt="Menú con categorías" /></td>
    <td width="50%"><img src="docs/screenshots/customizer.webp" alt="Personalizador de Caramel Cloud" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Menú con categorías y filtros</sub></td>
    <td align="center"><sub>Personalizador con precio en vivo</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/bag.webp" alt="Bolsa con una bebida" /></td>
    <td width="50%"><img src="docs/screenshots/checkout.webp" alt="Checkout: iniciar sesión para pedir" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Bolsa persistente</sub></td>
    <td align="center"><sub>Checkout: se entra con la cuenta y la bolsa se guarda</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/signup.webp" alt="Crear cuenta" /></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><sub>Crear cuenta</sub></td>
  </tr>
</table>

### En el teléfono

<table>
  <tr>
    <td><img src="docs/screenshots/mobile-home.webp" alt="Inicio en el teléfono" /></td>
    <td><img src="docs/screenshots/mobile-explorer.webp" alt="Explorador de bebidas en el teléfono" /></td>
    <td><img src="docs/screenshots/mobile-menu.webp" alt="Menú en el teléfono" /></td>
    <td><img src="docs/screenshots/mobile-customizer.webp" alt="Personalizador de Strawberry Crush en el teléfono" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Hero con swipe</sub></td>
    <td align="center"><sub>Bebidas</sub></td>
    <td align="center"><sub>Menú</sub></td>
    <td align="center"><sub>Personalizador</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/mobile-bag.webp" alt="Bolsa en el teléfono" /></td>
    <td><img src="docs/screenshots/mobile-checkout.webp" alt="Checkout en el teléfono: iniciar sesión" /></td>
    <td><img src="docs/screenshots/mobile-signup.webp" alt="Crear cuenta en el teléfono" /></td>
    <td></td>
  </tr>
  <tr>
    <td align="center"><sub>Bolsa</sub></td>
    <td align="center"><sub>Entrar para pedir</sub></td>
    <td align="center"><sub>Crear cuenta</sub></td>
    <td></td>
  </tr>
</table>

---

## Stack

| Capa | Tecnología | Para qué |
|---|---|---|
| Framework | **Next.js 16.5** (App Router, Server Actions, `cacheComponents`, Turbopack) · **React 19.3** · **TypeScript** | Páginas pre-renderizadas, acciones del servidor y caché por etiquetas |
| Estilos | **Tailwind CSS 4** + variables CSS por universo | Los colores de cada universo llegan desde la base de datos en tiempo de ejecución |
| Animación | **GSAP 3** (+ ScrollTrigger) · **Motion** | GSAP para las secuencias cinematográficas, Motion para microinteracciones |
| Estado y validación | **Zustand** · **Zod** | Bolsa persistente en el cliente y validación de formularios |
| Datos | **Supabase**: Postgres 17, Auth, Storage | Catálogo, pedidos, cuentas, roles e imágenes, con RLS en cada tabla |
| Correo | **Resend** | Correos transaccionales para la tienda y el cliente |
| Hosting | **AWS Amplify** (SSR) | Despliegue y certificado HTTPS |
| DNS | **Cloudflare** | Dominio `nectar.antonella.cloud` |

---

## Arquitectura

```mermaid
flowchart LR
    U["Cliente<br/>(navegador / móvil)"] -->|HTTPS| CF["Cloudflare DNS<br/>nectar.antonella.cloud"]
    CF --> AMP["AWS Amplify<br/>Next.js 16 SSR"]
    S["Personal de la tienda"] -->|/admin| CF

    subgraph APP["Aplicación Next.js"]
      PAGES["Páginas pre-renderizadas<br/>hero · menú · bebidas · story"]
      ACT["Server Actions<br/>checkout · cuenta · panel"]
      PROXY["proxy.ts<br/>sesión y guardia de /admin"]
    end
    AMP --- APP

    ACT -->|clave publicable + sesión del usuario| SB
    PAGES -->|catálogo en caché| SB
    subgraph SB["Supabase"]
      PG[("Postgres 17<br/>RLS · place_order()")]
      AUTH["Auth<br/>clientes y staff"]
      ST["Storage<br/>bucket media"]
    end

    ACT -->|API| RS["Resend<br/>correos"]
    RS --> U
    RS --> S
```

**Ideas clave**

- **Un solo objeto de tema por producto.** El hero, el explorador, la página de la bebida y la confirmación se dibujan desde el mismo `theme` (jsonb validado por un `CHECK` en Postgres y un tipo en TypeScript).
- **El navegador solo muestra precios.** El servidor los vuelve a calcular siempre.
- **Sin clave de servicio en la app.** Todo corre como el usuario que inició sesión, y Postgres aplica los permisos.
- **Caché por etiquetas.** Cada cambio en el panel invalida su etiqueta (`catalog`, `content`, `settings`) y el sitio público lo muestra sin redeploy.

---

## Cómo viaja un pedido

```mermaid
sequenceDiagram
    autonumber
    actor C as Cliente
    participant N as Next.js (Server Action)
    participant DB as Postgres (place_order)
    participant R as Resend
    actor T as Tienda (panel)

    C->>N: Confirmar pedido (bolsa + datos + retiro)
    N->>N: Valida el formulario con Zod y exige sesión
    N->>DB: place_order(jsonb)
    DB->>DB: Relee productos y opciones, recalcula precios,<br/>valida la franja de retiro y asigna NECTAR-2026-0001
    DB-->>N: Número + token de la página de confirmación
    N->>R: Alerta a la tienda y confirmación al cliente
    alt Pago por QR
        C->>C: Ve el QR con el monto exacto y paga en su banco
        C->>N: "Ya pagué"
        N->>R: Aviso de pago reportado a la tienda
        T->>DB: Marca el pago como recibido
        DB->>DB: Recién ahora el pedido puede confirmarse
        N->>R: "Pago recibido" al cliente
    end
    T->>DB: Confirmado → En preparación → Listo → Entregado
```

`place_order()` hace todo en **una sola transacción**: rechaza productos agotados o archivados, aplica las reglas de cada grupo de opciones (obligatorio, máximo de selecciones, productos excluidos), ignora los precios que manda el navegador, revisa horarios, días bloqueados y capacidad, y guarda el pedido con una copia JSON de lo que se pidió.

---

## Seguridad

- **RLS en todas las tablas.** Los visitantes solo leen el catálogo, el contenido y los ajustes publicados.
- **Tres capas para `/admin`**: `proxy.ts` saca a quien no inició sesión, cada página y acción revisa el rol, y Postgres vuelve a aplicar los mismos roles.
- **Roles**: `staff` (resumen y pedidos), `manager` (además catálogo, personalización, horarios y contenido), `owner` (además ajustes y métodos de pago).
- **Pagos QR protegidos por la base de datos**: un trigger impide avanzar un pedido QR sin pago recibido y sella la fecha de pago.
- **La página de confirmación** pide un token aleatorio que solo recibe quien hizo el pedido.
- **Storage**: lectura pública, escritura solo para `manager` en adelante.
- **Secretos fuera del repo y del navegador.** La clave secreta de Supabase solo la usa un script que se corre a mano.

---

## Desarrollo local

**Requisitos:** Node.js 20+, npm y Docker (para el Supabase local).

```bash
# 1. Dependencias
npm install

# 2. Supabase local: Postgres + Auth + Storage
npx supabase start
npx supabase db reset          # aplica las migraciones y el seed (seis universos, opciones, horarios)

# 3. Variables de entorno
cp .env.example .env.local     # completa la URL y la clave publicable que muestra `npx supabase status`

# 4. Arrancar
npm run dev                    # http://localhost:3000
```

**Crear la primera cuenta del panel** (la contraseña va por variable de entorno, nunca como argumento):

```bash
SUPABASE_URL=... SUPABASE_SECRET_KEY=... NECTAR_ADMIN_PASSWORD='...' \
  node scripts/create-owner.mjs tu@correo.com "Tu nombre" owner
```

Luego entra en `/admin/login`.

**Procesar las imágenes originales** (normaliza formatos, recorta partículas y genera WebP):

```bash
python3 -I scripts/process_assets.py <carpeta Drinks> public/assets
```

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción (necesita la base de datos: las páginas de bebidas se pre-renderizan desde ella) |
| `npm run start` | Sirve el build |
| `npm run lint` | ESLint |

---

## Variables de entorno

Solo los nombres. Los valores van en `.env.local` en desarrollo y en la configuración de Amplify en producción, **nunca en el repositorio**.

| Variable | Dónde se usa | Pública |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | App: URL del proyecto Supabase | Sí |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | App: clave publicable de Supabase | Sí |
| `NEXT_PUBLIC_SITE_URL` | App: URL base para enlaces, SEO y correos | Sí |
| `RESEND_API_KEY` | Servidor: envío de correos (sin ella, los correos se omiten y el pedido sigue) | No |
| `EMAIL_FROM` | Servidor: remitente de los correos (opcional) | No |
| `SUPABASE_URL` | Solo `scripts/create-owner.mjs` | No |
| `SUPABASE_SECRET_KEY` | Solo `scripts/create-owner.mjs`, nunca en la app | No |
| `NECTAR_ADMIN_PASSWORD` | Solo `scripts/create-owner.mjs` | No |

---

## Despliegue

- **Hosting:** AWS Amplify (Gen 3, SSR). Se despliega con `aws amplifygen3 deploy`.
- **Base de datos:** migraciones de `supabase/migrations` aplicadas en orden y luego `supabase/seed.sql`.
- **Dominio:** Cloudflare apunta `nectar` a Amplify con un CNAME en modo *DNS only*, así Amplify emite y renueva el certificado HTTPS.
- **Correo:** Resend, con el dominio de envío verificado.

Detalles en [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Estructura del proyecto

```
src/
  app/
    (site)/            sitio público: inicio, menú, bebidas, checkout, pedido, cuenta, story
    admin/             panel privado: pedidos, productos, categorías, opciones, horarios, contenido, ajustes
    actions/           server actions del sitio (pedido, cuenta, bolsa)
    auth/confirm/      confirmación de correo
  components/          hero, universe, explorer, customizer, bag, checkout, order, menu, admin, i18n…
  lib/
    supabase/          clientes de servidor y navegador (sin clave de servicio)
    catalog/           consultas tipadas y temas de cada universo
    email/             envío con Resend y plantillas
    i18n/              ES / EN
    pricing.ts         cálculo de precios para mostrar (el servidor recalcula)
  proxy.ts             sesión de Supabase y guardia de /admin
supabase/
  migrations/          esquema, RLS, funciones, cuentas, pagos QR, correos
  seed.sql             colección inicial
scripts/               create-owner.mjs, process_assets.py
docs/                  arquitectura, marca, auditoría, inventario de recursos y capturas
```

---

## Documentación

- [Arquitectura](docs/ARCHITECTURE.md)
- [Marca](docs/BRAND.md)
- [Auditoría inicial](docs/AUDIT.md)
- [Inventario de recursos](docs/ASSET_INVENTORY.md)
- [Despliegue](docs/DEPLOYMENT.md)

---

## Derechos de autor

© 2026 Antonella Dev. Todos los derechos reservados.

NECTAR es un proyecto privado. El código, el diseño, la marca, los textos y las imágenes de este repositorio no tienen licencia abierta: no se pueden copiar, modificar, distribuir ni usar sin permiso escrito de la titular. Los detalles están en [LICENSE](LICENSE).

---

<div align="center">

Hecho con 🍵 por [**Antonella Dev**](https://github.com/antonelladev)

**[nectar.antonella.cloud](https://nectar.antonella.cloud)**

</div>
