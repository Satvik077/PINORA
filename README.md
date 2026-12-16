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

Enable the Email provider in Supabase Auth. In the Supabase project's Auth URL Configuration, set the Site URL to your primary app origin (use `http://localhost:3000` for local development), then allow the exact `/auth/confirm` URL for localhost and each deployed origin. Keep `/auth/callback` allowlisted only if older email links still use it. Signup and confirmation resend request the current origin's `/auth/confirm` URL.

For token-hash confirmation, update the Confirm signup email template to use `RedirectTo` rather than `SiteURL`, so the email follows the app origin that requested signup:

```html
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=email">Confirm your email</a>
```

The route verifies the token hash server-side and writes the resulting session using Supabase SSR cookies. It also accepts legacy PKCE `code` links, and `/auth/callback` forwards existing callback URLs to `/auth/confirm`. When email confirmation is enabled, users must complete the email link before logging in.

Password recovery requests redirect to `/auth/confirm?next=%2Freset-password`. Allow this exact URL for localhost and each deployed app origin in Supabase Auth URL Configuration. In the Reset Password email template, use the redirect URL supplied by the app and include the token hash:

```html
<a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=recovery">Reset your password</a>
```

The confirmation route verifies recovery links with `verifyOtp` and the `recovery` type before redirecting to `/reset-password`. The new password is submitted through the authenticated Supabase client; passwords are not stored by Pinora.

Profiles are public at `/profile/{username}` and can be edited by their authenticated owner at `/profile/edit`. The existing schema supports username, display name, and avatar URL; it has no bio field. Avatar uploads use the public `pinora-images` bucket under the owner's ID folder, and public profile pages show only that owner's public pins.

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
