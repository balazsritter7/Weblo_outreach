# Weblo Outreach Dashboard

Magyar nyelvű, Vercelre telepíthető Next.js dashboard Ritter Balázs (Weblo Agency) 4 fiókos cold outreach rendszeréhez.

A felület egy URL-en mutatja a napi KPI-kat, a hívandó leadek listáját, a kiküldési trendet, a fiókkereteket, a niche bontást és a kereshető leadtáblát.

## Helyi futtatás

```bash
npm install
cp .env.example .env.local
npm run dev
```

Nyisd meg: [http://localhost:3000](http://localhost:3000)

Ha a `N8N_DASHBOARD_WEBHOOK_URL` üres, az app **Pillanatkép mód**-ban indul a 2026. december 21–24. közötti baseline adatokkal:

- 143 kiküldött e-mail (dec. 21: 38, dec. 22: 60, dec. 23: 31, dec. 24: 14)
- 1 válasz
- 6 bounce
- 2 `do_not_contact`
- 7 küldésre kész `verified` lead
- 8 minta hívandó lead a Call List felülethez

## Vercel telepítés

1. Importáld a repót a Vercelre (Framework: Next.js).
2. Állítsd be az Environment Variables értékeket.
3. Deploy.

### Vercel env változók

| Név | Kötelező | Szerep |
| --- | --- | --- |
| `N8N_DASHBOARD_WEBHOOK_URL` | nem | Élő JSON forrás. Ha hiányzik, pillanatkép mód. |
| `N8N_DASHBOARD_API_KEY` | nem | Ha meg van adva, a szerver `Authorization: Bearer …` fejlécet küld. |
| `DASHBOARD_PASSWORD` | nem | Ha meg van adva, a dashboard jelszót kér. Ha üres, kapu nélkül nyílik. |

A **Frissítés** gomb a `/api/dashboard?refresh=1` végpontot hívja, cache nélkül. Egyébként a webhook válasz 60 másodpercig újrahasznosítható.

## Az n8n webhooktól várt JSON

A `GET /api/dashboard` a live n8n webhook (`GET /webhook/outreach-dashboard-stats`) alábbi sémáját várja. A normalizáló a korábbi belső / pillanatkép mezőneveket is elfogadja, ezért mindkét alak ugyanúgy megjelenik.

```json
{
  "dataSource": "live",
  "updatedAt": "2026-12-29T16:24:31+01:00",
  "updatedAtLabel": "2026. dec. 29. 16:24 CET",
  "kpis": {
    "sentToday": 0,
    "dailyGoal": 100,
    "sentLast7Days": 42,
    "sentTotal": 102,
    "repliedTotal": 1,
    "replyRate": 1,
    "verifiedReadyQueue": 8,
    "bouncedTotal": 0,
    "doNotContactTotal": 0,
    "callListCount": 1
  },
  "callList": [
    {
      "id": "lead-42",
      "company": "Summit Roofing",
      "phone": "+12145550142",
      "email": "hello@summitroofing.example",
      "niche": "Roofing",
      "city": "Dallas",
      "website": "https://summitroofing.example",
      "sentAt": "2026-12-22T17:37:54.999Z",
      "daysSinceSent": 8,
      "followupStage": "Follow-up #3 elküldve",
      "callStage": "Call #1"
    }
  ],
  "dailySeries": [{ "date": "2026-12-29", "sent": 0, "replied": 0 }],
  "accounts": [
    { "id": "balazsritter6", "label": "balazsritter6", "email": "balazsritter7@gmail.com", "sentToday": 0, "dailyCap": 50, "sentTotal": 102 },
    { "id": "Blaze_email", "label": "Blaze_email", "email": "blaze@webloteam.com", "sentToday": 0, "dailyCap": 17, "sentTotal": 0 },
    { "id": "balazs_webloteam", "label": "balazs_webloteam", "email": "balazs@webloteam.com", "sentToday": 0, "dailyCap": 17, "sentTotal": 0 },
    { "id": "szendevideosemail", "label": "szendevideosemail", "email": "peter@webloteam.com", "sentToday": 0, "dailyCap": 16, "sentTotal": 0 }
  ],
  "niches": [{ "niche": "Beauty Salons", "sent": 87, "replied": 1, "queued": 3, "bounced": 0, "total": 91 }],
  "leads": [{ "company": "...", "email": "...", "niche": "...", "leadType": "gyenge_weboldal", "status": "Kiküldve", "sentAt": "2026-12-29 16:15", "sender": "balazsritter6", "icebreaker": "" }]
}
```

Mezőmegfeleltetés a felület belső modelljéhez:

| n8n mező | Belső mező |
| --- | --- |
| `updatedAt` | `generatedAt` |
| `kpis.repliedTotal` | `kpis.replied` |
| `kpis.verifiedReadyQueue` | `kpis.verifiedQueued` |
| `kpis.bouncedTotal` | `kpis.bounced` |
| `kpis.doNotContactTotal` | `kpis.doNotContact` |
| `dailySeries` | `dailySends` |
| `niches[].queued` | `niches[].queuedVerified` |
| `leads[].sender` | `leads[].senderAccount` |
| `leads[].status` = `Kiküldve` / `Válaszolt` / `Várólistán` | `sent` / `replied` / `queued` |
| `leads[].sentAt` = `YYYY-MM-DD HH:mm` | CET helyi idő, ISO-ra alakítva |
| `kpis.callListCount` | `kpis.callListCount` (hiányában `callList.length`) |
| `callList[]` | `callList[]` (hiányában üres tömb) |

A KPI-k, napi sorok, fiókok és niche-ek elhagyhatók: ilyenkor a `leads` tömbből számolja újra őket. A korábbi belső séma továbbra is érvényes:

```json
{
  "generatedAt": "2026-12-29T15:00:00.000Z",
  "timezone": "Europe/Budapest",
  "kpis": {
    "sentToday": 0,
    "sentLast7Days": 45,
    "sentTotal": 143,
    "replied": 1,
    "replyRate": 0.7,
    "verifiedQueued": 7,
    "bounced": 6,
    "doNotContact": 2,
    "dailyGoal": 100,
    "callListCount": 0
  },
  "callList": [],
  "dailySends": [
    { "date": "2026-12-21", "sent": 38 },
    { "date": "2026-12-22", "sent": 60 },
    { "date": "2026-12-23", "sent": 31 },
    { "date": "2026-12-24", "sent": 14 }
  ],
  "accounts": [
    {
      "id": "balazsritter6",
      "label": "balazsritter6",
      "email": "balazsritter6",
      "dailyCap": 50,
      "sentToday": 0,
      "sentTotal": 93
    },
    {
      "id": "Blaze_email",
      "label": "Blaze_email",
      "email": "blaze@webloteam.com",
      "dailyCap": 17,
      "sentToday": 0,
      "sentTotal": 20
    },
    {
      "id": "balazs_webloteam",
      "label": "balazs_webloteam",
      "email": "balazs@webloteam.com",
      "dailyCap": 17,
      "sentToday": 0,
      "sentTotal": 16
    },
    {
      "id": "szendevideosemail",
      "label": "szendevideosemail",
      "email": "peter@webloteam.com",
      "dailyCap": 16,
      "sentToday": 0,
      "sentTotal": 14
    }
  ],
  "niches": [
    {
      "niche": "Person Lead Found",
      "sent": 90,
      "replied": 1,
      "queuedVerified": 0
    }
  ],
  "leads": [
    {
      "id": "lead-1",
      "company": "Summit Roofing · Dallas",
      "email": "hello@example.com",
      "niche": "Roofing",
      "leadType": "gyenge_weboldal",
      "status": "sent",
      "senderAccount": "balazsritter6",
      "sentAt": "2026-12-22T17:37:54.999Z",
      "icebreaker": "A Google-értékelések erősek, a weboldal viszont sablonos."
    }
  ]
}
```

### Lead mezők

| Mező | Értékek |
| --- | --- |
| `status` | `sent`, `replied`, `queued`, `bounced`, `do_not_contact`, vagy a magyar címkék: `Kiküldve`, `Válaszolt`, `Várólistán` |
| `leadType` | `nincs_weboldal`, `gyenge_weboldal`, `jo_weboldal`, vagy üres |
| `senderAccount` / `sender` | `balazsritter6`, `Blaze_email`, `balazs_webloteam`, `szendevideosemail` |
| `sentAt` | ISO időbélyeg, vagy `YYYY-MM-DD HH:mm` CET helyi idő |
| `dailySends[].date` / `dailySeries[].date` | `YYYY-MM-DD` CET nap |
| `callList[].callStage` | `Call #1`, `Call #2`, `Call #3`, `Nurture` |
| `callList[].daysSinceSent` | Az első e-mail óta eltelt napok száma |

A normalizáló elfogadja a Google Sheets oszlopneveket is (`Company Name`, `email address`, `Outreach Status`, `Sent At`, `lead_type`, `sent_from`), illetve az n8n `{ "json": { ... } }` burkolót.

Javasolt n8n végpont: egy Webhook node, amely beolvassa a Person Lead Found, a 20 niche sheet és a 20-Niche Verified Leads táblákat, majd a fenti JSON-t adja vissza.

## Scriptek

```bash
npm run dev
npm run build
npm run start
npm run lint
```
