# Admin dashboard setup

The admin area uses an Express API, MongoDB-backed admin accounts, and server-checked roles. There is no default admin account or public admin-registration endpoint.

## Local setup

1. This workspace is configured to use the local MongoDB service at `127.0.0.1:27017` with the `little_steps` database. On a fresh checkout, copy `.env.example` to `.env`; for MongoDB Atlas, replace the URI with your private connection string. Keep `.env` private; it is ignored by Git.
2. Create an authorized admin from an interactive terminal. The password is entered without being echoed:

   ```sh
   npm run admin:create
   ```

3. On a fresh database, initialize the separate sample admin records (this command never overwrites existing demo state):

   ```sh
   npm run admin:seed-demo
   ```

The sample records have already been initialized in this workspace's local database; do not run the seed command again here.

4. Start Vite and open `/admin/login`:

   ```sh
   npm run dev
   ```

The Vite development server mounts the Express API at `/api`. Admin sign-in and data operations return a setup error until MongoDB is configured and an admin account exists.

## Production

Set `MONGODB_URI`, `MONGODB_DB_NAME`, `APP_ORIGIN`, and `NODE_ENV=production` in the deployment environment. Build and run the Express host with:

```sh
npm run build
npm start
```

Production admin cookies are `HttpOnly`, `SameSite=Strict`, and `Secure`; API mutations require a same-origin request. Admin passwords are scrypt-hashed, session tokens are random and stored only as hashes, and every admin API route checks the server-side account role.

The dashboard operates only on the dedicated `admin_demo_state` collection. Sample approvals, reports, complaints, and booking changes are not connected to real Little Steps accounts or transactions. Document entries are sample metadata only; no document binaries are seeded or served.

Dashboard visualizations are interactive, in-app charts calculated from the selected sample booking records. They provide Power BI-style status and monthly views but do not require or connect to a Microsoft Power BI workspace.
