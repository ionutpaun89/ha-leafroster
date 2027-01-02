import { LitElement, html, nothing } from "lit";
import {
  Sprout,
  Settings,
  Menu,
  Search,
  Plus,
  House,
  Archive,
  Leaf,
  ChevronRight,
  RefreshCw,
  LayoutGrid,
  List,
  ArrowLeft,
} from "lucide";
import logo from "./assets/logo-light.svg";
import darkLogo from "./assets/logo-dark.svg";
import leafy from "./assets/mascot-happy.svg";
import "./editor";
import "./care";
import "./transfer";
import "./reminders";
import { styles } from "./styles";

function icon(nodes: any) {
  return html`<svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    ${nodes.map(([tag, attrs]) => {
      const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const key in attrs) el.setAttribute(key, attrs[key]);
      return el;
    })}
  </svg>`;
}
class LeafRoster extends LitElement {
  static styles = styles;
  static properties = {
    hass: { attribute: false },
    page: {},
    q: {},
    filter: {},
    edit: { state: true },
    room: { state: true },
    error: {},
    busy: {},
    list: {},
    ready: {},
  };
  hass: any;
  page =
    new URLSearchParams(location.search).get("view") === "care"
      ? "care"
      : "plants";
  initial = "";
  q = "";
  filter = "";
  edit: any = null;
  room: any = null;
  error = "";
  busy = false;
  list = false;
  ready = false;
  plants: any[] = [];
  rooms: any[] = [];
  materials = [];
  soils = [];
  covers = new Map<string, string>();
  generation = 0;
  private openReminder = () => {
    if (
      location.pathname === "/leafroster" &&
      new URLSearchParams(location.search).get("view") === "care"
    )
      this.navigate("care");
  };
  private fitPanel = () => {
    const view = window.visualViewport;
    const bottom =
      view && view.scale === 1
        ? Math.min(window.innerHeight, view.offsetTop + view.height)
        : window.innerHeight;
    const top = Math.max(0, this.getBoundingClientRect().top);
    if (bottom > top)
      this.style.setProperty(
        "--lr-visible-height",
        Math.floor(bottom - top) + "px",
      );
  };
  private panelObserver = new ResizeObserver(this.fitPanel);

