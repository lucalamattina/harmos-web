# Harmos Web

Frontend de Harmos, el sistema de gestión de pacientes, informes, horarios y anuncios para el equipo terapéutico de Harmos Asociación Civil. Consume la API de [harmos-api](https://github.com/lucalamattina/harmos-api).

## Tecnologías

- React 18 con Create React App
- React Router, React Bootstrap y React Big Calendar
- Axios para consumir la API
- Jest y React Testing Library

## Requisitos

- Node.js 18
- Yarn 1.x

## Ejecutar localmente

```bash
yarn install
yarn start
```

La app queda en `http://localhost:3000`. Necesita la API corriendo: ver el README de harmos-api.

### Variables de entorno

| Variable | Uso |
|---|---|
| `REACT_APP_API_URL` | URL base de la API, sin `/api` al final |

`.env.development` apunta a `http://localhost:8080` y `.env.production` a la API de Heroku. Para un valor propio, usá `.env.local`, que no se sube al repositorio. Después de cambiar una variable hay que reiniciar `yarn start`.

## Comandos

| Comando | Qué hace |
|---|---|
| `yarn start` | Servidor de desarrollo con recarga automática |
| `yarn test` | Tests en modo watch |
| `yarn build` | Build de producción en `build/` |

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/api` | Cliente de Axios: agrega el token y, ante un 401, vuelve al login |
| `src/context` | Sesión del usuario (`AuthContext`) |
| `src/components` | Pantallas y componentes: anuncios, pacientes, horarios, informes, perfil, panel de administración y páginas de error |
| `src/containers` | Contenedor de la pantalla de login |
| `src/hooks` | Hooks propios (cache, sincronización periódica, detección de mobile) |
| `src/utils` | Funciones auxiliares (fechas, archivos, errores de la API) |
| `src/resources` | Imágenes |

## Autenticación

El login envía email y contraseña a `/api/authenticate` y guarda el JWT en `localStorage` con la clave `token`. Todas las rutas, salvo login y recuperación de contraseña, requieren sesión. Las opciones de administración se muestran solo a usuarios con rol de administrador; los permisos los valida la API.

## Deploy

Heroku (`harmos-web-v2`) deploya automáticamente cada push a `main`. El build usa `.env.production` y la app se sirve con `serve`.
