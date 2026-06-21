# FestaMap by Incubadoo · Beta real 0.6 · Google Maps + Places Radar

Esta versión ya no es una landing: es la app beta funcional con mapa, eventos, Replanell, mesa editorial y radar de locales usando Google Places.

## Despliegue recomendado en Netlify

Para que Google Places funcione de forma segura, despliega desde GitHub o desde Netlify CLI. La función server-side vive en `netlify/functions/places-search.js` y usa `GOOGLE_PLACES_API_KEY` sin exponerla en el navegador.

Build settings:

```txt
Build command: npm run build
Publish directory: .
Functions directory: netlify/functions
```

## Variables de entorno en Netlify

En **Project configuration → Environment variables → Add a variable** añade:

```txt
GOOGLE_MAPS_API_KEY=tu_key_para_Maps_JavaScript
FESTAMAP_MAP_PROVIDER=auto
GOOGLE_PLACES_API_KEY=tu_key_para_Places_API
FESTAMAP_PLACES_MODE=server
REPLANELL_WHATSAPP=34608636136
```

Después: **Deploys → Trigger deploy → Clear cache and deploy site**.

## Google Cloud

Activa en el proyecto:

1. Maps JavaScript API
2. Places API

Restricciones recomendadas:

- `GOOGLE_MAPS_API_KEY`: HTTP referrers, solo tus dominios Netlify / dominio propio.
- `GOOGLE_PLACES_API_KEY`: si la usas solo desde Netlify Function, restricción por API a Places API. Evita ponerla en frontend.

## Qué hace Places Radar

Places no trae eventos. Trae lugares. FestaMap los convierte en **locales candidatos**:

- chiringuitos,
- bares con música,
- pubs,
- terrazas,
- restaurantes,
- salas,
- sedes con vida local.

La mesa editorial decide si ese local se convierte en evento real, ficha de venue o fuente verificable.

## Modo ZIP manual

Si subes por ZIP manual, la web y Google Maps pueden funcionar editando `config.js`, pero Netlify puede no compilar la función Places. Para producción con Places, usa GitHub/Netlify build.

## Archivos clave

- `app.js`: lógica de la beta.
- `config.js`: configuración generada por build o manual.
- `netlify/functions/places-search.js`: radar Google Places seguro.
- `data/events.seed.json`: eventos semilla.
- `assets/`: branding FestaMap by Incubadoo.
