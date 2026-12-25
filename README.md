# readings-svc

A small Node.js sidecar microservice that provides daily-learning schedules to
the Go port of Hebcal web APIs,
[hebcal-api-go](https://github.com/hebcal/hebcal-api-go). The Go service handles
date conversion, zmanim, geolocation, Shabbat times and Torah readings natively,
but it cannot compute every daily-learning series on its own. This service fills
that gap by wrapping the mature Node.js [`@hebcal`](https://github.com/hebcal)
packages and exposing them over a local Unix-domain socket.

It has one API, **Daily Learning** (`/learning`): the 21 daily-learning series
from [`@hebcal/learning`](https://github.com/hebcal/learning), used by the PDF
calendar feature. Several of them cannot be generated in-process by hebcal-go —
**Sefer HaMitzvot**, **Kitzur Shulchan Arukh**, **Arukh HaShulchan**, **Amud
HaYomi (Dirshu)**, **Chofetz Chaim**, **Shemirat HaLashon** and **Tanya
Yomi** — which is the main reason this service exists.

`/learning` responds in Hebcal's "classic API" JSON shape, produced by
[`@hebcal/rest-api`](https://github.com/hebcal/rest-api), so it drops in where
hebcal-api-go previously called out to `hebcal-web` over HTTP.

## Transport

The server listens on a Unix-domain socket rather than a TCP port:

```
/run/hebcal/readings-svc.sock
```

Override the path with `--socket` (or `-s`, or the `SOCKET_PATH` environment
variable) — useful on macOS, which has no `/run`, and where the whole path has
to stay under the ~104-byte `sun_path` limit:

```sh
node index.js --socket /tmp/readings-svc.sock
```

On startup a stale socket file is removed, and the socket is `chmod 0666` so the
web app's user can connect to it. The socket is cleaned up on `SIGINT`,
`SIGTERM` and normal exit. All responses are `application/json`; errors are
returned as `{ "error": "..." }` with HTTP status `400` (bad request, e.g. a
missing or malformed date) or `404` (unknown path).

## Endpoints

### `GET /healthz`

Liveness probe. Returns `200 {"status":"ok"}`.

### `GET /learning`

Daily-learning readings for a date range. Each series is toggled on with its
query code set to `on` or `1`.

**Query parameters**

| Parameter | Required | Description |
| --------- | -------- | ----------- |
| `start`   | yes      | Start date, `YYYY-MM-DD` |
| `end`     | yes      | End date, `YYYY-MM-DD` |
| `lg`      | no       | Locale (default `en`) |
| `i`       | no       | `i=on` for the Israel schedule |

**Series toggles** (`<code>=on`)

| Code    | Series |
| ------- | ------ |
| `F`     | Daf Yomi |
| `myomi` | Mishna Yomi |
| `dpy`   | Perek Yomi |
| `nyomi` | Nach Yomi |
| `dty`   | Tanakh Yomi |
| `dps`   | Psalms (Tehillim) |
| `d929`  | 929 |
| `dr1`   | Rambam (1 chapter/day) |
| `dr3`   | Rambam (3 chapters/day) |
| `dsm`   | **Sefer HaMitzvot** |
| `yyomi` | Yerushalmi (Vilna) |
| `yys`   | Yerushalmi (Schottenstein) |
| `dcc`   | **Chofetz Chaim** |
| `dshl`  | **Shemirat HaLashon** |
| `ayd`   | **Amud HaYomi (Dirshu)** |
| `dw`    | Daf-a-Week |
| `dpa`   | Pirkei Avot (summer) |
| `ahsy`  | **Arukh HaShulchan Yomi** |
| `dksa`  | **Kitzur Shulchan Arukh** |
| `dtn`   | **Tanya Yomi** |

**Example**

```
GET /learning?start=2026-01-10&end=2026-01-10&F=on
```

```json
{
  "title": "Hebcal Diaspora January 2026",
  "date": "2026-09-28T17:05:59.803Z",
  "version": "6.10.0",
  "location": { "geo": "none" },
  "range": { "start": "2026-01-10", "end": "2026-01-10" },
  "items": [
    {
      "title": "Zevachim 118",
      "date": "2026-01-10",
      "hdate": "21 Tevet 5786",
      "category": "dafyomi",
      "hebrew": "זבחים דף קי״ח",
      "link": "https://www.sefaria.org/Zevachim.118a?lang=bi&utm_source=hebcal.com&utm_medium=api"
    }
  ]
}
```

## Development

Requires Node.js (ESM; the package is `"type": "module"`).

```sh
npm install     # install dependencies
node index.js   # start the server on the Unix socket
npm run lint    # lint the *.js source files with oxlint
```

To exercise the service without a Unix-socket HTTP client, use `curl --unix-socket`:

```sh
curl --unix-socket /run/hebcal/readings-svc.sock \
  'http://unix/learning?start=2026-08-14&end=2026-08-22&F=on'
```

## Source layout

| File | Responsibility |
| ---- | -------------- |
| `index.js`    | HTTP server, Unix-socket lifecycle, routing |
| `learning.js` | `/learning` handler and query-code → series mapping |
| `date.js`     | `start`/`end` date parsing and validation |

`systemd/hebcal-readings.service` runs it as a `DynamicUser` unit with
`RuntimeDirectory=hebcal`, which is what creates and cleans up `/run/hebcal`.

## License

BSD-2-Clause. See [`package.json`](package.json).
