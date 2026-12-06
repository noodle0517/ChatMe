const people = [
  { name: "Avery Chen", initials: "AC", detail: "Parent of two · 3 blocks away", color: "#e8d9c9" },
  { name: "Sam Rivera", initials: "SR", detail: "New to Maplewood · 5 blocks away", color: "#dce8dc" },
  { name: "Priya Patel", initials: "PP", detail: "Has a very friendly dog", color: "#e6def0" },
];

const events = [
  { day: "22", month: "MAY", title: "Maplewood park playdate", meta: "Wed, 10:00 AM · Maplewood Park", attendees: 12, description: "A relaxed morning at the playground. Bring a snack to share if you like." },
  { day: "24", month: "MAY", title: "Front porch plant swap", meta: "Fri, 5:30 PM · Cedar Street Garden", attendees: 8, description: "Bring a cutting, a seedling, or just yourself. Everyone is welcome." },
  { day: "26", month: "MAY", title: "Sunday neighborhood stroll", meta: "Sun, 9:00 AM · Meet at the library", attendees: 16, description: "An easy-paced walk to say hello and discover a few local spots." },
  { day: "29", month: "MAY", title: "Family board game night", meta: "Wed, 6:00 PM · Maplewood Community Hall", attendees: 9, description: "Bring a favorite game or try something new with neighbors." },
];

const places = [
  { icon: "☕", name: "Little Fern Coffee", type: "Coffee & breakfast", distance: "0.2 mi" },
  { icon: "✚", name: "Maplewood Family Clinic", type: "Family healthcare", distance: "0.4 mi" },
  { icon: "▧", name: "Green Basket Market", type: "Groceries & produce", distance: "0.5 mi" },
  { icon: "✿", name: "Cedar Grove Childcare", type: "Childcare · 4.9 ★", distance: "0.7 mi" },
  { icon: "▤", name: "Maplewood Library", type: "Library & community hub", distance: "0.8 mi" },
  { icon: "⚕", name: "Oak Street Pharmacy", type: "Pharmacy", distance: "1.1 mi" },
];

const neighborhoods = [
  { name: "Maplewood", city: "Portland, OR", members: "1,248", feel: "Family-friendly · Walkable", symbol: "⌂" },
  { name: "Laurelhurst", city: "Portland, OR", members: "986", feel: "Leafy · Creative", symbol: "✳" },
  { name: "Sellwood", city: "Portland, OR", members: "1,532", feel: "Relaxed · Local shops", symbol: "⌂" },
  { name: "Alberta Arts", city: "Portland, OR", members: "1,109", feel: "Lively · Artsy", symbol: "✺" },
];

const alerts = [
  { title: "Lost orange tabby near Cedar Street", time: "Posted 18 min ago · Maplewood", icon: "🐾", message: "Our cat Sunny slipped out this afternoon. Last seen near Cedar Street and 8th. Please message the family in the app if you spot him." },
  { title: "Road work on Maple Avenue", time: "Posted 2 hours ago · Maplewood", icon: "⚠", message: "The east sidewalk is temporarily closed between 4th and 6th. Please use the other side of the street." },
];

const view = document.querySelector("#view");
const modalRoot = document.querySelector("#modal-root");
const pageTitle = document.querySelector("#page-title");
const pageSubtitle = document.querySelector("#page-subtitle");
let currentView = "home";
let directoryQuery = "";
let directoryCategory = "All categories";
const joinedEvents = new Set();
const connectedPeople = new Set();
const SUPABASE_URL = "https://YOUR_PROJECT_ID.supabase.co";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
const supabaseClient = window.supabase
  && !SUPABASE_URL.includes("YOUR_PROJECT_ID")
  && !SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY")
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;
let authUser = null;
let localProfileName = "";
try {
  localProfileName = localStorage.getItem("neighborly-profile-name") || "";
} catch (error) {
  showToast(`Could not load your local profile: ${error.message}`);
}
let mapInstance = null;
let draftMarker = null;
let selectedCoordinates = null;

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

function eventDate(day, month) {
  return `<span class="event-date"><strong>${escapeHtml(day)}</strong><small>${escapeHtml(month)}</small></span>`;
}

function eventRow(event) {
  return `<div class="event-row">
    ${eventDate(event.day, event.month)}
    <div class="event-details"><strong>${escapeHtml(event.title)}</strong><small>${escapeHtml(event.meta)}</small></div>
    <div class="attendee-stack"><span class="mini-avatar">JM</span><span class="mini-avatar">AC</span><span class="mini-avatar">SR</span><span class="attendee-count">+${event.attendees}</span></div>
  </div>`;
}

