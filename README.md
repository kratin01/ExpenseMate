# XpenseMate

[Try the interactive demo](https://expensemate-i8ru.onrender.com/demo) · [Sign in](https://expensemate-i8ru.onrender.com/login)

Track money in rupees. The dashboard shows income, expenses and the difference for a selected month. Set one monthly spending limit and compare it across months. Select a category to see the transactions behind it.

![XpenseMate overview with sample transactions](docs/overview.png)

## Using the app

- Explore six months of sample data in the demo. Changes stay in memory and reset on reload or exit. Receipt uploads require a signed-in account.
- Use Google or an email and password. To connect Google to an existing account, sign in with your password, open your initials, confirm your password and choose the matching Google email.
- Add an expense manually or upload a JPEG, PNG, WebP or text PDF up to 10 MB. Check the result before saving. Tesseract reads images with locally bundled English data. For a scanned PDF, upload a photo of the page instead.
- Numeric dates default to day first. USD amounts use an estimated ₹83.50 per dollar. Check the conversion against your statement before saving.
- Search descriptions, categories and amounts. Filter by type, category or inclusive date range. Export CSV includes all matching transactions across pages.

## Running locally

Use Node.js 22.12 or later, npm and MongoDB. Install dependencies in both directories.

```sh
npm ci --prefix server
npm ci --prefix client
```

Set `MONGODB_URI` and a strong random `JWT_SECRET` in an ignored `server/.env` file. Set `CLIENT_ORIGIN=http://localhost:5184` and optionally `JWT_EXPIRES_IN=12h`. Run each command in its own terminal.

```sh
npm start --prefix server
npm run dev --prefix client -- --port 5184
```

Open [localhost:5184](http://localhost:5184). The local preview uses email accounts with the local database. Its Google link opens the live site in a separate tab. For a development client with approved local origins, set `VITE_GOOGLE_LOCAL=true` to test the popup locally. Vite proxies `/api` to port 5000 by default. For separate deployments set `VITE_API_URL` to the API origin, set `CLIENT_ORIGIN` to the website origin and rewrite frontend routes to `index.html`.

### Google Identity Services

The popup uses a public web client ID. For your own deployment, register your exact JavaScript origins in Google Auth Platform and set `GOOGLE_CLIENT_ID` on the server. An empty value disables Google sign-in. No OAuth client secret is needed. The API verifies the signed ID token and a server-issued nonce, requires a verified email, and looks up returning users by Google subject.

### Checks

```sh
npm test --prefix server
npm run lint --prefix client
npm run build --prefix client
```

Built with React, Vite, Express, MongoDB, Google Identity Services and Tesseract.js.

[MIT license](LICENSE)
