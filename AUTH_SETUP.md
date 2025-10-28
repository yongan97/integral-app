# Configuración de Autenticación con Google OAuth

Esta guía te ayudará a configurar la autenticación con Google en el proyecto Integral.

## 📋 Variables de Entorno Requeridas

Crea un archivo `.env.local` en la raíz del proyecto con las siguientes variables:

```env
# NextAuth Configuration
NEXTAUTH_SECRET=your-secret-here
NEXTAUTH_URL=http://localhost:3006

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

## 🔐 Generar NEXTAUTH_SECRET

Ejecuta este comando en tu terminal:

```bash
openssl rand -base64 32
```

Copia el resultado y úsalo como valor de `NEXTAUTH_SECRET`.

## 🔧 Configurar Google OAuth

### 1. Ir a Google Cloud Console

Ve a [Google Cloud Console](https://console.cloud.google.com/)

### 2. Crear un Proyecto (si no tienes uno)

- Click en el selector de proyectos en la parte superior
- Click en "Nuevo Proyecto"
- Dale un nombre (ej: "Integral Portfolio")
- Click en "Crear"

### 3. Habilitar Google+ API

- En el menú lateral, ve a **APIs y servicios** > **Biblioteca**
- Busca "Google+ API"
- Click en la API y luego "Habilitar"

### 4. Configurar Pantalla de Consentimiento OAuth

- Ve a **APIs y servicios** > **Pantalla de consentimiento de OAuth**
- Selecciona **Externo** (o Interno si es Workspace)
- Click en "Crear"
- Completa la información obligatoria:
  - **Nombre de la aplicación**: Integral Portfolio
  - **Correo del usuario de asistencia**: tu email
  - **Logo de la aplicación**: (opcional)
  - **Dominios autorizados**: (deja vacío para dev)
  - **Correo de contacto del desarrollador**: tu email
- Click en "Guardar y continuar"
- **Ámbitos**: Click en "Guardar y continuar" (usa los defaults)
- **Usuarios de prueba**: Agrega tu email de Gmail
- Click en "Guardar y continuar"

### 5. Crear Credenciales OAuth

- Ve a **APIs y servicios** > **Credenciales**
- Click en **+ Crear credenciales**
- Selecciona **ID de cliente de OAuth**
- Tipo de aplicación: **Aplicación web**
- Nombre: "Integral Web Client"
- **Orígenes de JavaScript autorizados**:
  ```
  http://localhost:3006
  ```
- **URIs de redirección autorizados**:
  ```
  http://localhost:3006/api/auth/callback/google
  ```
- Click en "Crear"

### 6. Copiar Credenciales

Se mostrará un modal con:
- **Tu ID de cliente**: Copia esto a `GOOGLE_CLIENT_ID`
- **Tu secreto de cliente**: Copia esto a `GOOGLE_CLIENT_SECRET`

## 📝 Archivo .env.local Final

Tu archivo `.env.local` debería verse así:

```env
# NextAuth Configuration
NEXTAUTH_SECRET=ABC123xyz789... # generado con openssl
NEXTAUTH_URL=http://localhost:3006

# Google OAuth
GOOGLE_CLIENT_ID=123456789-abcdefg.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-abcd1234efgh5678ijkl
```

## 🧪 Probar Login en Desarrollo

1. **Reinicia el servidor de desarrollo**:
   ```bash
   npm run dev
   ```

2. **Abre el navegador** en `http://localhost:3006`

3. **Haz click en "Iniciar Sesión"** en el navbar

4. **Serás redirigido** a `/signin`

5. **Click en "Continuar con Google"**

6. **Pantalla de consentimiento de Google**:
   - Selecciona tu cuenta de Gmail
   - Verás un warning de "Google hasn't verified this app" (es normal en dev)
   - Click en "Advanced" > "Go to Integral Portfolio (unsafe)"
   - Autoriza los permisos

7. **Redirección exitosa**: Serás redirigido a `/portfolio`

8. **Verifica la sesión**:
   - Deberías ver tu avatar en el navbar
   - Los links de navegación ahora están visibles
   - Puedes acceder a todas las rutas protegidas

## 🔒 Rutas Protegidas

Las siguientes rutas requieren autenticación:
- `/portfolio`
- `/historico`
- `/ingesta`
- `/settings`

Si intentas acceder sin login, serás redirigido a `/signin`.

## 🐛 Troubleshooting

### Error: "redirect_uri_mismatch"
- Verifica que `NEXTAUTH_URL` coincida con el origen configurado en Google
- Verifica que el redirect URI en Google sea: `http://localhost:3006/api/auth/callback/google`

### Error: "invalid_client"
- Verifica que `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` sean correctos
- Asegúrate de copiar las credenciales completas sin espacios

### No se carga el avatar
- Es normal si la API de Google+ no está habilitada
- La funcionalidad de login seguirá funcionando

### Port diferente (3000, 3001, etc.)
- Si tu servidor corre en un puerto diferente, actualiza:
  - `NEXTAUTH_URL` en `.env.local`
  - Los URIs en Google Cloud Console

## 🚀 Producción

Para producción, necesitarás:
1. Cambiar `NEXTAUTH_URL` a tu dominio real (ej: `https://integral.app`)
2. Agregar el dominio a **Orígenes autorizados** en Google Console
3. Agregar `https://tu-dominio.com/api/auth/callback/google` a **URIs de redirección**
4. Cambiar el estado de la app de "Testing" a "Production" en la pantalla de consentimiento
5. Generar un nuevo `NEXTAUTH_SECRET` para producción

## 📚 Referencias

- [NextAuth.js Documentation](https://next-auth.js.org/)
- [Google OAuth Documentation](https://developers.google.com/identity/protocols/oauth2)
- [Google Cloud Console](https://console.cloud.google.com/)