function personCard(person) {
  const connected = connectedPeople.has(person.name);
  return `<article class="person-card">
    <span class="avatar" style="background:${person.color}">${escapeHtml(person.initials)}</span>
    <strong>${escapeHtml(person.name)}</strong>
    <small>${escapeHtml(person.detail)}</small>
    <button class="connect-button${connected ? " connected" : ""}" type="button" data-action="connect" data-name="${escapeHtml(person.name)}">${connected ? "Requested ✓" : "Say hello"}</button>
  </article>`;
}

function placeRow(place) {
  return `<div class="directory-item"><span class="place-icon">${place.icon}</span><span><strong>${escapeHtml(place.name)}</strong><small>${escapeHtml(place.type)}</small></span><span class="distance">${escapeHtml(place.distance)}</span></div>`;
}

function homeView() {
  return `<div class="dashboard-grid">
    <section class="main-column">
      <article class="welcome-card"><div class="welcome-content">
        <p class="welcome-kicker">A NEIGHBORHOOD THAT FEELS LIKE YOURS</p>
        <h2>It starts with a<br />simple hello.</h2>
        <p>Meet the people around you, find your local favorites, and make this place feel like home.</p>
        <button class="welcome-link" type="button" data-view="explore">Get to know your neighborhood <span>→</span></button>
      </div></article>
      <section class="card">
        <div class="card-heading"><div><h2>Coming up near you</h2><p>Good things are happening in Maplewood.</p></div><button class="text-link" type="button" data-view="events">All events →</button></div>
        <div class="event-list">${events.slice(0, 3).map(eventRow).join("")}</div>
      </section>
      <section class="card">
        <div class="card-heading"><div><h2>Say hello to your neighbors</h2><p>People in your community, around your age group.</p></div><button class="text-link" type="button" data-view="explore">Meet more →</button></div>
        <div class="people-grid">${people.map(personCard).join("")}</div>
      </section>
    </section>
    <aside class="side-column">
      <section class="card side-card">
        <div class="side-title"><h2>Your community</h2><button class="text-link" type="button" data-view="explore">See more</button></div>
        <div class="community-banner"><div><strong>Maplewood Neighbors</strong><small>Good to have you here, Jordan!</small></div><span class="community-icon">⌂</span></div>
        <div class="stat-row"><div class="stat"><strong>1,248</strong><small>neighbors</small></div><div class="stat"><strong>18</strong><small>new this week</small></div><div class="stat"><strong>6</strong><small>events soon</small></div></div>
      </section>
      <section class="card side-card">
        <div class="side-title"><h2>Good to know nearby</h2><button class="text-link" type="button" data-view="directory">Directory →</button></div>
        <div class="directory-list">${places.slice(0, 4).map(placeRow).join("")}</div>
      </section>
      <section class="card side-card">
        <div class="side-title"><h2>Neighborhood note</h2><span class="community-icon">✿</span></div>
        <p style="margin:0;color:#77837b;font-size:10px;line-height:1.7">The Saturday farmers market is back this weekend! Find fresh local produce at Maplewood Park, 9am–1pm.</p>
      </section>
    </aside>
  </div>`;
}

function eventsView() {
  return `<div class="section-heading"><div><h2>Make a little time for community</h2><p>Meet your neighbors, try something new, and feel at home.</p></div><button type="button" class="button button-outline" data-action="create-event">＋ Create event</button></div>
    <div class="large-event-list">${events.map((event) => {
      const joined = joinedEvents.has(event.title);
      return `<article class="card large-event-card">${eventDate(event.day, event.month)}<h3>${escapeHtml(event.title)}</h3><p>${escapeHtml(event.description)}</p><div class="large-event-meta"><span>${escapeHtml(event.meta)}</span><button class="join-button${joined ? " joined" : ""}" type="button" data-action="join-event" data-name="${escapeHtml(event.title)}">${joined ? "You're going ✓" : "Join in · " + event.attendees}</button></div></article>`;
    }).join("")}</div>`;
}

