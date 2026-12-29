import { LitElement, html, css, nothing } from "lit";
import leafy from "./assets/mascot-happy.svg";

type Photo = { id: string; date: string; caption: string; cover: boolean };

async function readPhoto(file: File) {
  const img = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 2400 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.91, 0.8, 0.65, 0.5]) {
      const data = canvas.toDataURL("image/jpeg", quality).split(",")[1];
      if (data && data.length < 3400000) return data;
    }
    throw new Error("Photo too large");
  } finally {
    img.close();
  }
}

class LeafRosterEditor extends LitElement {
  static properties = {
    hass: { attribute: false },
    plant: { attribute: false },
    rooms: { attribute: false },
    ro: { type: Boolean },
    potMaterials: { attribute: false },
    soilTypes: { attribute: false },
    draft: { state: true },
    busy: { state: true },
    error: { state: true },
    photos: { state: true },
    current: { state: true },
    src: { state: true },
    uploading: { state: true },
  };
  hass: any;
  plant: any = {};
  rooms: any[] = [];
  potMaterials: string[] = [];
  soilTypes: string[] = [];
  ro = false;
  private draft: any = {};
  private busy = false;
  private error = "";
  private photos: Photo[] = [];
  private current?: Photo;
  private src = "";
  private uploading = false;
  private changed = false;
  canLeave() {
    return (
      !this.busy &&
      (!this.changed ||
        confirm(this.t("Discard edits?", "Renunți la modificări?")))
    );
  }
  private refresh = false;
  private t = (en: string, ro: string) => (this.ro ? ro : en);

  protected willUpdate(changes: Map<string, unknown>) {
    if (changes.has("plant")) {
      this.draft = { ...this.plant };
      this.current = undefined;
      this.src = this.error = "";
      this.changed = this.refresh = this.uploading = false;
      this.photos = [];
      if (this.plant.id) void this.run(() => this.gallery("list"));
    }
  }

  private async run(fn: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    this.error = "";
    try {
      await fn();
    } catch (e: any) {
      this.error =
        e.code === "conflict"
          ? this.t(
              "This plant changed. Reopen it before editing.",
              "Planta a fost modificată. Redeschide fișa înainte de editare.",
            )
          : e.message || this.t("Please try again.", "Încearcă din nou.");
    } finally {
      this.busy = false;
    }
  }

  private async gallery(action: string, fields: any = {}) {
    const call = (op: string, params: any) =>
      this.hass.callWS({
        type: "leafroster/photos/" + op,
        plant_id: this.plant.id,
        ...params,
      });
    if (action !== "view") {
      this.photos = (await call(action, fields)).photos;
      if (action !== "list") this.refresh = true;
      this.uploading = false;
      this.current = this.photos.find((p) => p.cover) || this.photos[0];
    } else this.current = fields;
    this.src = "";
    if (this.current)
      this.src = (await call("get", { photo_id: this.current.id })).data;
  }

  private upload(e: SubmitEvent) {
    e.preventDefault();
    const form = new FormData(e.target as HTMLFormElement);
    const file = form.get("file") as File;
    void this.run(async () => {
      if (
        !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
        file.size > 25000000
      )
        throw new Error(
          this.t(
            "Choose a JPEG, PNG or WebP under 25 MB.",
            "Alege un JPEG, PNG sau WebP sub 25 MB.",
          ),
        );
      await this.gallery("upload", {
        data: await readPhoto(file),
        date: form.get("date"),
        caption: form.get("caption"),
      });
    });
  }

  private exit(id?: string) {
    this.dispatchEvent(
      new CustomEvent(id || this.refresh ? "saved" : "close", {
        detail: { id: id || this.plant.id },
      }),
    );
  }

  private save(action: string) {
    const p = this.plant;
    const fields: any = p.id
      ? { plant_id: p.id, expected_revision: p.revision }
      : {};
    if (action === "update" || action === "create") {
      for (const [key, value] of Object.entries(this.draft)) {
        if (!p.id || value !== p[key]) fields[key] = value;
      }
    }
    if (action === "update" && Object.keys(fields).length === 2) {
      this.exit();
      return;
    }
    void this.run(async () => {
      const result = await this.hass.callWS({
        type: "leafroster/plants/" + action,
        ...fields,
      });
      this.exit(result.plant.id);
    });
  }

