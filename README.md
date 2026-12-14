# Rifa Solidaria — Sistema de Control, Consulta, Impresión y Sorteo

Sistema **full-stack (Node.js / Next.js + PostgreSQL Neon)** con **Clean Architecture** y diseño **Mobile-First**, pensado para gestionar rifas solidarias de forma rápida y transparente.

## Funcionalidades
- **Login seguro (JWT en cookie `HttpOnly` + hash `scrypt`):**
  - **Panel Admin (`/admin`)**: crea cuentas de organizadores rápido (con generador y copiado de credenciales en 1 clic), activa/desactiva usuarios y resetea claves.
  - **Múltiples organizadores por rifa**: quien crea una rifa puede agregar/quitar co-organizadores que también pueden vender tickets y operar la rifa.
- **Control de tickets (Mobile-First):**
  - Cantidad de números editable (ej. 500, ampliable o reducible sin perder vendidos).
  - Por cada ticket: **Nombre completo**, **Teléfono**, **CI (opcional)** y notas, con registro automático de quién lo vendió y botón directo de comprobante por WhatsApp.
- **Acciones en 1 clic:**
  - **Exportar a Excel (`.xlsx`)**: tabla de vendidos (o todos) + hoja resumen.
  - **Exportar a PDF**: tabla lista para compartir/archivar.
  - **Consulta pública (`/consulta/[slug]`)**: enlace sin login para que cualquier persona verifique su ticket por número, nombre, CI o teléfono (enmascarando datos sensibles) y vea números disponibles.
  - **Tickets para imprimir y recortar (`/rifas/[id]/imprimir`)**: diseño A4 con bordes punteados, filtro por vendidos/rango/todos y talón desprendible opcional.
  - **Ruleta de sorteo (`/rifas/[id]/sorteo`)**: ruleta visual con aleatoriedad criptográfica solo sobre tickets vendidos e historial de ganadores oficiales.

## Arquitectura (Clean Architecture)
```
src/
├── domain/          # Entidades puras, reglas de negocio, errores e interfaces de repositorio
├── application/     # Casos de uso y puertos (IPasswordHasher, ITokenService)
├── infrastructure/  # Adaptadores PostgreSQL (Neon), Scrypt, JWT (jose) y contenedor DI
├── presentation/    # Componentes mobile-first, helpers HTTP y exportadores Excel/PDF
└── app/             # Rutas Next.js (páginas + controladores REST /api/*)
```

---

## Puesta en marcha con tu base de datos Neon (5 minutos)

### 1. Configura tus variables de entorno
Copia `.env.example` a `.env` y pega tu **Connection String (Pooled)** desde [console.neon.tech](https://console.neon.tech):

```bash
cp .env.example .env
```

Edita `.env` con tu `DATABASE_URL`, un `JWT_SECRET` largo y el correo/clave que quieras para tu usuario **Admin**.

### 2. Inicializa (o vacía y reinicia) tu proyecto de Neon
Si el proyecto de Neon que tienes **no se usa y quieres vaciarlo por completo** antes de crear las tablas nuevas + tu usuario Admin:

```bash
npm run db:reset
```

Si prefieres **solo crear las tablas faltantes y el Admin sin borrar nada**:

```bash
npm run db:setup
```

### 3. Probar en local
```bash
npm run dev
```
Abre `http://localhost:3000/login` e inicia sesión con el correo y contraseña de tu `ADMIN_*`.

---

## Despliegue rápido

### Opción A: Vercel (Recomendado — 3 minutos)
1. Sube este proyecto a un repositorio en GitHub.
2. En [vercel.com](https://vercel.com) → **Add New Project** → importa el repo.
3. En **Environment Variables**, agrega:
   - `DATABASE_URL` (tu connection string Pooled de Neon)
   - `JWT_SECRET` (clave aleatoria de 32+ caracteres)
4. Clic en **Deploy** (ya corriste `npm run db:reset` o `npm run db:setup` contra Neon, así que al terminar el deploy ya puedes entrar directo con tu cuenta Admin).

### Opción B: Hostinger (Node.js Web App / VPS)
1. Sube el repo (o conéctalo por Git en hPanel → Hosting → Node.js).
2. Configura las mismas variables `DATABASE_URL` y `JWT_SECRET`.
3. Comando de build: `npm run build`
4. Comando de inicio: `npm run start`