function exploreView() {
  return `<div class="section-heading"><div><h2>Find your kind of neighborhood</h2><p>Explore communities, meet people, and hear what it's really like to live there.</p></div></div>
    <div class="explore-grid">${neighborhoods.map((place) => `<article class="card neighborhood-card"><div class="neighborhood-art">${place.symbol}</div><div class="neighborhood-body"><h3>${escapeHtml(place.name)}</h3><p>${escapeHtml(place.city)}</p><div class="neighborhood-stats"><span>${escapeHtml(place.members)} neighbors</span><span>${escapeHtml(place.feel)}</span></div><button class="button button-outline" type="button" data-action="preview-neighborhood" data-name="${escapeHtml(place.name)}">Explore community →</button></div></article>`).join("")}</div>
    <section class="card" style="margin-top:16px"><div class="card-heading"><div><h2>New around here?</h2><p>Start with a friendly face.</p></div></div><div class="people-grid">${people.map(personCard).join("")}</div></section>`;
}

function directoryView() {
  const filtered = places.filter((place) => {
    const matchesSearch = `${place.name} ${place.type}`.toLowerCase().includes(directoryQuery.toLowerCase());
    const matchesCategory = directoryCategory === "All categories" || place.type.toLowerCase().includes(directoryCategory.toLowerCase());
    return matchesSearch && matchesCategory;
  });
  return `<div class="section-heading"><div><h2>Local favorites & essentials</h2><p>Places neighbors love, all close to home.</p></div><select class="filter-select" aria-label="Filter directory"><option>All categories</option><option>Healthcare</option><option>Groceries</option><option>Childcare</option></select></div>
    ${filtered.length ? `<div class="directory-grid">${filtered.map((place) => `<article class="card directory-card"><span class="place-icon">${place.icon}</span><span><h3>${escapeHtml(place.name)}</h3><p>${escapeHtml(place.type)}</p></span><span class="distance">${escapeHtml(place.distance)}</span></article>`).join("")}</div>` : `<div class="card empty-state">No nearby places match “${escapeHtml(directoryQuery)}”. Try another search.</div>`}`;
}

function safetyView() {
  return `<section class="card safety-banner"><h2>Looking out for one another</h2><p>Share a time-sensitive neighborhood concern so nearby people can stay informed. For emergencies, contact local emergency services first.</p><button class="button button-alert" type="button" data-action="report">＋ Share a neighborhood alert</button></section>
    <div style="margin-top:22px" class="section-heading"><div><h2>Recent community alerts</h2><p>Updates shared by neighbors in Maplewood.</p></div></div>
    <div>${alerts.map((alert) => `<article class="card alert-card"><div class="alert-card-top"><span class="alert-kind">${alert.icon}</span><span><h3>${escapeHtml(alert.title)}</h3><small>${escapeHtml(alert.time)}</small></span></div><p>${escapeHtml(alert.message)}</p></article>`).join("")}</div>`;
}

function mapView() {
  return `<div class="section-heading map-heading"><div><h2>Places shared by your neighbors</h2><p>Choose a spot on the map to add a public place. Never pin a private home.</p></div><button class="button button-outline" type="button" data-action="add-location">＋ Add a place</button></div>
    <div class="map-layout">
      <div id="community-map" class="community-map" role="application" aria-label="Map of community locations"></div>
      <aside class="card map-places"><h3>Community places</h3><p id="map-status" class="map-status" role="status">Loading locations…</p><div id="map-place-list" class="map-place-list"></div></aside>
    </div>
    <p class="map-attribution">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>. Addresses entered here are shared publicly with neighbors.</p>`;
}

function directionsLink(latitude, longitude) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${latitude},${longitude}`)}`;
}

function locationCard(location) {
  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return "";
  return `<article class="map-place">
    <div><strong>${escapeHtml(location.name)}</strong><small>${escapeHtml(location.category)}${location.address ? ` · ${escapeHtml(location.address)}` : ""}</small>${location.description ? `<p>${escapeHtml(location.description)}</p>` : ""}</div>
    <a class="directions-link" href="${directionsLink(latitude, longitude)}" target="_blank" rel="noopener noreferrer" aria-label="Get directions to ${escapeHtml(location.name)}">Directions ↗</a>
  </article>`;
}

