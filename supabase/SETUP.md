# Setting up sign-in and sync (Supabase + Google)

Sync saves each student's work to their own account. Supabase stores it, one row per student, and
database rules (`schema.sql`) make sure each student can read and write only their own row.
Students sign in with Google. Until `SUPABASE_URL` and `SUPABASE_KEY` are filled in
(`docs/app/index.html`, Sync section), the app keeps using the old private-link sync.

## 1. Create the Supabase project

1. Sign in at https://supabase.com and click **New project**. Name it `networking-assistant`, pick a
   region near New York (e.g. East US), and save the database password somewhere safe.
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql`, and click **Run**.
3. Open **Project Settings → API Keys** (or **Connect**) and copy:
   - the **Project URL** (looks like `https://abcd1234.supabase.co`)
   - the **publishable key** (also called the anon key). It's public by design and goes in the app.
   Never use the **secret / service_role** key in the app.

## 2. Create the Google sign-in client

1. Go to https://console.cloud.google.com, create a project (e.g. `networking-assistant`).
2. Open **Google Auth Platform**:
   - **Branding:** app name `Networking Assistant`, your email as support and developer contact.
   - **Audience:** choose **External** so students outside your Google org can sign in. Click
     **Publish app** when you're ready for real students (while it says "Testing", only the test
     users you list can sign in). Name, email and profile only need no Google review.
   - **Data access:** keep the default scopes `openid`, `email`, `profile`.
3. **Clients → Create client → Web application**:
   - Authorized JavaScript origins: `https://gen-ai-lab-f26.github.io` and `http://127.0.0.1:8765`
   - Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
     (Supabase shows the exact URL on its Google provider page).
4. Copy the **Client ID** and **Client secret**.

## 3. Connect them in Supabase

1. **Authentication → Sign In / Providers → Google:** turn it on and paste the Client ID and Client
   secret. Paste the secret yourself; it never goes in the repo or the chat.
2. **Authentication → URL Configuration:**
   - Site URL: `https://gen-ai-lab-f26.github.io/networking-assistant/app/`
   - Redirect URLs: add `https://gen-ai-lab-f26.github.io/networking-assistant/app/**` and
     `http://127.0.0.1:8765/app/**`
3. **Authentication → Sign In / Providers → Email:** turn **Enable email provider** off and save.
   Google is the only way in, so nobody can make a password account.
4. **Advisors → Security Advisor → Rerun linter.** It should show 0 errors. The one leftover warning,
   "Leaked password protection", doesn't apply because password sign-in is off.

## Check that the data is locked down

Run these from any terminal with the publishable key. Each should say `permission denied` or return `[]`:

```bash
curl -s "https://<ref>.supabase.co/rest/v1/user_data?select=*" -H "apikey: <publishable key>"
```

Signed-out visitors can't read, add, change or delete anything in `user_data`. Signed-in students
only reach their own row (the rules in `schema.sql`).

## 4. Turn it on in the app

Put the Project URL and publishable key into `SUPABASE_URL` and `SUPABASE_KEY` in
`docs/app/index.html`, then test on http://127.0.0.1:8765/app/ before committing.

## What happens to old private-link sync

The first time someone signs in, the app copies their old private-link copy into their account,
then stops using the link in that browser. Old links still work for anyone who hasn't signed in.
The Worker's `/sync` and the D1 table can be switched off once everyone has moved.
