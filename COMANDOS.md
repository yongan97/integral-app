# Comandos Integral - Referencia Rápida

## Setup Inicial (Una sola vez)

```bash
# 1. Instalar dependencias
npm install

# 2. Copiar variables de entorno
cp .env.example .env.local

# 3. Editar .env.local y agregar DATABASE_URL
# nano .env.local  # o usar tu editor preferido

# 4. Aplicar schema a la base de datos
npm run db:push

# 5. (Opcional) Abrir Drizzle Studio para verificar
npm run db:studio

# 6. Iniciar desarrollo
npm run dev
```

---

## Desarrollo

```bash
# Servidor de desarrollo (puerto 3000)
npm run dev

# Type checking
npm run type-check

# Linting
npm run lint          # Solo revisar
npm run lint:fix      # Revisar y arreglar

# Formatting
npm run format        # Formatear todos los archivos
npm run format:check  # Solo revisar formato

# Validar todo antes de commit
npm run validate
```

---

## Base de Datos

```bash
# Aplicar schema sin migraciones (desarrollo)
npm run db:push

# Generar migraciones desde schema
npm run db:generate

# Ejecutar migraciones (producción)
npm run db:migrate

# Abrir Drizzle Studio (GUI para explorar DB)
npm run db:studio
```

---

## Testing

```bash
# Tests en watch mode
npm run test

# Ejecutar tests una vez
npm run test:run

# Abrir UI de tests
npm run test:ui
```

---

## Producción

```bash
# Build para producción
npm run build

# Iniciar servidor de producción
npm run start
```

---

## Comandos Útiles

```bash
# Limpiar cache de Next.js
rm -rf .next

# Reinstalar dependencias
rm -rf node_modules package-lock.json
npm install

# Ver estructura del proyecto
tree -I 'node_modules|.next|drizzle'

# Generar secret para NextAuth
openssl rand -base64 32
```

---

## Git Workflow

```bash
# Antes de hacer commit
npm run validate

# Commit
git add .
git commit -m "feat: descripción del cambio"

# Push
git push origin main
```

---

## Deploy a Vercel

### Via CLI
```bash
# Instalar Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel

# Deploy a producción
vercel --prod
```

### Via Dashboard
1. Conectar repositorio en vercel.com
2. Agregar `DATABASE_URL` en Environment Variables
3. Deploy automático en cada push

---

## Troubleshooting

```bash
# Reiniciar servidor de desarrollo con cache limpio
rm -rf .next && npm run dev

# Verificar tipos sin compilar
npm run type-check

# Ver errores de ESLint detallados
npm run lint -- --debug

# Reinstalar dependencias limpias
rm -rf node_modules package-lock.json && npm install
```