function initCommunityMap() {
  mapInstance?.remove();
  mapInstance = null;
  selectedCoordinates = null;
  draftMarker = null;
  const mapElement = document.querySelector("#community-map");
  if (!mapElement) return;
  const status = document.querySelector("#map-status");
  if (!window.L) {
    status.textContent = "The map library could not be loaded. Check your connection and refresh.";
    return;
  }

  mapInstance = window.L.map(mapElement).setView([45.48, -122.69], 13);
  window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  }).addTo(mapInstance);
  const activeMap = mapInstance;
  mapInstance.on("click", (event) => {
    selectedCoordinates = {
      latitude: Number(event.latlng.lat.toFixed(6)),
      longitude: Number(event.latlng.lng.toFixed(6)),
    };
    if (draftMarker) draftMarker.setLatLng(event.latlng);
    else draftMarker = window.L.marker(event.latlng).addTo(mapInstance);
    status.textContent = `Pin selected (${selectedCoordinates.latitude}, ${selectedCoordinates.longitude}). Choose “Add a place” to share it.`;
  });

  if (!supabaseClient) {
    status.textContent = "Set up Supabase to load and share community places. See the setup guide in README.md.";
    return;
  }

  status.textContent = "Loading community places…";
  supabaseClient
    .from("community_locations")
    .select("id, name, category, address, description, latitude, longitude")
    .order("created_at", { ascending: false })
    .then(({ data, error }) => {
      if (currentView !== "map" || activeMap !== mapInstance) return;
      if (error) {
        status.textContent = "Locations could not be loaded. Check the Supabase table and row-level security setup.";
        showToast(`Could not load locations: ${error.message}`);
        return;
      }
      if (!data.length) status.textContent = "No places have been added yet. Choose a spot on the map to add one.";
      else status.textContent = `${data.length} ${data.length === 1 ? "place" : "places"} shared by neighbors.`;
      document.querySelector("#map-place-list").innerHTML = data.map(locationCard).join("");
      const markerBounds = [];
      data.forEach((location) => {
        const latitude = Number(location.latitude);
        const longitude = Number(location.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
        const popup = `<strong>${escapeHtml(location.name)}</strong><br>${escapeHtml(location.category)}<br><a href="${directionsLink(latitude, longitude)}" target="_blank" rel="noopener noreferrer">Get directions</a>`;
        window.L.marker([latitude, longitude]).addTo(activeMap).bindPopup(popup);
        markerBounds.push([latitude, longitude]);
      });
      if (markerBounds.length) activeMap.fitBounds(markerBounds, { padding: [30, 30], maxZoom: 15 });
    })
    .catch((error) => {
      if (currentView !== "map" || activeMap !== mapInstance) return;
      status.textContent = "Locations could not be loaded.";
      showToast(`Could not load locations: ${error.message}`);
    });
}

function render(nextView = currentView) {
  currentView = nextView;
  document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === currentView));
  const headings = {
    home: ["Good morning, Jordan", "A little closer to home. Here's what's happening around you."],
    explore: ["Find your people and place", "Get to know Maplewood—or explore a neighborhood you're considering."],
    events: ["Make memories close to home", "Little moments make a neighborhood feel like yours."],
    directory: ["Your neighborhood, at your fingertips", "Useful places and local favorites, recommended by your community."],
    map: ["Find your way around", "Explore public places shared by neighbors and get directions."],
    safety: ["Neighbors looking out for neighbors", "A little care and a timely heads-up can make a difference."],
  };
  pageTitle.innerHTML = `${headings[currentView][0]}${currentView === "home" ? ' <span class="wave">✳</span>' : ""}`;
  pageSubtitle.textContent = headings[currentView][1];
  view.innerHTML = ({
    home: homeView,
    explore: exploreView,
    events: eventsView,
    directory: directoryView,
    map: mapView,
    safety: safetyView,
  })[currentView]();
  if (currentView === "map") initCommunityMap();
}

function openModal({ title, description, body, submitLabel = "Share with neighbors", submitClass = "button-primary", formKind = "", submitDisabled = false }) {
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header class="modal-header"><div><h2 id="modal-title">${title}</h2><p>${description}</p></div><button class="modal-close" type="button" aria-label="Close" data-action="close-modal">×</button></header><form id="modal-form" data-form-kind="${escapeHtml(formKind)}">${body}<div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button ${submitClass}" type="submit"${submitDisabled ? " disabled" : ""}>${submitLabel}</button></div></form></section></div>`;
  modalRoot.querySelector("input, select, textarea")?.focus();
}

