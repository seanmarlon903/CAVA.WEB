# CAVA Eau de Parfum

React, TypeScript, Vite, Tailwind CSS, Motion and Lucide fragrance showcase. The homepage follows the reference: red hero, fragrance introduction, a compact three-category carousel, beige brand story, two-column contact area and dark footer. All Scents, For His and For Her open a searchable catalog modal. The homepage stays compact; the catalog scrolls inside its dialog. On smaller screens, swipe the carousel or use its arrow controls. Closing a fragrance detail returns to the catalog; an inquiry closes both dialogs and prepares the contact message.

## Run locally

Requires Node.js 20.19+ or 22.12+ and npm.

```powershell
npm.cmd install
npm.cmd run dev
```

Open the URL Vite prints and keep the terminal running. On PowerShell, npm.cmd avoids the execution policy issue. VS Code **Go Live** cannot compile this React/TypeScript source. Do not open index.html or dist/index.html directly.

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run preview
```

## Add your images

The updated site uses simple placeholders, without generated images. Existing assets are preserved.

- Hero photograph: public/images/hero/
- Fragrance lifestyle photograph: public/images/lifestyle/
- Story or ingredient photograph: public/images/ingredients/
- Product photographs: public/images/products/
- Brand assets: public/brand/

Set the hero, fragrance, about and optional shared product paths in **src/data/assets.ts**. Public paths start with /images/, for example /images/hero/cava.jpg. Set individual fragrance image fields in **src/data/fragrances.ts** when separate photographs are available. Prefer optimized WebP images. Empty paths and missing files show a simple placeholder.

The hero contains separate HTML text over a photograph slot; it is not a screenshot. Its plain red background is intentional until you provide your image.

## Catalog and brand content

src/data/fragrances.ts contains 30 scents: 16 His and 14 Her. Every fragrance is Eau de Parfum at PHP 250. The 12 owner-selected best sellers have badges and can be filtered inside the Scent Library, together with category and search. Image, name and View Fragrance open the photo/detail dialog; Rate & review opens its reviews view. The footer keeps its original For His / For Her labels and category links. Unspecified descriptions, families, notes, sizes and availability remain empty. Products are presented as the CAVA catalog with no claim of original designer affiliation.

## Customer reviews

Reviews use **CAVA_WEBSITE** (`wcjctggfmrfgcwsgvitj`) in the **CAVA web reviews** organization, accessed through the **Sean SUPABASE** connection. The previous CAVA Reviews project is no longer configured for this site. Review controls stay hidden when the connection variables are missing; best sellers, prices, photos, and inquiries remain available.

The schema in `database/cava-reviews.sql` is applied to this project. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local` and the Vercel build environment. Only the publishable key belongs in browser variables; never use a service-role/secret key.

Apply `database/mask-review-display-names.sql` before publishing the masked-review privacy update. It masks the API's existing `display_name` field for current and future reviews and preserves the original names in a column that browser roles cannot read. The public review page displays names such as `Maria R****`, uses only the initial for a single-word name, and shows `Reviewer` for email-like values.

The original compact review interface is restored. Fragrance details and reviews have separate tabs; the form contains a star rating and optional comment. Reviews use the existing Google-authenticated backend, one review per account per fragrance, and a 30-second submission interval. Names come from the Google identity. Public review queries exclude emails and private account IDs. Reviews load ten at a time. Google-account labels never imply verified purchases. The owner can manage reviews in Supabase Table Editor.

The proposed editorial schema was never applied, and its unused SQL and frontend integration have been removed. No database change or deployment is required for this restoration.

## Enable Google sign-in

Google sign-in, PKCE callbacks, session restoration and sign-out are implemented. Both submission forms require authentication. Until Google is enabled, the site displays **Google sign-in will be available soon**.

1. In [Google Cloud](https://console.cloud.google.com/auth/overview), create/select a project named CAVA.
2. Configure Branding (CAVA and your support email), Audience (External), and Data Access with only `openid`, email and profile. While testing, add your Google account as a test user. For general visitors, publish the app to the production audience when Google allows it.
3. In Clients, create an OAuth client with type **Web application**. Add authorized JavaScript origin `https://cava-web-draft.vercel.app` and redirect URI `https://wcjctggfmrfgcwsgvitj.supabase.co/auth/v1/callback`.
4. In CAVA_WEBSITE's Supabase Authentication → Google provider, enter the Client ID and Client Secret and enable the provider. Keep the secret in Supabase, never in a `VITE_` variable or browser code.
5. Under Supabase Authentication → URL Configuration, set Site URL to `https://cava-web-draft.vercel.app` and allow redirect URL `https://cava-web-draft.vercel.app/`.
6. Test on the live site: sign in, post a review, confirm a second review for the same scent is blocked, sign out, and confirm both submission forms require sign-in. Google login does not verify purchases. Existing guest reviews cannot retroactively be assigned to a Google identity.

Enabling the provider requires no code redeployment. Reference: [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

The contact form and CAVA social profiles are the public contact channels. Any contact details added to **src/data/brand.ts** will be visible to visitors. Review the editorial brand copy before publishing.

## Contact integration

The contact form requires Google sign-in and submits to the Vercel `/api/inquiry` function. It validates the session with Supabase Auth, then calls a database function that independently verifies the Google identity and derives the name/email. Inquiries are stored privately in `public.cava_inquiries`; browser clients cannot read or write this table directly. The owner can view inquiries in Supabase Table Editor. The database allows three inquiries per hour per account, with a 30-second interval, and makes retries idempotent using a request ID. A saved inquiry stays received even if its email notification fails.

Set `INQUIRY_TO_EMAIL` to the private inbox that should receive inquiry notifications. Keep it in the Vercel server environment and in `.env.local` for local development. The Vercel function uses Resend when `RESEND_API_KEY` is set. Store a sending-access key in Vercel and set `RESEND_FROM_EMAIL` to a sender on a verified domain for production sending. Resend's test sender can only deliver to the account owner's email address. Without a Resend key, the function uses FormSubmit. Without a recipient, inquiries are still saved in Supabase. Redeploy after setting the Vercel variables.

Local Vite serves the frontend only, and browser tests mock `/api/inquiry`. Run backend tests with `node --test server-tests/inquiry.test.mjs`, or use Vercel's development environment for a live local API.

## Browser checks

```powershell
npx.cmd playwright test
```

The configuration uses installed Microsoft Edge and the development server at http://127.0.0.1:5174. Change baseURL in playwright.config.ts if Vite prints another port. Checks cover counts, filters, search, empty state, detail dialogs, inquiries, form behavior, responsive overflow and mobile navigation. Screenshots are saved in ignored artifacts/.

## Deploy to Vercel

Import the project, select Vite, use npm run build and output directory dist. This folder is the project root. No routing configuration is required because navigation uses anchors. Add production og:url and og:image metadata in index.html when the domain and final image are available.


