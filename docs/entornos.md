# Entornos y deploy del frontend

La tienda es una aplicación de Create React App y corre en tres entornos. La
única diferencia entre ellos son dos variables:

| Entorno | Rama | Dónde corre | A qué backend le pega |
|---|---|---|---|
| Local | la que esté en uso | `localhost:3000` | `localhost:8000` |
| Desarrollo | `dev` | Vercel, entorno *Preview* | el backend de la rama `dev` |
| Producción | `main` | Vercel, entorno *Production* | `beervana-backend.vercel.app` |

## Las dos variables

| Variable | Para qué |
|---|---|
| `REACT_APP_API_URL` | La base de la API, con el prefijo `/my_api` incluido |
| `REACT_APP_GOOGLE_CLIENT_ID` | El Client ID del cliente OAuth de Google, para dibujar el botón de ingreso |

Create React App solo expone al bundle las variables que empiezan con
`REACT_APP_`. Ninguna de las dos es secreta: las dos quedan escritas en el
JavaScript publicado y cualquiera puede leerlas. Por eso los archivos `.env`
de este repositorio sí van al control de versiones, al contrario de lo que
pasa en el backend.

## Un detalle que explica casi todos los problemas

**Create React App incrusta el valor de las variables al compilar, no las lee
al ejecutar.** El bundle sale con la URL escrita adentro.

La consecuencia práctica: cambiar una variable en el panel de Vercel no tiene
ningún efecto hasta el próximo deploy. Y en local, cambiar un `.env` no tiene
efecto hasta reiniciar `npm start`.

## De dónde sale el valor

De mayor a menor prioridad:

1. Una variable de entorno real del proceso. `docker-compose.yml` define
   `REACT_APP_API_URL` para el contenedor, y en Vercel las variables del panel
   entran por acá.
2. `.env.development.local`, para cambios personales. Está en el `.gitignore`
   de Create React App y solo lo lee `npm start`.
3. `.env.development` con `npm start`, o `.env.production` con `npm run build`.

El código lee la variable en `src/services/api.js`, con un valor de respaldo
apuntado a localhost:

```js
const URL_API = process.env.REACT_APP_API_URL || 'http://localhost:8000/my_api';
```

Antes había tres URL comentadas en ese archivo y había que acordarse de
descomentar la correcta antes de cada deploy, que es exactamente la forma de
terminar publicando la tienda apuntando a localhost.

## Por qué la rama dev no tiene su propio archivo

Create React App usa `.env.production` para **todos** los builds que corren
`npm run build`, y eso incluye los de Preview. O sea que la rama `dev` no se
puede distinguir por archivo.

La forma de separarla es definir `REACT_APP_API_URL` en el panel de Vercel con
alcance **Preview**, que pisa lo que diga el archivo:

```
REACT_APP_API_URL = https://beervana-backend-git-dev-<scope>.vercel.app/my_api
```

Para Production no hace falta cargar nada en el panel, porque
`.env.production` ya trae el valor correcto. Si se carga igual, gana la
variable de Vercel.

El `REACT_APP_GOOGLE_CLIENT_ID` sí es el mismo en los tres entornos, porque el
cliente OAuth tiene los tres orígenes autorizados. Lo que hay que agregar en
Google Cloud es la URL de la rama `dev` en *Authorized JavaScript origins*, o
Google rechaza el pedido desde ese dominio. El detalle está en
`docs/google-oauth.md` del repositorio del backend.

## Entorno local

Con los contenedores levantados desde la carpeta que contiene a los dos
repositorios:

```bash
docker compose up -d
```

La tienda queda en `localhost:3000` y le pega al backend en `localhost:8000`.
No hace falta copiar ningún archivo: `.env.development` ya trae los valores.

Fuera de Docker:

```bash
cd beervana-frontend
npm install
npm start
```

## Qué archivo es qué

| Archivo | Cuándo se lee | ¿Va al repositorio? |
|---|---|---|
| `.env.development` | `npm start` | sí |
| `.env.production` | `npm run build`, que es lo que corre Vercel | sí |
| `.env.development.local` | `npm start`, después de los anteriores | no |
| `.env.example` | nunca, es documentación | sí |

## Promover desarrollo a producción

```bash
git checkout main
git merge dev
git push origin main
```

Vercel deploya `main` como Production. Como el build vuelve a correr, las
variables de Production se incrustan en ese momento.