function updateAccountUI() {
  const name = authUser?.user_metadata?.full_name || authUser?.email?.split("@")[0] || localProfileName || "Guest mode";
  const hasProfile = Boolean(authUser || localProfileName);
  const initials = hasProfile
    ? name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()
    : "?";
  document.querySelector("#profile-name").textContent = name;
  document.querySelector("#profile-detail").textContent = authUser
    ? "Neighborly member"
    : localProfileName
      ? "Saved on this device"
      : "Create a profile";
  document.querySelector("#profile-avatar").textContent = initials;
}

function openAccountModal(mode = "signup") {
  if (authUser) {
    openModal({
      title: "Your Neighborly account",
      description: "Manage your signed-in session.",
      submitLabel: "Done",
      formKind: "dismiss",
      body: `<p class="account-email">${escapeHtml(authUser.email || "")}</p><button class="button button-secondary account-signout" type="button" data-action="sign-out">Sign out</button>`,
    });
    return;
  }
  if (!supabaseClient) {
    openModal({
      title: localProfileName ? "Your profile" : "Create your profile",
      description: "This simple profile is saved only in this browser and isn't shared with neighbors.",
      submitLabel: localProfileName ? "Save profile" : "Create profile",
      formKind: "local-profile",
      body: `<label class="form-field"><span>Your name</span><input name="name" maxlength="70" autocomplete="name" required value="${escapeHtml(localProfileName)}" /></label>
        <small class="form-hint">No account or email is needed. Your profile stays on this device.</small>`,
    });
    return;
  }
  const signingIn = mode === "signin";
  openModal({
    title: signingIn ? "Welcome back" : "Join your neighborhood",
    description: signingIn ? "Sign in to your Neighborly account." : "Create an account to add places and connect with neighbors.",
    submitLabel: signingIn ? "Sign in" : "Create account",
    formKind: "auth",
    body: `${signingIn ? "" : `<label class="form-field"><span>Your name</span><input name="name" maxlength="70" autocomplete="name" required /></label>`}
      <label class="form-field"><span>Email</span><input name="email" type="email" autocomplete="email" required /></label>
      <label class="form-field"><span>Password</span><input name="password" type="password" minlength="8" autocomplete="${signingIn ? "current-password" : "new-password"}" required /></label>
      <button class="text-link auth-mode-button" type="button" data-action="auth-mode" data-mode="${signingIn ? "signup" : "signin"}">${signingIn ? "New here? Create an account" : "Already have an account? Sign in"}</button>
      <small class="form-hint">Use a password you do not use on other sites. Your exact home address is never needed.</small>`,
  });
}

function openLocationModal() {
  if (!supabaseClient) {
    openModal({
      title: "Shared places need setup",
      description: "A local profile doesn't publish information to other neighbors.",
      submitLabel: "Got it",
      formKind: "dismiss",
      body: `<p class="setup-notice">To add places visible to everyone, this app needs a Supabase project. Your local profile works without one.</p>`,
    });
    return;
  }
  if (!authUser) {
    openAccountModal();
    showToast("Create an account or sign in before adding a place.");
    return;
  }
  if (!selectedCoordinates) {
    showToast("Choose a public place on the map first.");
    return;
  }
  openModal({
    title: "Add a community place",
    description: "Share a public venue or landmark. Do not add a private home or anyone’s personal address.",
    submitLabel: "Share place",
    formKind: "location",
    body: `<label class="form-field"><span>Place name</span><input name="name" maxlength="80" required placeholder="e.g. Community garden" /></label>
      <label class="form-field"><span>Category</span><input name="category" maxlength="50" required placeholder="e.g. Park, library, coffee shop" /></label>
      <label class="form-field"><span>Public address or landmark (optional)</span><input name="address" maxlength="140" placeholder="Public venue address only" /></label>
      <label class="form-field"><span>Helpful details (optional)</span><textarea name="description" maxlength="240" placeholder="Opening hours, accessibility, or other useful details"></textarea></label>
      <small class="form-hint">Map pin: ${selectedCoordinates.latitude}, ${selectedCoordinates.longitude}. Your place listing and pin will be visible to everyone.</small>`,
  });
}

async function submitAuth(formData) {
  const email = String(formData.get("email"));
  const password = String(formData.get("password"));
  try {
    const result = formData.has("name")
      ? await supabaseClient.auth.signUp({
        email,
        password,
        options: { data: { full_name: String(formData.get("name")).trim() } },
      })
      : await supabaseClient.auth.signInWithPassword({ email, password });
    if (result.error) {
      showToast(`Account error: ${result.error.message}`);
      return;
    }
    if (!result.data.session) {
      modalRoot.innerHTML = "";
      showToast("Check your email to confirm your account, then sign in.");
      return;
    }
    authUser = result.data.user;
    updateAccountUI();
    modalRoot.innerHTML = "";
    showToast(formData.has("name") ? "Your account is ready." : "You're signed in.");
  } catch (error) {
    showToast(`Account request failed: ${error.message}`);
  }
}

