# EASYGO · Kiosko de opinión y panel de administración

> **Tu opinión, al instante.**

Aplicación web con dos perfiles:

| Perfil | Ruta | Para qué sirve |
|---|---|---|
| **Terminal del estudiante** | `/terminal` | Pantalla táctil (tablet) donde el estudiante da su opinión en segundos. 100 % anónima. |
| **Panel de administración** | `/admin` | Métricas, alertas, opiniones, servicios, reportes y configuración. Requiere iniciar sesión. |

Hecha con **Next.js 14**, **Tailwind CSS**, **Framer Motion** y **Supabase (PostgreSQL)**. Se despliega en **Vercel**.

---

## 1. Crear la base de datos (Supabase) · ~5 minutos

1. Entra a [supabase.com](https://supabase.com), crea una cuenta y pulsa **New project** (guarda la contraseña de la base de datos).
2. Abre **SQL Editor → New query**, pega el contenido de cada archivo y pulsa **Run**, **en este orden**:
   1. `supabase/schema.sql` (tablas y seguridad)
   2. `supabase/seed.sql` (7 servicios, causas y umbrales de alertas)
   3. `supabase/datos_ejemplo.sql` *(opcional)* (30 días de opiniones de ejemplo para que los gráficos no salgan vacíos)
3. Ve a **Authentication → Users → Add user → Create new user**. Escribe tu correo y una contraseña, y marca **Auto Confirm User**. Ese será tu acceso de administrador.
4. Ve a **Project Settings → API** y copia: **Project URL**, **anon public** y **service_role** (esta última es secreta).

## 2. Configurar y probar en tu computador

Necesitas [Node.js 18 o superior](https://nodejs.org).

```bash
npm install
cp .env.example .env.local      # en Windows: copy .env.example .env.local
```

Abre `.env.local` y pega las tres llaves del paso anterior. Luego:

```bash
npm run dev
```

- Terminal del estudiante: http://localhost:3000/terminal
- Panel de administración: http://localhost:3000/admin

## 3. Desplegar en Vercel

1. Sube esta carpeta a un repositorio de GitHub (el archivo `.env.local` **no** se sube, ya está ignorado).
2. En [vercel.com](https://vercel.com): **Add New → Project** → importa el repositorio.
3. En **Environment Variables** agrega las tres variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
4. Pulsa **Deploy**. Vercel te da un enlace como `https://easygo-app.vercel.app`.

Con ese enlace entran la tablet (`/terminal`) y tu laptop (`/admin`), desde cualquier red.

---

## Cómo usarlo en la demo

1. **Tablet:** abre `https://TU-ENLACE/terminal`, pulsa el ícono de pantalla completa (arriba a la derecha) y entrégasela a la persona que va a votar.
2. **Tu laptop:** inicia sesión en `/admin` y deja abierto **Inicio**. Verás aparecer cada voto en *Últimas opiniones* en unos 4 segundos, sin recargar.
3. **Alertas:** para la demo los umbrales están bajos. Con **2 votos negativos en 10 minutos** en un mismo servicio salta una alerta: aparece un aviso emergente, el contador rojo en el menú y el detalle en **Alertas**. Desde ahí se puede **Atender** y **Marcar como resuelta**.
4. Los umbrales se cambian en **Configuración** (para uso real, sube a 5 votos en 30 minutos).

### Consejos para la tablet
- Desactiva el bloqueo automático de pantalla y conéctala a la corriente.
- Opcional: agrégala a la pantalla de inicio (Compartir → *Añadir a pantalla de inicio*) para que abra sin barra del navegador.
- Para fijar el servicio de una tablet (sin que el estudiante elija): `/terminal?servicio=cafeteria`. Valores: `biblioteca`, `cafeteria`, `comedor`, `banos`, `laboratorio`, `secretaria`, `aula`. Opcional: `&nombre=Cafetería piso 1`.

---

## Flujo del estudiante

1. **Bienvenida** → *Empezar*
2. **Servicio** (si la tablet no lo trae fijo)
3. **Carita** de 1 a 5
4. Si es **negativa** (1 o 2): **causas** predefinidas del servicio (se pueden elegir varias) y comentario opcional. Si es positiva, termina de inmediato.
5. **Gracias** (¡Gracias! 💙 / Gracias por contarnos) y vuelve solo al inicio a los 5 segundos.

Se reinicia sola tras 30 segundos de inactividad. Si un mismo terminal envía más de 5 votos por minuto, muestra un mensaje amable y espera.

## Alertas

| Alerta | Regla (editable en Configuración) |
|---|---|
| Pico de votos negativos | N votos con carita 1 o 2 en M minutos en un servicio |
| Racha | K votos "Muy mal" seguidos |
| Caída de satisfacción | El promedio de la última hora baja X puntos frente al de 24 h |
| Problema recurrente | La misma causa se repite N veces en M minutos |
| Terminal inactivo | Un terminal que ya se conectó no reporta hace H horas |

Una alerta abierta no se duplica. Al resolverla, solo cuentan los votos que lleguen después.

## Panel de administración

- **Inicio:** satisfacción promedio, opiniones, % positivas y negativas, alertas abiertas, tendencia, ranking de servicios, causas más frecuentes y últimas opiniones en vivo.
- **Alertas:** atender, resolver, reabrir y dejar notas internas.
- **Opiniones:** tabla con filtros (servicio, carita, causa, fechas) y búsqueda en comentarios.
- **Servicios y terminales:** editar las causas de cada servicio, ver el estado de cada tablet y abrir su kiosko. Al hacer clic en un servicio desde Inicio se ve su detalle.
- **Reportes:** resumen por servicio y periodo; **Descargar Excel** (CSV) y **Guardar PDF** (imprimir).
- **Configuración:** umbrales de alertas y cambio de contraseña.

## Privacidad

Las opiniones son **100 % anónimas**: no se pide ni se guarda nombre, correo, foto, IP ni cuenta del estudiante. Cada tablet solo tiene un código aleatorio propio para saber qué terminal envió el voto.

## Estructura

```
supabase/            schema.sql · seed.sql · datos_ejemplo.sql
src/app/terminal/    kiosko del estudiante
src/app/admin/       login y panel (inicio, alertas, opiniones, servicios, reportes, configuración)
src/app/api/         API: voto, servicios, ping de terminales y rutas del admin
src/lib/alertas.ts   motor de alertas
src/lib/metrics.ts   cálculo de métricas
middleware.ts        protege /admin y /api/admin
```

## Notas

- El panel se actualiza solo cada pocos segundos (no hace falta recargar).
- La llave `SUPABASE_SERVICE_ROLE_KEY` solo se usa en el servidor. Nunca la compartas ni la subas a GitHub.
- En el plan gratuito de Supabase el proyecto se pausa tras una semana sin uso: entra al panel de Supabase y pulsa **Restore** antes de una presentación si pasó mucho tiempo.
- Colores de marca: azul marino `#021F67` y turquesa `#019C9E`.
