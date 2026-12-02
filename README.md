# Sistema de Control de Laboratorios UTR — Aplicación móvil

Aplicación para consultar la disponibilidad de computadoras en los laboratorios de la UTR, asignar una estación y administrar equipos y sesiones. Está desarrollada con React Native y Expo para el Proyecto C de IDGS.

> Este repositorio contiene la aplicación móvil. No contiene la SPA web solicitada en la asignatura de Desarrollo Web Integral.

## Funcionalidades

- Inicio de sesión y registro de usuarios.
- Navegación con React Navigation: flujo de autenticación, pestañas y formulario de asignación.
- Vista de computadoras por laboratorio y estatus, con acceso a la asignación.
- Vista de sesión activa, reporte opcional de fallas y liberación de equipo.
- Vistas de administración para computadoras, periféricos, asignaciones y usuarios; incluyen cambios de rol y estatus.
- Cliente HTTP compartido que envía `x-api-token` y, cuando hay sesión, `Authorization: Bearer <token>`.
- Manejo de respuestas HTTP, incluida la limpieza de sesión ante `401` y el aviso de acceso restringido ante `403`.
- Persistencia con `expo-secure-store` en iOS/Android. La ejecución web usa `localStorage`.

## Requisitos

- Node.js y npm.
- Expo SDK 58 (las dependencias compatibles están declaradas en `package.json` y `package-lock.json`).
- Para ejecutar en Android: Android Studio/SDK y un emulador o dispositivo con depuración USB.
- Para compilar un APK local: Android SDK y JDK configurados en el equipo.

## Configuración

Desde la carpeta del proyecto:

```bash
npm ci
```

Crea un archivo `.env` a partir de `.env.example` y configura:

```dotenv
EXPO_PUBLIC_API_URL=https://proyecto-idgs9-v1.onrender.com
EXPO_PUBLIC_API_APP_TOKEN=REEMPLAZAR_CON_EL_TOKEN_DE_LA_API
```

`EXPO_PUBLIC_API_URL` apunta a la API utilizada por defecto en este proyecto. Actualízala si el servidor asignado es distinto. Sustituye el valor de ejemplo del token por el proporcionado para el entorno y no subas `.env` al repositorio. Las variables `EXPO_PUBLIC_*` se incorporan al cliente; no deben considerarse secretos una vez distribuida la aplicación.

## Ejecutar

```bash
npx expo start
```

Después, abre la aplicación con Expo Go si las dependencias nativas instaladas son compatibles, o usa:

```bash
npx expo start --android
```

Otros comandos disponibles:

```bash
npm run lint
npx tsc --noEmit
```

## Compilar APK local para Android

La entrega del proyecto requiere generar el APK localmente, sin EAS Build en la nube. En PowerShell:

```powershell
npx expo prebuild --platform android
Set-Location android
.\gradlew.bat assembleRelease
```

El APK de release se genera normalmente en:

```text
android\app\build\outputs\apk\release\app-release.apk
```

La carpeta `android` es generada por Expo y está excluida de Git. La compilación requiere que Android SDK y JDK estén instalados y configurados.

## Estructura

```text
src/
  components/   Componentes reutilizables de interfaz
  context/      Sesión y autenticación
  navigation/   Navegación Stack y Tab
  screens/      Login, registro, laboratorios, sesión y administración
  services/     Cliente HTTP y operaciones de API
  types/        Tipos de datos y contratos
  utils/        Almacenamiento, JWT, alertas y tema
```

## API utilizada

Las operaciones principales del Proyecto C se implementan en `src/services/authService.ts`, `src/services/userService.ts` y `src/services/labService.ts`:

| Método | Endpoint |
| --- | --- |
| `POST` | `/api/auth/register` |
| `POST` | `/api/auth/login` |
| `GET` | `/api/users` |
| `PATCH` | `/api/users/:id/role` |
| `GET` | `/api/labs/computers` |
| `POST` | `/api/labs/computers` |
| `POST` | `/api/labs/equipment` |
| `POST` | `/api/labs/assignments` |
| `GET` | `/api/labs/assignments` |
| `PATCH` | `/api/labs/assignments/:id/release` |

El código también contempla operaciones adicionales para editar computadoras/periféricos y cambiar el estatus de usuarios. Confirma con el equipo de backend que esas rutas estén disponibles: no todas están descritas en el documento del proyecto. La presencia de una llamada en el cliente no demuestra que la API remota esté activa ni que su respuesta coincida con el contrato esperado.

## Flujo Git

El flujo requerido para la entrega usa `main` para versiones finales, `develop` para integración y ramas `feature/*` o `fix/*` para cambios. Publica el trabajo mediante Pull Requests hacia `develop` y promueve la versión evaluada a `main`; mantén commits pequeños y descriptivos.

## Checklist de entrega

- Probar login, registro, permisos `USER`/`ADMIN`, errores `401`/`403` y todas las operaciones contra la API real.
- Generar e instalar el APK local de release y adjuntarlo como entregable.
- Añadir el enlace compartido de Figma a la entrega. La URL pública de despliegue web corresponde al repositorio web, no a este repositorio móvil.
- Validar con el backend cualquier endpoint adicional señalado arriba y confirmar si el monitor debe actualizarse automáticamente: la pantalla actual obtiene los datos desde la API, pero eso por sí solo no garantiza actualización en tiempo real.
## Link de figma para que vean el proceso creativo
https://www.figma.com/design/OTEwPChh21BbCeQUnPLG8X/labs?node-id=0-1&t=1G5wRBvLC2wBg8cb-1
