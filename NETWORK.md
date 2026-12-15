# NETWORK.md: how the live site travels over the web

Live URL: https://newton-shahi.github.io/sdg-local-impact/

Values below were recorded on 16 December 2026. Screenshots go in `screenshots/` (DevTools > Network tab, "Disable cache" off, then reload).

![Network tab, first load](screenshots/network-first-load.png)
![Network tab, second load](screenshots/network-second-load.png)

## 1. Method and status code

| Request | Method | Status | Content-Type |
|---------|--------|--------|--------------|
| `/sdg-local-impact/` (the page) | GET | 200 OK | text/html; charset=utf-8 |
| `/sdg-local-impact/data.json` (from `fetch()`) | GET | 200 OK | application/json; charset=utf-8 |

Both are GET because the browser only asks to read them. 200 means the server found the file and sent it.

## 2. Three response headers

| Header | Value | Meaning |
|--------|-------|---------|
| `Cache-Control` | `max-age=600` | The browser may reuse this copy for 600 seconds (10 minutes) without asking the server again. |
| `ETag` | `"6b21cb21-dc6"` (data.json) | A fingerprint of this version of the file. Next time, the browser sends it back in `If-None-Match` to ask "has it changed?". |
| `Strict-Transport-Security` | `max-age=31556952` | For about one year, the browser must only use HTTPS for this host, never plain HTTP. |

Other headers worth noticing: `Server: GitHub.com`, `X-Cache: MISS` and `Via: 1.1 varnish` (the reply came through a CDN cache, here a server in Mumbai, `cache-bom-...`), and `Last-Modified` (when the file last changed).

## 3. What happens on a second load

- Within 10 minutes: DevTools shows **"(memory cache)" or "(disk cache)"** in the Size column. No request reaches the network, because `max-age=600` has not expired.
- After 10 minutes (or with a normal reload that revalidates): the browser sends `If-None-Match: "6b21cb21-dc6"`. The file has not changed, so the server answers **`304 Not Modified`** with no body, and the browser uses its saved copy. Tested from the terminal:

```
curl -I -H 'If-None-Match: "6b21cb21-dc6"' https://newton-shahi.github.io/sdg-local-impact/data.json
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
