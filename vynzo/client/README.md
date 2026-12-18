# VYNZO Client

From the project root, start the frontend with:

```powershell
cd .\client
npm install
npm run dev -- --host 0.0.0.0
```

Open http://localhost:5173/.

The client uses `/api` by default. Set `VITE_API_URL` in `.env` to use a different API URL.

Commands:

```powershell
npm run dev
npm run build
npm run lint
npm run preview
```
