# Neighborly

A neighborhood connection app for meeting nearby people, discovering local essentials, organizing events, sharing non-emergency alerts, and finding community places on a map.

## Run locally

Serve this folder over HTTP (rather than opening the file directly), for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The app uses Leaflet, OpenStreetMap tiles, and Supabase's browser client from public CDNs, so an internet connection is required.

Create a simple profile from the profile button in the sidebar. It is saved only in your browser and does not require an account.

## Deploy to GitHub Pages

The GitHub Actions workflow publishes the site at [https://noodle0517.github.io/ChatMe/](https://noodle0517.github.io/ChatMe/) whenever changes are pushed to `main`, and enables Pages during the first deployment. If the workflow cannot enable Pages, open the repository's **Settings → Pages** and set the build and deployment source to **GitHub Actions**. You can also start a deployment from the **Actions** tab with **Run workflow**.

## Optional: Supabase accounts and shared map locations

To enable Supabase sign-in and shared map locations, create a Supabase project and enable email/password sign-in in **Authentication → Providers**. Configure the project's site URL and allowed redirect URLs for your local and deployed app.

1. In the Supabase SQL Editor, run:

   ```sql
   create table public.community_locations (
     id uuid primary key default gen_random_uuid(),
     name text not null check (char_length(btrim(name)) between 1 and 80),
     category text not null check (char_length(btrim(category)) between 1 and 50),
     address text check (address is null or char_length(address) <= 140),
     description text check (description is null or char_length(description) <= 240),
     latitude double precision not null check (latitude between -90 and 90),
     longitude double precision not null check (longitude between -180 and 180),
     created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
     created_at timestamptz not null default now()
   );

   alter table public.community_locations enable row level security;

   create policy "Anyone can view community locations"
     on public.community_locations for select
     to anon, authenticated
     using (true);

   create policy "Signed-in members can add locations"
     on public.community_locations for insert
     to authenticated
     with check (auth.uid() = created_by);

   grant select (id, name, category, address, description, latitude, longitude, created_at)
     on public.community_locations to anon, authenticated;
   grant insert (name, category, address, description, latitude, longitude)
     on public.community_locations to authenticated;
   ```

2. In `app.js`, replace `SUPABASE_URL` and `SUPABASE_ANON_KEY` with your project's **Project URL** and **anon/public key**. The public anon key is intended for browser use; never put a service-role key in client code.
3. Create an account, choose a public venue or landmark on the community map, and select **Add a place**. Listings are public and include a Google Maps directions link. Do not pin private homes or post personal addresses.

Without Supabase, sample neighborhood screens still work and the local profile is saved in this browser only. Shared map locations require Supabase. No profile or location data is stored in this repository.

## Prototype scope and privacy

- Sample neighbors, events, and directory entries are illustrative. Event creation, RSVPs, connection requests, and alerts remain in-memory demo interactions.
- Local profiles are stored in this browser and are not shared. Optional account sign-up/sign-in and community map listings use Supabase after configuration. The database policy allows public reads and signed-in inserts; addresses and pins users add are visible to everyone.
- The map starts centered on the sample Portland neighborhood. Map tiles are provided by OpenStreetMap; directions open Google Maps.
- Do not collect or publish exact home addresses, identity documents, or sensitive personal information. A production service should use approximate neighborhood visibility and a vetted, privacy-reviewed identity-verification provider if verification is necessary.
- Community alerts are not an emergency service. Users should contact local emergency services for immediate danger or a missing child.