function submitLocalProfile(formData) {
  const name = String(formData.get("name")).trim();
  if (!name) {
    showToast("Enter your name to create a profile.");
    return;
  }
  try {
    localStorage.setItem("neighborly-profile-name", name);
  } catch (error) {
    showToast(`Could not save your profile: ${error.message}`);
    return;
  }
  localProfileName = name;
  updateAccountUI();
  modalRoot.innerHTML = "";
  showToast("Your profile is saved on this device.");
}

async function submitLocation(formData) {
  try {
    const { error } = await supabaseClient.from("community_locations").insert({
      name: String(formData.get("name")).trim(),
      category: String(formData.get("category")).trim(),
      address: String(formData.get("address")).trim() || null,
      description: String(formData.get("description")).trim() || null,
      latitude: selectedCoordinates.latitude,
      longitude: selectedCoordinates.longitude,
    });
    if (error) {
      showToast(`Could not share this place: ${error.message}`);
      return;
    }
    modalRoot.innerHTML = "";
    selectedCoordinates = null;
    draftMarker?.remove();
    draftMarker = null;
    showToast("Your place has been shared with the community.");
    render("map");
  } catch (error) {
    showToast(`Could not share this place: ${error.message}`);
  }
}

function showToast(message) {
  document.querySelector(".toast")?.remove();
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.textContent = message;
  document.body.append(toast);
  window.setTimeout(() => toast.remove(), 3000);
}

function openEventModal() {
  openModal({
    title: "Create a neighborhood event",
    description: "Bring people together. Keep the meetup location general until you know who's coming.",
    submitLabel: "Create event",
    body: `<label class="form-field"><span>Event name</span><input name="title" maxlength="70" required placeholder="e.g. Sunday park picnic" /></label>
      <label class="form-field"><span>Date</span><input name="date" type="date" required /></label>
      <label class="form-field"><span>Time &amp; general meeting place</span><input name="place" maxlength="100" required placeholder="e.g. Saturday, 11am · Maplewood Park" /></label>
      <label class="form-field"><span>What should neighbors know?</span><textarea name="description" maxlength="240" placeholder="A few details about your get-together"></textarea></label>
      <small class="form-hint">Demo only: this event will be visible in this browser session and isn't sent to a real community.</small>`,
  });
}

function openReportModal() {
  openModal({
    title: "Share a neighborhood alert",
    description: "For immediate danger or a missing child, contact emergency services first. This community tool is not an emergency service.",
    submitLabel: "Share alert",
    submitClass: "button-alert",
    body: `<label class="form-field"><span>What kind of alert?</span><select name="kind" required><option value="Lost pet">Lost pet</option><option value="Found pet">Found pet</option><option value="Safety concern">Safety concern</option><option value="Road or weather update">Road or weather update</option><option value="Other neighborhood update">Other neighborhood update</option></select></label>
      <label class="form-field"><span>Short title</span><input name="title" maxlength="75" required placeholder="What should neighbors look out for?" /></label>
      <label class="form-field"><span>Details (avoid private information)</span><textarea name="details" maxlength="400" required placeholder="Share helpful details without posting a home address or personal contact information."></textarea></label>
      <small class="form-hint">Demo only: reports stay in this browser session. Never post children's names, exact home addresses, or identity documents.</small>`,
  });
}

