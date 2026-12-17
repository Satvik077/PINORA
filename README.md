This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Install the dependencies:

```bash
npm install
```

Then, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Supabase Authentication

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`, then restart the development server. These are public client configuration values; never put a service-role key in a `NEXT_PUBLIC_` variable or browser code.

Enable the Email provider in Supabase Auth. In the Supabase project's Auth URL Configuration, set the Site URL to `https://pinora-gold.vercel.app` and allow these Redirect URLs:

- `https://pinora-gold.vercel.app/auth/confirm`
- `https://pinora-gold.vercel.app/auth/confirm?next=%2Freset-password`
- `http://localhost:3000/auth/confirm`
- `http://localhost:3000/auth/confirm?next=%2Freset-password`

Keep `/auth/callback` allowlisted only if older email links still use it. Production signup, confirmation resend, and recovery links use the production origin; local development keeps using `http://localhost:3000`.

The default Confirm signup and Reset password email templates can remain unchanged. Supabase verifies each `ConfirmationURL` and redirects to the app URL supplied by the auth request. Default links may return access and refresh tokens in the URL fragment; the browser confirmation page reads them, establishes a session using the cookie-backed Supabase SSR client, and removes the tokens from the address bar. No custom SMTP or email template edits are required.

The confirmation page also supports older query-string `token_hash` links with `verifyOtp` and PKCE `code` links with `exchangeCodeForSession`. Both `/auth/confirm` and the legacy `/auth/callback` path use the same browser handler. Email confirmation remains required before a new user can sign in.

Password recovery requests redirect to `/auth/confirm?next=%2Freset-password`. The browser handler establishes the recovery session from either the default template's URL fragment or a legacy token/code response, then sends the user to `/reset-password`. The new password is submitted through the authenticated Supabase client; passwords are not stored by Pinora.

Apply `supabase/migrations/20261217210000_signup_profile_metadata.sql` to the Supabase project before deploying signup changes. The auth-user trigger remains responsible for creating each profile and reads the submitted display name and username from signup metadata. No existing profile is changed by this migration.

Profiles are public at `/profile/{username}` and can be edited by their authenticated owner at `/profile/edit`. Signup stores display name separately from the public username handle. The existing schema supports username, display name, and avatar URL; it has no bio field. Avatar uploads use the public `pinora-images` bucket under the owner's ID folder, and public profile pages show only that owner's public pins.

Pinora follows the system color preference by default and supports a persistent light/dark theme toggle. Explicit theme choices are stored in the browser's `localStorage`. Profile owners can reach their boards and saved pins from their profile; saved pins remain private to the signed-in user.

New pins are created in Supabase as public pins and require a signed-in user. Pin images can use a direct HTTPS URL or be uploaded to the public `pinora-images` bucket; uploaded files are limited to JPEG, PNG, WebP, AVIF, or GIF and 10 MB, and are stored under the authenticated user's ID folder. Previously created localStorage pins remain in the browser and are not migrated. Saved database pins are stored in Supabase for the signed-in user; saves for numeric sample/local pins remain in memory. Boards remain in localStorage.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