  private get today() {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: this.hass?.config?.time_zone,
    }).format(new Date());
  }

  private galleryView() {
    const { t, current: c } = this;
    return html`<section class="gallery">
      <div class="frame">
        <img
          class=${this.src ? "" : "leafy"}
          src=${this.src || leafy}
          alt=${this.src ? c?.caption || this.plant.name : "Leafy"}
        />
      </div>
      ${c
        ? html`<p>${c.date} ${c.cover ? " · " + t("Cover", "Copertă") : ""}</p>
            <div>${c.caption}</div>
            <div class="strip">
              ${this.photos.map(
                (p, i) =>
                  html` <button
                    type="button"
                    aria-pressed=${p.id === c.id}
                    @click=${() => this.run(() => this.gallery("view", p))}
                  >
                    ${i + 1} · ${p.date}
                  </button>`,
              )}
            </div>`
        : nothing}
      ${!this.plant.id
        ? html`<p>
            ${t(
              "Save the plant to add photos.",
              "Salvează planta pentru a adăuga fotografii.",
            )}
          </p>`
        : this.uploading
          ? html`<form @submit=${this.upload}>
              <label
                >${t("Photo", "Fotografie")}<input
                  type="file"
                  name="file"
                  required
                  accept="image/jpeg,image/png,image/webp"
              /></label>
              <label
                >${t("Taken on", "Data fotografiei")}<input
                  type="date"
                  name="date"
                  required
                  max=${this.today}
                  value=${this.today}
              /></label>
              <label
                >${t("Caption", "Descriere")}<input
                  name="caption"
                  maxlength="500"
              /></label>
              <button class="primary">${t("Upload", "Încarcă")}</button>
              <button type="button" @click=${() => (this.uploading = false)}>
                ${t("Cancel", "Renunță")}
              </button>
            </form>`
          : html`<div class="actions">
              <button @click=${() => (this.uploading = true)}>
                + ${t("Photo", "Fotografie")}
              </button>
              ${c && !c.cover
                ? html`<button
                    @click=${() =>
                      this.run(() =>
                        this.gallery("set_cover", { photo_id: c.id }),
                      )}
                  >
                    ${t("Set cover", "Alege coperta")}
                  </button>`
                : nothing}
              ${c
                ? html`<button
                    class="danger"
                    @click=${() =>
                      confirm(
                        t(
                          "Delete this photo permanently?",
                          "Ștergi definitiv fotografia?",
                        ),
                      ) &&
                      this.run(() =>
                        this.gallery("delete", { photo_id: c.id }),
                      )}
                  >
                    ${t("Delete photo", "Șterge poza")}
                  </button>`
                : nothing}
            </div>`}
    </section>`;
  }

  private field(key: string, title: string, kind = "text", values: any[] = []) {
    const value = this.draft[key] ?? "";
    const change = (e: Event) => {
      const el = e.target as HTMLInputElement;
      const v = el.value;
      this.changed = true;
      this.draft = {
        ...this.draft,
        [key]:
          v === ""
            ? null
            : key === "has_drainage"
              ? v === "true"
              : kind === "number"
                ? el.valueAsNumber
                : v,
      };
    };
    return html`<label
      >${title}
      ${kind === "select"
        ? html`<select name=${key} @change=${change}>
            ${values.map(
              ([k, label]) =>
                html`<option
                  value=${k}
                  .selected=${String(k) === String(value)}
                >
                  ${label}
                </option>`,
            )}
          </select>`
        : kind === "notes"
          ? html`<textarea
              name=${key}
              rows="4"
              maxlength="10000"
              .value=${value}
              @input=${change}
            ></textarea>`
          : html`<input
                name=${key}
                .value=${String(value)}
                type=${kind}
                maxlength="255"
                @input=${change}
                ?required=${key === "name"}
                step="any"
                min=${kind === "number" ? "0.001" : nothing}
                max=${kind === "number"
                  ? "100000"
                  : kind === "date"
                    ? this.today
                    : nothing}
                list=${values.length ? key : nothing}
              />
              ${values.length
                ? html`<datalist id=${key}>
                    ${[...new Set(values)].map(
                      (opt) => html`<option value=${opt}></option>`,
                    )}
                  </datalist>`
                : nothing}`}
    </label>`;
  }

  render() {
    const { t, draft: d, plant: p } = this;
    const room = this.rooms.find((r) => r.area_id === d.area_id);
    const lights = [
      ["sunny", t("Sunny", "Însorit")],
      ["partly_sunny", t("Partly sunny", "Parțial însorit")],
      ["partly_shaded", t("Partly shaded", "Parțial umbrit")],
      ["shaded", t("Shaded", "Umbrit")],
    ];
    const inherited = lights.find(([k]) => k === room?.default_light)?.[1];
    const areas = this.rooms.map((r) => [r.area_id, r.name]);
    if (d.area_id && !room)
      areas.push([d.area_id, t("Missing area", "Zonă inexistentă")]);
    const states = this.hass?.states || {};
    const sensors = Object.keys(states)
      .filter(
        (k) =>
          k.startsWith("sensor.") &&
          ["moisture", "humidity"].includes(states[k].attributes.device_class),
      )
      .map((k) => [k, states[k].attributes.friendly_name || k]);
    const sensor = d.soil_moisture_entity_id;
    if (sensor && !sensors.some(([k]) => k === sensor))
      sensors.push([sensor, sensor]);
    const state = states[sensor];
    const archived = !!p.archived_at;
    const material = this.ro
      ? ["Plastic", "Teracotă", "Ceramică", "Metal", "Sticlă", "Beton"]
      : ["Plastic", "Terracotta", "Ceramic", "Metal", "Glass", "Concrete"];
    const soils = this.ro
      ? ["Universal", "Cactuși și suculente", "Orhidee", "Citrice", "Aroide"]
      : ["Universal", "Cacti & succulents", "Orchids", "Citrus", "Aroids"];
    return html`
      <fieldset ?disabled=${this.busy}>
        <header>
          <button
            @click=${() => {
              if (
                !this.changed ||
                confirm(t("Discard edits?", "Renunți la modificări?"))
              )
                this.exit();
            }}
          >
            ‹ ${t("Plants", "Plante")}
          </button>
          <h2>
            ${p.id
              ? [p.name, p.common_name].filter(Boolean).join(" · ")
              : t("Add plant", "Adaugă o plantă")}
          </h2>
        </header>
        <main>
          ${this.galleryView()}
          <form
            @submit=${(e: SubmitEvent) => {
              e.preventDefault();
              this.save(p.id ? "update" : "create");
            }}
          >
            <section>
              <h3>${t("Plant details", "Fișa plantei")}</h3>
              <div class="grid">
                ${this.field(
                  "name",
                  t("Name or label *", "Nume sau etichetă *"),
                )}
                ${this.field(
                  "common_name",
                  t("Common name", "Denumire comună"),
                )}
                ${this.field(
                  "scientific_name",
                  t("Scientific name", "Denumire științifică"),
                )}
                ${this.field("cultivar", t("Variety", "Varietate"))}
                ${this.field("area_id", t("Room", "Cameră"), "select", [
                  ["", t("Unassigned", "Neatribuită")],
                  ...areas,
                ])}
                ${this.field("light_override", t("Light", "Lumină"), "select", [
                  [
                    "",
                    inherited
                      ? t("Room", "Cameră") + " · " + inherited
                      : t("Use room default", "Preia din cameră"),
                  ],
                  ...lights,
                ])}
              </div>
            </section>
            <section>
              <h3>${t("Growth & pot", "Creștere și ghiveci")}</h3>
              <div class="grid">
                ${this.field(
                  "plant_size",
                  t("Size", "Mărime"),
                  "text",
                  t("Small,Medium,Large,XL", "Mică,Medie,Mare,XL").split(","),
                )}
                ${this.field(
                  "height_cm",
                  t("Height (cm)", "Înălțime (cm)"),
                  "number",
                )}
                ${this.field(
                  "pot_material",
                  t("Pot material", "Material ghiveci"),
                  "text",
                  [...material, ...(this.potMaterials || [])],
                )}
                ${this.field(
                  "diameter_cm",
                  t("Pot diameter (cm)", "Diametru ghiveci (cm)"),
                  "number",
                )}
                ${this.field("soil_type", t("Soil", "Substrat"), "text", [
                  ...soils,
                  ...(this.soilTypes || []),
                ])}
                ${this.field(
                  "has_drainage",
                  t("Drainage", "Drenaj"),
                  "select",
                  [
                    ["", t("Unknown", "Necunoscut")],
                    ["true", t("Yes", "Da")],
                    ["false", t("No", "Nu")],
                  ],
                )}
                ${this.field(
                  "planting_date",
                  t("Planting date", "Data plantării"),
                  "date",
                )}
                ${this.field(
                  "soil_moisture_entity_id",
                  t("Soil moisture sensor", "Senzor umiditate sol"),
                  "select",
                  [["", t("None", "Fără senzor")], ...sensors],
                )}
              </div>
              ${sensor
                ? html`<p>
                    ${t("Soil moisture", "Umiditate sol")}:
                    ${!state || ["unknown", "unavailable"].includes(state.state)
                      ? t("Unavailable", "Indisponibil")
                      : state.state +
                        " " +
                        (state.attributes.unit_of_measurement || "")}
                  </p>`
                : nothing}
              ${this.field("notes", t("Notes", "Notițe"), "notes")}
            </section>
            <footer>
              ${p.id
                ? html`<button
                    class=${archived ? "" : "danger"}
                    type="button"
                    ?disabled=${this.changed}
                    @click=${() => {
                      if (
                        archived ||
                        confirm(
                          t(
                            "Archive this plant? Photos are preserved.",
                            "Arhivezi planta? Fotografiile se păstrează.",
                          ),
                        )
                      )
                        this.save(archived ? "restore" : "archive");
                    }}
                  >
                    ${archived
                      ? t("Restore", "Restaurează")
                      : t("Archive", "Arhivează")}
                  </button>`
                : nothing}
              <button
                class="primary"
                ?disabled=${!d.name?.trim() ||
                (p.id && !this.changed) ||
                this.uploading}
              >
                ${t("Save plant", "Salvează planta")}
              </button>
            </footer>
          </form>
        </main>
      </fieldset>
      ${this.error
        ? html`<aside role="alert">
            ${this.error}
            <button @click=${() => (this.error = "")}>
              ${t("Dismiss", "Închide")}
            </button>
          </aside>`
        : nothing}
    `;
  }

  static styles = css`
    :host {
      display: block;
      color: var(--ink);
      max-width: 1060px;
      margin: auto;
      overflow-wrap: anywhere;
    }
    * {
      box-sizing: border-box;
      min-width: 0;
    }
    fieldset {
      margin: 0;
      padding: 0;
      border: 0;
    }
    main,
    .grid {
      display: grid;
      gap: 14px;
      align-items: start;
    }
    main {
      grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    }
    .grid {
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr));
    }
    header,
    footer,
    .actions,
    .strip {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    header {
      margin: 0 0 16px;
      gap: 16px;
    }
    h2,
    h3 {
      margin: 0;
      font-weight: 800;
      letter-spacing: -0.03em;
    }
    h3 {
      margin-bottom: 16px;
      font-size: 19px;
    }
    section,
    footer {
      padding: 18px;
      border: 1px solid var(--line);
      border-radius: 22px;
      background: var(--surface);
      margin-bottom: 12px;
    }
    .gallery {
      padding: 12px;
    }
    .frame {
      border-radius: 15px;
      overflow: hidden;
      background: var(--mint);
      display: grid;
      place-items: center;
    }
    img {
      display: block;
      width: 100%;
      height: min(42vh, 400px);
      object-fit: contain;
    }
    img.leafy {
      height: 154px;
    }
    button,
    input,
    select,
    textarea {
      font: inherit;
      color: inherit;
      border: 1px solid var(--line);
      border-radius: 13px;
      background: var(--bg);
      padding: 10px 12px;
      min-height: 44px;
    }
    label {
      display: grid;
      gap: 6px;
      color: var(--muted);
      font-size: 14px;
      font-weight: 600;
    }
    input,
    textarea,
    select {
      width: 100%;
      color: var(--ink);
      font-weight: 400;
      font-size: 16px;
    }
    textarea {
      resize: vertical;
    }
    button {
      cursor: pointer;
      background: var(--mint);
      font-size: 14px;
      font-weight: 700;
    }
    button:disabled {
      opacity: 0.55;
      cursor: default;
    }
    button:hover:enabled {
      filter: brightness(0.94);
    }
    :focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    button.primary,
    button[aria-pressed="true"] {
      background: var(--accent);
      color: var(--on-accent);
    }
    .danger,
    aside {
      color: #972d28;
      background: #ffe5dc;
    }
    footer {
      position: sticky;
      bottom: 8px;
      padding: 10px;
      justify-content: flex-end;
    }
    footer .primary {
      flex: 1;
    }
    .gallery form,
    label:has(textarea),
    .actions {
      margin-top: 16px;
    }
    .gallery label {
      margin-bottom: 12px;
    }
    .strip {
      overflow: auto;
      flex-wrap: nowrap;
      padding: 5px 0;
    }
    .strip button {
      flex: none;
    }
    aside {
      border-radius: 14px;
      position: sticky;
      bottom: 8px;
      z-index: 2;
      padding: 12px;
    }
    aside button {
      background: white;
    }
    @media (max-width: 720px) {
      main {
        grid-template-columns: 1fr;
        gap: 0;
      }
      img.leafy {
        height: 104px;
      }
    }
  `;
}

customElements.define("lr-editor", LeafRosterEditor);