function openInfoModal(title, description, content) {
  openModal({
    title,
    description,
    submitLabel: "Got it",
    submitClass: "button-primary",
    formKind: "dismiss",
    body: `<p style="font-size:11px;line-height:1.7;color:#657269">${content}</p>`,
  });
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-view], [data-action]");
  if (!target) return;
  if (target.dataset.view) {
    directoryQuery = "";
    document.querySelector("#global-search").value = "";
    render(target.dataset.view);
    return;
  }
  const { action, name } = target.dataset;
  if (action === "create-event") openEventModal();
  if (action === "report") openReportModal();
  if (action === "close-modal" || (action === "backdrop" && event.target === target)) modalRoot.innerHTML = "";
  if (action === "account") openAccountModal();
  if (action === "auth-mode") openAccountModal(target.dataset.mode);
  if (action === "add-location") openLocationModal();
  if (action === "sign-out") {
    supabaseClient.auth.signOut().then(({ error }) => {
      if (error) {
        showToast(`Could not sign out: ${error.message}`);
        return;
      }
      authUser = null;
      updateAccountUI();
      modalRoot.innerHTML = "";
      showToast("You've signed out.");
    }).catch((error) => showToast(`Could not sign out: ${error.message}`));
  }
  if (action === "connect") {
    connectedPeople.add(name);
    render();
    showToast(`Connection request sent to ${name}.`);
  }
  if (action === "join-event") {
    joinedEvents.has(name) ? joinedEvents.delete(name) : joinedEvents.add(name);
    render();
    showToast(joinedEvents.has(name) ? "You're on the list!" : "You're no longer attending.");
  }
  if (action === "preview-neighborhood") showToast(`You're previewing ${name}. This is a sample community.`);
  if (action === "switch-neighborhood") showToast("Neighborhood switching will be available in a future update.");
  if (action === "invite") showToast("Invite links will be available when community accounts are connected.");
  if (action === "notifications") showToast("You're all caught up.");
  if (action === "privacy") openInfoModal("Your privacy comes first", "A few things to know before joining.", "Sample neighbors and directory entries are illustrative. A simple profile is saved only in this browser and is not shared. With Supabase configured, account data is handled by Supabase and community map listings are public. Only add public venues or landmarks—never a private home address. Age checks and any identity verification should be handled by a secure, privacy-reviewed service, not stored in a public profile.");
});

document.addEventListener("submit", async (event) => {
  if (event.target.id !== "modal-form") return;
  event.preventDefault();
  const formData = new FormData(event.target);
  if (event.target.dataset.formKind === "auth") {
    await submitAuth(formData);
    return;
  }
  if (event.target.dataset.formKind === "local-profile") {
    submitLocalProfile(formData);
    return;
  }
  if (event.target.dataset.formKind === "location") {
    await submitLocation(formData);
    return;
  }
  if (event.target.dataset.formKind === "dismiss") {
    modalRoot.innerHTML = "";
    return;
  }
  if (event.target.querySelector('[name="date"]')) {
    const date = formData.get("date");
    const dateValue = date ? new Date(`${date}T12:00:00`) : new Date();
    events.unshift({
      day: String(dateValue.getDate()).padStart(2, "0"),
      month: dateValue.toLocaleString("en", { month: "short" }).toUpperCase(),
      title: formData.get("title"),
      meta: `${dateValue.toLocaleDateString("en", { weekday: "short" })} · ${formData.get("place")}`,
      attendees: 1,
      description: formData.get("description") || "A new gathering hosted by a Maplewood neighbor.",
    });
    modalRoot.innerHTML = "";
    render("events");
    showToast("Your event has been added to this demo.");
  } else {
    alerts.unshift({
      title: `${formData.get("kind")}: ${formData.get("title")}`,
      time: "Just now · Maplewood",
      icon: formData.get("kind") === "Lost pet" || formData.get("kind") === "Found pet" ? "🐾" : "⚠",
      message: formData.get("details"),
    });
    modalRoot.innerHTML = "";
    render("safety");
    showToast("Your alert has been added to this demo.");
  }
});

document.addEventListener("change", (event) => {
  if (!event.target.matches(".filter-select")) return;
  directoryCategory = event.target.value;
  render("directory");
});

document.querySelector("#global-search").addEventListener("input", (event) => {
  directoryQuery = event.target.value.trim();
  if (directoryQuery) {
    render("directory");
    const search = document.querySelector("#global-search");
    search.focus();
  } else if (currentView === "directory") {
    render("directory");
  }
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#global-search").focus();
  }
  if (event.key === "Escape") modalRoot.innerHTML = "";
});

const today = new Date();
document.querySelector("#date-line").textContent = today.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" }).toUpperCase();
render();
updateAccountUI();
if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    authUser = session?.user || null;
    updateAccountUI();
  });
  supabaseClient.auth.getSession().then(({ data, error }) => {
    if (error) {
      showToast(`Could not restore your session: ${error.message}`);
      return;
    }
    authUser = data.session?.user || null;
    updateAccountUI();
  }).catch((error) => showToast(`Could not restore your session: ${error.message}`));
}