  connectedCallback() {
    super.connectedCallback();
    this.panelObserver.observe(this);
    window.addEventListener("resize", this.fitPanel);
    window.visualViewport?.addEventListener("resize", this.fitPanel);
    window.visualViewport?.addEventListener("scroll", this.fitPanel);
    window.addEventListener("location-changed", this.openReminder);
    window.addEventListener("popstate", this.openReminder);
  }
  disconnectedCallback() {
    this.panelObserver.disconnect();
    window.removeEventListener("resize", this.fitPanel);
    window.visualViewport?.removeEventListener("resize", this.fitPanel);
    window.visualViewport?.removeEventListener("scroll", this.fitPanel);
    window.removeEventListener("location-changed", this.openReminder);
    window.removeEventListener("popstate", this.openReminder);
    super.disconnectedCallback();
  }
  get ro() {
    return this.hass?.language?.startsWith("ro") || false;
  }
  t(en: string, ro: string) {
    return this.ro ? ro : en;
  }
  updated(changes: Map<string, any>) {
    if (
      this.hass &&
      changes.has("hass") &&
      (!changes.get("hass") ||
        changes.get("hass").connection !== this.hass.connection)
    )
      void this.load();
  }
  async load() {
    const gen = ++this.generation;
    this.error = "";
    this.busy = true;
    try {
      const [plants, data] = await Promise.all([
        this.hass.callWS({ type: "leafroster/plants/list" }),
        this.hass.callWS({
          type: "leafroster/rooms/list",
          include_settings: true,
        }),
      ]);
      if (gen !== this.generation) return;
      this.rooms = data.rooms;
      this.plants = plants.plants;
      this.materials = data.pot_materials;
      this.soils = data.soil_types;
      this.ready = true;
      this.covers.clear();
      this.requestUpdate();
      const queue = [...this.plants];
      const worker = async () => {
        while (queue.length && gen === this.generation) {
          const p = queue.shift();
          try {
            const r = await this.hass.callWS({
              type: "leafroster/photos/get",
              plant_id: p.id,
              thumbnail: true,
            });
            if (r.data && gen === this.generation) {
              this.covers.set(p.id, r.data);
              this.requestUpdate();
            }
          } catch {
            /* Leave the placeholder if the photo is unavailable. */
          }
        }
      };
      void Promise.all(Array.from({ length: 3 }, worker));
    } catch (e: any) {
      this.error = e.message || String(e);
    } finally {
      if (gen === this.generation) this.busy = false;
    }
  }
  navigate(page: string) {
    const reminders = this.renderRoot.querySelector("lr-reminders") as any;
    if (
      reminders?.busy ||
      (reminders?.dirty &&
        page !== "settings" &&
        !confirm(
          this.t(
            "Discard notification edits?",
            "Renunți la modificările notificărilor?",
          ),
        ))
    )
      return;
    const editor = this.renderRoot.querySelector("lr-editor") as any;
    if (editor && !editor.canLeave()) return;
    if (this.room) {
      const original = this.rooms.find((r) => r.area_id === this.room.area_id);
      if (
        JSON.stringify(original) !== JSON.stringify(this.room) &&
        !confirm(
          this.t("Discard room edits?", "Renunți la modificările camerei?"),
        )
      )
        return;
    }
    this.go(page);
  }
  go(page: string) {
    if (
      this.busy ||
      (this.renderRoot.querySelector("lr-transfer") as any)?.busy
    )
      return;
    const c = this.renderRoot.querySelector("lr-care") as any;
    if (
      c?.busy ||
      (c?.draft &&
        !confirm(
          this.t(
            "Discard schedule edits?",
            "Renunți la modificările programului?",
          ),
        ))
    )
      return;
    if (c && page === "care") {
      c.tab = "today";
      c.filters = {};
      c.day = "";
      c.open();
      void c.load();
    }
    this.clearBatch();
    this.initial = "";
    this.page = page;
    this.room = this.edit = null;
    this.filter = this.q = this.error = "";
    this.renderRoot.querySelector(".scroll")?.scrollTo(0, 0);
  }
  reading(id: string) {
    const s = this.hass.states?.[id];
    return !s || ["unknown", "unavailable"].includes(s.state)
      ? "—"
      : s.state + " " + (s.attributes.unit_of_measurement || "");
  }
  roomForm() {
    const r = this.room,
      t = this.t.bind(this);
    const select = (key: string, label: string, choices: any[]) =>
      html`<label
        >${label}<select
          @change=${(e: any) => (r[key] = e.target.value || null)}
        >
          ${choices.map(
            ([v, n]) =>
              html`<option value=${v} ?selected=${v === (r[key] || "")}>
                ${n}
              </option>`,
          )}
        </select></label
      >`;
    const sensor = (kind: string, label: string) => {
      const key = kind + "_entity_id";
      const opts = Object.entries<any>(this.hass.states)
        .filter(
          ([id, s]) =>
            id.startsWith("sensor.") && s.attributes.device_class === kind,
        )
        .map(([id, s]) => [
          id,
          (s.attributes.friendly_name || id) + " · " + id,
        ]);
      if (r[key] && !opts.some(([id]) => id === r[key]))
        opts.push([r[key], r[key] + " —"]);
      return select(key, label, [["", "—"], ...opts]);
    };
    return html`<section class="form">
      <button @click=${() => this.go("rooms")}>
        ${icon(ArrowLeft)}${t("Rooms", "Camere")}
      </button>
      <h1>${r.name}</h1>
      ${select("room_type", t("Location", "Amplasare"), [
        ["indoor", t("Indoor", "Interior")],
        ["outdoor", t("Outdoor", "Exterior")],
      ])}
      ${select("default_light", t("Default light", "Lumină implicită"), [
        ["sunny", t("Sunny", "Soare")],
        ["partly_sunny", t("Partly sunny", "Parțial însorit")],
        ["partly_shaded", t("Partly shaded", "Semiumbră")],
        ["shaded", t("Shaded", "Umbră")],
      ])}
      ${sensor("temperature", t("Temperature", "Temperatură"))}${sensor(
        "humidity",
        t("Humidity", "Umiditate"),
      )}
      <label
        ><input
          type="checkbox"
          .checked=${r.misting_enabled}
          @change=${(e: any) => (r.misting_enabled = e.target.checked)}
        />
        ${t("Allow misting", "Permite pulverizarea")}</label
      >
      <label
        >${t("Notes", "Notițe")}<textarea
          .value=${r.notes || ""}
          @input=${(e: any) => (r.notes = e.target.value)}
        ></textarea>
      </label>
      <button class="primary" ?disabled=${this.busy} @click=${this.saveRoom}>
        ${t("Save", "Salvează")}
      </button>
    </section>`;
  }
  async saveRoom() {
    const {
      area_id,
      revision,
      room_type,
      default_light,
      temperature_entity_id,
      humidity_entity_id,
      misting_enabled,
      notes,
    } = this.room;
    this.busy = true;
    const original = this.rooms.find((room) => room.area_id === area_id);
    const changes = Object.fromEntries(
      Object.entries({
        room_type,
        default_light,
        temperature_entity_id,
        humidity_entity_id,
        misting_enabled,
        notes: notes || null,
      }).filter(([key, value]) => original[key] !== value),
    );
    if (!Object.keys(changes).length) {
      this.busy = false;
      this.go("rooms");
      return;
    }
    try {
      await this.hass.callWS({
        type: "leafroster/rooms/update",
        area_id,
        expected_revision: revision,
        ...changes,
      });
      this.busy = false;
      this.go("rooms");
      await this.load();
    } catch (e: any) {
      this.error = e.message || String(e);
    } finally {
      this.busy = false;
    }
  }
  selected = new Set<string>();
  batch: any = null;
  mode = "move";
  clearBatch() {
    this.selected.clear();
    this.batch = null;
    this.mode = "move";
    this.requestUpdate();
  }
  async startBatch() {
    this.busy = true;
    try {
      this.batch = await this.hass.callWS({ type: "leafroster/care/list" });
      this.requestUpdate();
    } catch (e: any) {
      this.error = e.message;
    } finally {
      this.busy = false;
    }
  }
  async applyBatch(e: any) {
    e.preventDefault();
    if (!this.selected.size || this.busy) return;
    const form = e.target,
      f = new FormData(form),
      t = this.t.bind(this);
    const payload: any = {
      type: "leafroster/care/apply",
      action: this.mode,
      plant_ids: [...this.selected],
      expected_revision: this.batch.revision,
    };
    const uid = () =>
      crypto.randomUUID?.() ??
      "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const n = crypto.getRandomValues(new Uint8Array(1))[0] & 15;
        return (c === "x" ? n : (n & 3) | 8).toString(16);
      });
    if (this.mode === "move") payload.area_id = f.get("area");
    if (this.mode === "profile") {
      payload.action = "configure";
      payload.profile_id = f.get("profile") || null;
    }
    if (this.mode === "schedule") {
      payload.action = "configure";
      payload.activity = f.get("activity");
      payload.rule = {
        enabled: true,
        intervals: Array.from({ length: 12 }, (_, i) =>
          f.has("m" + i) ? Number(f.get("days")) : 0,
        ),
      };
      if (f.get("first")) payload.first_due_date = f.get("first");
    }
    this.busy = true;
    this.error = "";
    try {
      const preview = await this.hass.callWS({
        ...payload,
        preview: true,
        request_id: uid(),
      });
      const after = preview.tasks.filter(
        (q: any, i: number) =>
          this.selected.has(q.plant_id) &&
          (q.due_date !== this.batch.tasks[i]?.due_date ||
            q.status !== this.batch.tasks[i]?.status),
      );
      const list = preview.plants
        .filter((p: any) => this.selected.has(p.id))
        .map((p: any) => p.name)
        .join(", ");
      const title = form.elements.operation.selectedOptions[0].text;
      const target =
        form.elements.area?.selectedOptions[0]?.text ||
        form.elements.profile?.selectedOptions[0]?.text ||
        "";
      if (
        !confirm(
          title +
            " " +
            target +
            " (" +
            this.selected.size +
            ")\n" +
            list +
            "\n" +
            t("Changed tasks", "Activități modificate") +
            ": " +
            after.length,
        )
      )
        return;
      await this.hass.callWS({ ...payload, request_id: uid() });
      this.clearBatch();
      this.filter = this.q = "";
      await this.load();
    } catch (e: any) {
      this.error = e.message;
      this.renderRoot.querySelector(".scroll")?.scrollTo(0, 0);
    } finally {
      this.busy = false;
    }
  }
  bulk(results: any[]) {
    const t = this.t.bind(this);
    if (!this.batch)
      return html`<button ?disabled=${this.busy} @click=${this.startBatch}>
        ${t("Select", "Selectează")}
      </button>`;
    return html`<form class="batch" @submit=${this.applyBatch}>
      <fieldset ?disabled=${this.busy}>
        <button
          type="button"
          @click=${() => {
            this.selected = new Set(results.map((p) => p.id));
            this.requestUpdate();
          }}
        >
          ${t("Select all", "Selectează tot")} (${results.length})
        </button>
        <select
          name="operation"
          aria-label=${t("Action", "Acțiune")}
          @change=${(e: any) => {
            this.mode = e.target.value;
            this.requestUpdate();
          }}
        >
          <option value="move">${t("Move to room", "Mută în camera")}</option>
          <option value="profile">
            ${t("Assign profile", "Atribuie profil")}
          </option>
          <option value="schedule">
            ${t("Replace schedule", "Înlocuiește programul")}
          </option>
          <option value="archive">${t("Archive", "Arhivează")}</option>
        </select>
        ${this.mode === "move"
          ? html`<select name="area" required aria-label=${t("Room", "Cameră")}>
              <option value="">—</option>
              ${this.rooms.map(
                (r) => html`<option value=${r.area_id}>${r.name}</option>`,
              )}
            </select>`
          : this.mode === "profile"
            ? html`<select name="profile" aria-label=${t("Profile", "Profil")}>
                  <option value="">
                    ${t("Detach profile", "Elimină profilul")}
                  </option>
                  ${this.batch.profiles.map(
                    (r: any) => html`<option value=${r.id}>${r.name}</option>`,
                  )}</select
                ><small
                  >${t(
                    "Individual rules are kept",
                    "Regulile individuale se păstrează",
                  )}</small
                >`
            : this.mode === "schedule"
              ? html` <select
                    name="activity"
                    aria-label=${t("Activity", "Activitate")}
                  >
                    ${["watering", "fertilizing", "misting", "cleaning"].map(
                      (a, i) =>
                        html`<option value=${a}>
                          ${this.ro
                            ? [
                                "Udare",
                                "Fertilizare",
                                "Pulverizare",
                                "Curățare",
                              ][i]
                            : a}
                        </option>`,
                    )}
                  </select>
                  <label
                    >${t("Days", "Zile")}
                    <input type="number" min="1" max="730" required name="days"
                  /></label>
                  <label
                    >${t("First date if unknown", "Prima dată dacă lipsește")}
                    <input type="date" name="first"
                  /></label>
                  ${Array.from(
                    { length: 12 },
                    (_, i) =>
                      html`<label
                        ><input
                          type="checkbox"
                          checked
                          name=${"m" + i}
                        />${new Date(2026, i, 1).toLocaleString(
                          this.ro ? "ro" : "en",
                          { month: "short" },
                        )}</label
                      >`,
                  )}`
              : nothing}
        <button
          class="primary"
          ?disabled=${!this.selected.size || this.selected.size > 250}
        >
          ${t("Preview", "Previzualizare")} (${this.selected.size})
        </button>
        <button type="button" @click=${this.clearBatch}>
          ${t("Cancel", "Anulează")}
        </button>
      </fieldset>
    </form>`;
  }
  collection() {
    const t = this.t.bind(this),
      archived = this.page === "archive",
      rooms = this.page === "rooms";
    const all = this.plants.filter((p) => !!p.archived_at === archived);
    const counts = new Map<string, number>();
    for (const plant of all) {
      counts.set(plant.area_id, (counts.get(plant.area_id) ?? 0) + 1);
    }
    const occupied = this.rooms.filter((r) => counts.has(r.area_id));
    const active = occupied.some((r) => r.area_id === this.filter)
      ? this.filter
      : "";
    const results = all.filter(
      (p) =>
        (!active || p.area_id === active) &&
        [p.name, p.common_name, p.scientific_name, p.cultivar]
          .join(" ")
          .toLowerCase()
          .includes(this.q.trim().toLowerCase()),
    );
    const title = rooms
      ? t("Rooms", "Camere")
      : archived
        ? t("Archive", "Arhivă")
        : t("Plants", "Plante");
    const add = t("Add plant", "Adaugă plantă");
    const empty = rooms
      ? t(
          "Create an Area in Home Assistant to get started.",
          "Creează o zonă în Home Assistant pentru a începe.",
        )
      : archived
        ? t("No archived plants", "Arhiva este goală")
        : all.length
          ? t("No matching plants", "Niciun rezultat")
          : t(
              "Meet Leafy! Add your first plant.",
              "Leafy te salută! Adaugă prima plantă.",
            );
    return html`<div class="row">
        <h1>
          ${title} <small>(${rooms ? this.rooms.length : all.length})</small>
        </h1>
        ${!rooms && !archived && all.length && !this.batch
          ? this.bulk(results)
          : nothing}
        ${!rooms && !archived && !this.batch
          ? html`<button
              class="primary"
              aria-label=${add}
              @click=${() => (this.edit = { area_id: active || null })}
            >
              ${icon(Plus)}<span>${add}</span>
            </button>`
          : nothing}
      </div>
      ${!rooms && all.length
        ? html`<div class="row">
              <label class="search"
                >${icon(Search)}<input
                  type="search"
                  .value=${this.q}
                  @input=${(e: any) => {
                    this.selected.clear();
                    this.q = e.target.value;
                  }}
                  placeholder=${t("Search plants", "Caută o plantă")} /></label
              ><button
                aria-label=${this.list
                  ? t("Grid", "Grilă")
                  : t("List", "Listă")}
                @click=${() => (this.list = !this.list)}
              >
                ${icon(this.list ? LayoutGrid : List)}
              </button>
            </div>
            <div
              class="chips"
              role="group"
              aria-label=${t("Filter by room", "Filtrează după cameră")}
            >
              ${[{ area_id: "", name: t("All", "Toate") }, ...occupied].map(
                (r) =>
                  html`<button
                    aria-pressed=${active === r.area_id}
                    @click=${() => {
                      this.selected.clear();
                      this.filter = r.area_id;
                    }}
                  >
                    <span>${r.name}</span
                    ><span class="count"
                      >${r.area_id ? counts.get(r.area_id) : all.length}</span
                    >
                  </button>`,
              )}
            </div>`
        : nothing}
      ${this.batch ? this.bulk(results) : nothing}
      ${!(rooms ? this.rooms : results).length
        ? html`<div class="empty">
            <img src=${leafy} alt="Leafy" />
            <h2>${empty}</h2>
          </div>`
        : rooms
          ? html`<div class="rooms">
              ${this.rooms.map(
                (r) =>
                  html`<button
                    class="room"
                    @click=${() => (this.room = { ...r })}
                  >
                    ${icon(House)}
                    <div>
                      <strong>${r.name}</strong>
                      <p>
                        ${t("Plants", "Plante")}: ${counts.get(r.area_id) ?? 0}
                        ·
                        ${[
                          this.reading(r.temperature_entity_id),
                          this.reading(r.humidity_entity_id),
                        ].join(" / ")}
                      </p>
                      ${t("Misting", "Pulverizare")}:
                      ${r.misting_enabled ? t("On", "Da") : t("Off", "Nu")}
                    </div>
                    ${icon(ChevronRight)}
                  </button>`,
              )}
            </div>`
          : html` <div class=${this.list ? "grid compact" : "grid"}>
              ${results.map(
                (p) =>
                  html`<button
                    class="card"
                    aria-pressed=${this.batch
                      ? this.selected.has(p.id)
                      : nothing}
                    @click=${() => {
                      if (this.batch) {
                        if (this.selected.has(p.id)) this.selected.delete(p.id);
                        else this.selected.add(p.id);
                        this.requestUpdate();
                        return;
                      }
                      this.edit = p;
                      this.renderRoot.querySelector(".scroll")?.scrollTo(0, 0);
                    }}
                  >
                    <div class="photo">
                      ${this.covers.has(p.id)
                        ? html`<img alt="" src=${this.covers.get(p.id)} />`
                        : icon(Leaf)}
                    </div>
                    <div class="info">
                      <strong
                        >${[p.name, p.common_name]
                          .filter(Boolean)
                          .join(" · ")}</strong
                      >
                      <p>
                        ${icon(House)}${this.rooms.find(
                          (r) => r.area_id === p.area_id,
                        )?.name ||
                        (p.area_id
                          ? t("Missing area", "Zonă lipsă")
                          : t("Unassigned", "Fără zonă"))}
                      </p>
                    </div>
                  </button>`,
              )}
            </div>`}`;
  }
  render() {
    if (!this.hass) return nothing;
    const t = this.t.bind(this),
      dark =
        this.hass.themes?.darkMode ??
        matchMedia("(prefers-color-scheme: dark)").matches;
    this.toggleAttribute("dark", dark);
    const pages = [
      ["care", Sprout, t("Care", "Îngrijire")],
      ["plants", Leaf, t("Plants", "Plante")],
      ["rooms", House, t("Rooms", "Camere")],
      ["archive", Archive, t("Archive", "Arhivă")],
      ["settings", Settings, t("Settings", "Setări")],
    ] as const;
    return html`<div class="viewport">
      <div class="scroll">
        <header>
          <div class="row">
            <button
              aria-label=${t("Menu", "Meniu")}
              @click=${() =>
                this.dispatchEvent(
                  new CustomEvent("hass-toggle-menu", {
                    bubbles: true,
                    composed: true,
                  }),
                )}
            >
              ${icon(Menu)}</button
            ><b><img alt="" src=${dark ? darkLogo : logo} />LeafRoster</b>
            <nav>
              ${pages.map(
                ([id, i, n]) =>
                  html`<button
                    aria-pressed=${this.page === id}
                    @click=${() => this.navigate(id)}
                  >
                    ${icon(i)}${n}
                  </button>`,
              )}
            </nav>
            ${!this.edit && !this.room
              ? html`<button
                  aria-label=${t("Reload", "Reîncarcă")}
                  ?disabled=${this.busy}
                  @click=${() => {
                    if (this.page === "care")
                      (this.renderRoot.querySelector("lr-care") as any)?.load();
                    void this.load();
                  }}
                >
                  ${icon(RefreshCw)}
                </button>`
              : nothing}
          </div>
        </header>
        <main>
          ${this.error ? html`<p role="alert">${this.error}</p>` : nothing}
          ${!this.ready
            ? this.busy
              ? "…"
              : nothing
            : this.edit
              ? html`${this.edit.id && !this.edit.archived_at
                    ? html`<button
                        class="primary"
                        @click=${() => {
                          const editor = this.renderRoot.querySelector(
                            "lr-editor",
                          ) as any;
                          if (!editor?.canLeave()) return;
                          const id = this.edit.id;
                          this.go("care");
                          this.initial = id;
                        }}
                      >
                        ${icon(Sprout)}${t(
                          "Care schedule",
                          "Program de îngrijire",
                        )}
                      </button>`
                    : nothing}<lr-editor
                    .plant=${this.edit}
                    .hass=${this.hass}
                    .rooms=${this.rooms}
                    .potMaterials=${this.materials}
                    .soilTypes=${this.soils}
                    .ro=${this.ro}
                    @close=${() => (this.edit = null)}
                    @saved=${() => {
                      this.edit = null;
                      this.q = this.filter = "";
                      void this.load();
                    }}
                  ></lr-editor>`
              : this.room
                ? this.roomForm()
                : this.page === "care"
                  ? html`<lr-care
                      .hass=${this.hass}
                      .ro=${this.ro}
                      .rooms=${this.rooms}
                      .initial=${this.initial}
                      .covers=${this.covers}
                      @top=${() =>
                        this.renderRoot
                          .querySelector(".scroll")
                          ?.scrollTo(0, 0)}
                    ></lr-care>`
                  : this.page === "settings"
                    ? html`<lr-reminders
                          .hass=${this.hass}
                          .ro=${this.ro}
                        ></lr-reminders
                        ><lr-transfer
                          .hass=${this.hass}
                          .ro=${this.ro}
                          @changed=${() => this.load()}
                        ></lr-transfer>`
                    : this.collection()}
        </main>
      </div>
    </div>`;
  }
}
customElements.define("leafroster-panel", LeafRoster);
