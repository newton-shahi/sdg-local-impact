# NETWORK.md: how the live site travels over the web

Live URL: https://newton-shahi.github.io/sdg-local-impact/

Screenshots were taken in Chrome DevTools, Network tab, on 16 December 2026 ("Disable cache" off).

## 1. Method and status code

![Network tab, first load](screenshots/network-first-load.png)

| Request | Method | Status | Type |
|---------|--------|--------|------|
| `/sdg-local-impact/` (the page) | GET | 200 OK | document |
| `/sdg-local-impact/data.json` (from `fetch()`, initiator `script.js:38`) | GET | 200 OK | fetch |

Both are GET because the browser only asks to read them. 200 means the server found the file and sent it. The Initiator column shows *who* asked for each file: the HTML page asked for the CSS, JS and images, and `script.js` line 38 asked for `data.json`.

## 2. Three response headers

![Headers of the data.json request](screenshots/network-data-json-headers.png)

| Header | Value | Meaning |
|--------|-------|---------|
| `Cache-Control` | `max-age=600` | The browser may reuse this copy for 600 seconds (10 minutes) without asking the server again. |
| `Content-Type` | `application/json; charset=utf-8` | Tells the browser the body is JSON text in UTF-8, so `response.json()` can parse it. |
| `ETag` | `W/"6b21e122-dc6"` | A fingerprint of this version of the file (`W/` means "weak": same content, maybe compressed differently). Next time the browser sends it back in `If-None-Match` to ask "has it changed?". |

Also worth noticing: `Content-Encoding: gzip` (the file was compressed on the way, 724 bytes instead of about 3.5 kB), `Server: GitHub.com`, and `X-Cache: HIT` with `X-Served-By: cache-bom-...`: the copy came from a CDN cache server in Mumbai, not from GitHub's main servers.

## 3. What happens on a second load

![Network tab, second load](screenshots/network-second-load.png)

- **The page itself: `304 Not Modified`**, only 0.2 kB. The browser asked "has it changed?" (`If-None-Match`), the server said no, and the browser used its saved copy.
- **Everything else: "(memory cache)" or "(disk cache)", 0 ms.** These files were still inside their 10-minute `max-age`, so the browser did not even ask the network.
- The status bar shows the difference: **504 kB transferred** on the first load, **150 B** on the second.

The same revalidation can be seen from the terminal:

```
curl -I -H 'If-None-Match: "<etag from the first response>"' https://newton-shahi.github.io/sdg-local-impact/data.json
HTTP/1.1 304 Not Modified
```

## 4. Anatomy of the URL

`https://newton-shahi.github.io/sdg-local-impact/?type=Tanker&sort=price-asc`

| Part | Value | Meaning |
|------|-------|---------|
| Scheme | `https` | HTTP over TLS: encrypted. |
| Host | `newton-shahi.github.io` | Subdomain `newton-shahi` of the domain `github.io`. DNS turns it into an IP address. |
| Port | (not written) 443 | The default for https. |
| Path | `/sdg-local-impact/` | The repository folder; the server sends its `index.html`. |
| Query | `?type=Tanker&sort=price-asc` | Read by `script.js` with `URLSearchParams` to restore a filtered view. |
| Fragment | e.g. `#report` | Never sent to the server; the browser scrolls to the element with that id. |

## 5. DNS result

```
> nslookup newton-shahi.github.io
Addresses:  2606:50c0:8000::153
            2606:50c0:8002::153
            2606:50c0:8003::153
            185.199.108.153
            185.199.109.153
            185.199.110.153
            185.199.111.153
```

Four IPv4 and four IPv6 addresses: these are GitHub Pages servers, shared by every `github.io` site. Several addresses give load sharing and backup.

## 6. Static or dynamic?

**Static.** GitHub Pages only sends files exactly as they are stored (`index.html`, `style.css`, `script.js`, `data.json`). No code runs on the server, and every visitor gets the same files. The page *feels* dynamic because JavaScript in the browser builds the cards, filters them and saves favourites, but that all happens on the client. New reports are saved only in the visitor's own localStorage, because a static host cannot store them.

## 7. From typing the URL to seeing the page

1. The browser checks its cache and HSTS list, then asks DNS for the IP of `newton-shahi.github.io`.
2. It opens a TCP connection to that IP on port 443 and does the TLS handshake (certificate for `*.github.io`).
3. It sends `GET /sdg-local-impact/`. The CDN returns `200` with the HTML.
4. While parsing the HTML it requests `style.css`, `images/water-queue.svg` and `script.js`.
5. `script.js` runs `fetch("data.json")`, gets `200` and JSON, and builds the cards, summary and chart in the DOM.
6. The page is painted; later clicks and typing only change the DOM, with no new requests.
