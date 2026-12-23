# Skydive account authentication setup

The account page is wired to Supabase Auth. Skydive's AI inference can remain local; Supabase is used only for account identity and sign-in.

## Required project configuration

1. Create a Supabase project owned by the project maintainer.
2. In the project's API settings, copy the Project URL and the publishable/anon public key. Never put a service-role key in a desktop app or frontend.
3. Set these build-time variables in the local environment (see `.env.example`):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Configure the exact app origin and callback path in Supabase Auth URL Configuration. The account page returns to the current app origin at `/?account=1`. For desktop distribution, the OAuth redirect strategy must be finalized for the Tauri deep-link scheme before shipping.
5. Enable email/password in Supabase Auth. Decide whether email confirmation is required and configure the project's SMTP/email templates before public release.
6. To enable Google, create an OAuth client in Google Cloud, add its client ID and secret to Supabase's Google provider settings, and add the Supabase callback URL to the Google OAuth client.
7. To enable Apple, configure Sign in with Apple for the Apple Developer account, then enter the Service ID, Team ID, Key ID, and private key in Supabase's Apple provider settings. Add the Supabase callback URL to the Apple service configuration.

## Important release notes

- The frontend only uses the public anon/publishable key. Never commit secrets or a service-role key.
- Google and Apple buttons will show a clear setup message until the project URL and public key are present. Provider sign-in also requires each provider to be enabled and configured in Supabase.
- Email signup/sign-in calls Supabase Auth. Email confirmation and password recovery need the corresponding Supabase email settings and a verified redirect flow.
- This first account UI stores the short-lived access and refresh tokens in sessionStorage for the current browser session. Before production, replace this with a reviewed native secure-storage/session implementation for Tauri and add refresh, logout, and account-management flows.
- Do not claim that account auth is production-ready until provider credentials, callback allowlists, email delivery, desktop OAuth callbacks, and real-device sign-in flows have been tested.
- No AI prompts, screenshots, or local model data are sent to Supabase by this account page.
