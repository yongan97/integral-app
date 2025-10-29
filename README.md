# Integral

Sistema integral de gestión de portafolio de inversiones. Importa, consolida y analiza tus posiciones de múltiples cuentas y brokers en un solo lugar.

## Stack Tecnológico

- **Frontend**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: PostgreSQL (Neon/Supabase) + Drizzle ORM
- **Exports**: ExcelJS + @react-pdf/renderer
- **Deploy**: Vercel

## Estructura del Proyecto

```
integral-app/
├── src/
│   ├── app/
│   │   ├── api/              # API routes
│   │   │   ├── accounts/     # Gestión de cuentas
│   │   │   ├── transactions/ # Gestión de transacciones
│   │   │   └── export/       # Exportación de datos
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   └── ui/               # Componentes shadcn/ui
│   ├── db/
│   │   ├── index.ts          # Configuración Drizzle
│   │   └── schema.ts         # Esquemas de base de datos
│   ├── lib/
│   │   ├── exports/          # Utilidades para Excel y PDF
│   │   └── utils.ts
│   └── types/
│       └── index.ts          # Tipos compartidos
├── drizzle/                  # Migraciones de DB
├── drizzle.config.ts
├── .env.local
└── package.json
```

## Configuración Inicial

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar Base de Datos

Opción A - **Neon** (Recomendado):
1. Crear cuenta en [Neon](https://neon.tech)
2. Crear un nuevo proyecto
3. Copiar la connection string

Opción B - **Supabase**:
1. Crear cuenta en [Supabase](https://supabase.com)
2. Crear un nuevo proyecto
3. Ir a Settings > Database > Connection string (URI)

### 3. Variables de Entorno

Editar `.env.local`:

```env
DATABASE_URL="postgresql://user:password@host/database?sslmode=require"
```

### 4. Ejecutar Migraciones

```bash
# Generar migraciones
npm run db:generate

# Aplicar migraciones
npm run db:push
```

### 5. Iniciar Desarrollo

```bash
npm run dev
```

Visitar [http://localhost:3000](http://localhost:3000)

## Scripts Disponibles

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Crea build de producción |
| `npm run start` | Inicia servidor de producción |
| `npm run lint` | Ejecuta ESLint |
| `npm run db:generate` | Genera migraciones de Drizzle |
| `npm run db:push` | Aplica cambios al schema sin migraciones |
| `npm run db:migrate` | Ejecuta migraciones pendientes |
| `npm run db:studio` | Abre Drizzle Studio (GUI para DB) |

## Esquema de Base de Datos

### Tables

#### `users`
- Usuarios del sistema
- Campos: id, email, name, createdAt, updatedAt

#### `accounts`
- Cuentas de inversión
- Campos: id, userId, name, institution, accountNumber, currency
- Relación: Pertenece a User

#### `transactions`
- Transacciones financieras
- Campos: id, accountId, date, description, amount, type, category, ticker, quantity, price
- Relación: Pertenece a Account
- Índices: accountId, date, ticker

#### `holdings`
- Tenencias actuales de activos
- Campos: id, accountId, ticker, quantity, averagePrice, currentPrice, lastUpdated
- Relación: Pertenece a Account
- Índices: accountId, ticker

## API Endpoints

### Accounts

```typescript
// GET /api/accounts?userId={uuid}
// Obtener todas las cuentas de un usuario

// POST /api/accounts
// Crear nueva cuenta
{
  userId: string;
  name: string;
  institution: string;
  accountNumber?: string;
  currency: string;
}
```

### Transactions

```typescript
// GET /api/transactions?accountId={uuid}&from={date}&to={date}
// Obtener transacciones de una cuenta (con filtros opcionales de fecha)

// POST /api/transactions
// Crear nueva transacción
{
  accountId: string;
  date: Date;
  description: string;
  amount: string;
  type: 'debit' | 'credit';
  category?: string;
  ticker?: string;
  quantity?: string;
  price?: string;
}
```

### Export

```typescript
// GET /api/export?type={transactions|holdings}&format={xlsx|pdf}&accountId={uuid}
// Exportar datos en Excel o PDF
```

## Desarrollo

### Agregar un nuevo componente UI

```bash
npx shadcn@latest add [component-name]
```

### Modificar el Schema

1. Editar `src/db/schema.ts`
2. Generar migración: `npm run db:generate`
3. Aplicar cambios: `npm run db:push`

### Tipos TypeScript

Todos los tipos se generan automáticamente desde el schema de Drizzle:

```typescript
import type { User, Account, Transaction, Holding } from "@/db/schema";
```

## Exports

### Excel

```typescript
import { exportTransactionsToExcel } from "@/lib/exports/excel";

const buffer = await exportTransactionsToExcel(transactions, {
  filename: "transactions.xlsx",
  includeMetadata: true,
});
```

### PDF

```typescript
import { generateTransactionsPDF } from "@/lib/exports/pdf";

const buffer = await generateTransactionsPDF(
  transactions,
  "My Report Title"
);
```

## Deploy a Vercel

1. Hacer commit de cambios:
```bash
git add .
git commit -m "feat: initial setup"
```

2. Conectar repositorio con Vercel
3. Agregar variable de entorno `DATABASE_URL` en Vercel
4. Deploy automático

## Seguridad

- ✅ Validación de datos con Zod
- ✅ Tipado estricto con TypeScript
- ✅ Sanitización de queries con Drizzle ORM
- ✅ Variables de entorno para secrets
- ✅ Logs de errores sin exponer datos sensibles

## Manejo de Errores

Todos los API routes incluyen:
- Try-catch blocks
- Logging de errores en servidor
- Respuestas de error estructuradas
- Status codes apropiados

## Próximos Pasos

- [ ] Implementar autenticación con NextAuth
- [ ] Agregar dashboard con gráficos
- [ ] Implementar importación de archivos
- [ ] Agregar cálculos de performance
- [ ] Implementar búsqueda y filtros avanzados
- [ ] Agregar tests unitarios

## Soporte

Para problemas o preguntas, revisar:
- [Next.js Docs](https://nextjs.org/docs)
- [Drizzle ORM Docs](https://orm.drizzle.team)
- [shadcn/ui Docs](https://ui.shadcn.com)
