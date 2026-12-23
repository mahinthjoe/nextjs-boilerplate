This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### Environment configuration

For local development, copy the template once from the project root. If you already
have a root `.env.local`, add only the missing entries.

```bash
cp -n .env.local.example .env.local
```

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL for the chat client and its CSP connection origins |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable or legacy anon key for that same project |
| `NEXT_PUBLIC_GA_ID` | Optional Google Analytics measurement ID |
| `NEXT_PUBLIC_GTM_ID` | Optional Google Tag Manager container ID |

The homepage builds without these values. The chat route needs both Supabase
values. Leave analytics blank for local testing. If GTM already loads the same
Google Analytics property, leave the standalone GA ID blank to avoid duplicate events.

Next.js loads local environment files from the project root. If you previously
kept analytics IDs in `app/.env.local`, move any needed entries to the root
`.env.local`. Restart the development server after changes. Keep local values
out of Git. All `NEXT_PUBLIC_` variables are visible to visitors, so never use
a Supabase secret or service role key here.

In Vercel, set these names under **Project Settings → Environment Variables**.
Scope production values to Production. Use a separate Supabase project for
Preview and Development when testing chat, and keep production analytics out
of test deployments. Redeploy after changes because the client bundle embeds
public values at build time. Verify the homepage and chat connection in the
target deployment.

### Run locally

Start the development server.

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

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
