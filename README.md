# Beervana

Aplicación e-commerce de venta de cervezas.

## Backend (Desarrollado en Laravel)

Incluye la gestión completa de Marcas, Tipos de Fermentación, Estilos y Cervezas, permitiendo realizar operaciones de creación, modificación y eliminación.
Además, contará con un sistema de login para que los usuarios administrativos puedan acceder a la aplicación de forma segura.

Repositorio: https://github.com/Matiaseze/BeervanaBackend

## Frontend (Desarrollado en React)
Permite a los usuarios explorar las distintas cervezas disponibles para la venta. Para realizar compras, el cliente deberá iniciar sesión.
Incorpora un carrito de compras dinámico, desde el cual se pueden añadir o quitar productos fácilmente.
También ofrece filtros de búsqueda para mejorar la experiencia del usuario, permitiendo refinar los resultados por marca, tipo de fermentación y tipo de envase.

Repositorio: https://github.com/Matiaseze/BeervanaFrontend

## Entornos publicados

| | Producción (rama `main`) | Preview (rama `dev`) |
|---|---|---|
| Tienda | https://beervana-frontend.vercel.app | https://beervana-frontend-preview.vercel.app |
| Panel de administración | https://beervana-backend.vercel.app/login | https://beervana-backend-preview.vercel.app/login |
| API | https://beervana-backend.vercel.app/my_api | https://beervana-backend-preview.vercel.app/my_api |


## Integrantes
- Arnaiz Rodrigo
- Barea Matias
- Perez Luciana

## Documentación

| Guía | De qué trata |
|---|---|
| [docs/entornos.md](docs/entornos.md) | Los tres entornos, las dos variables que los diferencian y cómo se cargan en Vercel |

Las guías de las integraciones externas (Mercado Pago y el ingreso con Google)
están en el repositorio del backend, en su carpeta `docs/`.
