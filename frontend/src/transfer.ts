import { version } from "../package.json";
import { LitElement, html, css, nothing } from "lit";
import { Unzip, zipSync, strToU8, strFromU8 } from "fflate";
import { styles } from "./styles";

// Only accept our stored ZIP entries. Never extract paths to the filesystem.
const limit = 128 * 1024 * 1024,
  manifestLimit = 2500000;
function unpack(bytes: Uint8Array) {
  const files = new Map<string, Uint8Array>();
  let remaining = bytes.length;
  const reader = new Unzip((file) => {
    const name = file.name;
    if (
      file.compression !== 0 ||
      files.has(name) ||
      file.size === undefined ||
      file.size > remaining ||
      (name === "leafroster.json"
        ? file.size > manifestLimit
        : !/^photos\/[a-f0-9-]{36}\.jpg$/.test(name) ||
          file.size > 3 * 1024 * 1024) ||
      files.size >= 10001
    )
      throw Error("Invalid LeafRoster ZIP");
    remaining -= file.size;
    const result = new Uint8Array(file.size);
    files.set(name, result);
    let pos = 0;
    file.ondata = (err, chunk, final) => {
      if (err) throw err;
      result.set(chunk, pos);
      pos += chunk.length;
      if (final && pos !== file.size) throw Error("Incomplete file");
    };
    file.start();
  });
  reader.push(bytes, true);
  return files;
}
function encode(data: Uint8Array) {
  let text = "";
  for (let i = 0; i < data.length; i += 16384)
    text += String.fromCharCode(...data.subarray(i, i + 16384));
  return btoa(text);
}
class Transfer extends LitElement {
  static properties = {
    hass: { attribute: false },
    ro: { type: Boolean },
    busy: {},
    message: {},
    report: { state: true },
    error: {},
  };
  hass: any;
  ro = false;
  busy = false;
  message = "";
  error = "";
  report: any = null;
  data: any;
  files = new Map<string, Uint8Array>();
  t = (en: string, ro: string) => (this.ro ? ro : en);
  call = (path: string, fields = {}) =>
    this.hass.callWS({ type: "leafroster/" + path, ...fields });
  async run(fn: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    this.error = this.message = "";
    try {
      await fn();
    } catch (e: any) {
      this.error = e.message || String(e);
      this.message = "";
    } finally {
      this.busy = false;
    }
  }
  async download(photos: boolean) {
    const { data } = await this.call("export");
    if (!photos) data.photos = [];
    const manifest = strToU8(JSON.stringify(data));
    if (manifest.length > manifestLimit)
      throw Error(
        this.t("Collection exceeds 2.5 MB", "Colecția depășește 2,5 MB"),
      );
    const entries: Record<string, Uint8Array> = { "leafroster.json": manifest };
    let total = manifest.length;
    for (const [i, p] of data.photos.entries()) {
      this.message =
        this.t("Photo", "Fotografie") +
        " " +
        (i + 1) +
        " / " +
        data.photos.length;
      const r = await this.call("export/photo", { photo_id: p.id });
      const raw = Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0));
      total += raw.length + 256;
      if (total > limit)
        throw Error(
          this.t("Archive exceeds 128 MiB", "Arhiva depășește 128 MiB"),
        );
      entries["photos/" + p.id + ".jpg"] = raw;
    }
    const bytes = photos ? zipSync(entries, { level: 0 }) : manifest;
    const url = URL.createObjectURL(
      new Blob([new Uint8Array(bytes)], {
        type: photos ? "application/zip" : "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download =
      "leafroster-" +
      new Date().toISOString().slice(0, 10) +
      (photos ? ".zip" : ".json");
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    this.message = this.t("Export ready", "Export pregătit");
  }
  replace = false;
  keep = true;
  async profiles(apply = false) {
    const t = this.t;
    try {
      const result = await this.call("profiles/import", {
        data: this.data,
        replace: this.replace,
        keep: this.keep,
        ...(apply ? { confirmation: this.report.token } : {}),
      });
      if (apply) {
        this.message =
          t("Profiles added", "Profiluri adăugate") +
          " · " +
          result.added +
          " / " +
          t("Plants updated", "Plante actualizate") +
          " · " +
          result.updated;
        this.report = null;
        this.dispatchEvent(new CustomEvent("changed"));
      } else this.report = result;
    } catch (e: any) {
      this.report = null;
      const errors: Record<string, string> = {
        unknown_plant: t(
          "A plant is missing or archived. Check the collection.",
          "O plantă lipsește sau este arhivată. Verifică lista.",
        ),
        stale_preview: t(
          "Schedules changed. Select the file again.",
          "Programul s-a schimbat. Alege din nou fișierul.",
        ),
        profile_conflict: t(
          "A profile was edited locally. Import cancelled.",
          "Un profil a fost modificat local. Import anulat.",
        ),
      };
      throw Error(
        errors[e.code] ||
          e.message ||
          t("Invalid profile file", "Fișier de profiluri invalid"),
      );
    }
  }
  describe(rule: any) {
    if (!rule?.enabled) return this.t("Off", "Oprit");
    if (rule.intervals)
      return rule.intervals.every((n: number) => n === rule.intervals[0])
        ? rule.intervals[0] + " " + this.t("days", "zile")
        : rule.intervals.map((n: number) => n || "–").join(" · ");
    if (rule.interval_months)
      return (
        rule.interval_months +
        " " +
        this.t("months", "luni") +
        " (" +
        rule.allowed_months.join(", ") +
        ")"
      );
    return rule.next_date || "—";
  }
  profilePreview() {
    const t = this.t,
      r = this.report;
    const rows = r.changes.flatMap((c: any) => c.rows);
    const label: Record<string, string> = {
      watering: t("Water", "Udare"),
      misting: t("Mist", "Pulverizare"),
      fertilizing: t("Fertilize", "Fertilizare"),
      cleaning: t("Clean leaves", "Curățare frunze"),
      repotting: t("Repot", "Replantare"),
    };
    return html`<section class="plan">
      <h3>${t("Care profiles", "Profiluri de îngrijire")}</h3>
      <p>
        ${t(
          "Only schedules change. Photos, rooms and history are kept.",
          "Se modifică doar programele. Fotografiile, camerele și istoricul se păstrează.",
        )}
      </p>
      <label
        ><input
          type="checkbox"
          .checked=${this.replace}
          @change=${(e: any) => {
            this.replace = e.target.checked;
            void this.run(() => this.profiles());
          }}
        />${t(
          "Replace individual rules covered by the profiles",
          "Înlocuiește regulile individuale incluse în profiluri",
        )}</label
      >
      <label
        ><input
          type="checkbox"
          .checked=${this.keep}
          @change=${(e: any) => {
            this.keep = e.target.checked;
            void this.run(() => this.profiles());
          }}
        />${t(
          "Keep the next date for active rules, even during a seasonal pause",
          "Păstrează următoarea dată pentru regulile active, inclusiv în pauza sezonieră",
        )}</label
      >
      <h3>
        ${r.added} ${t("new profiles", "profiluri noi")} · ${r.updated}
        ${t("plants to update", "plante de actualizat")}
      </h3>
      <p>
        ${t("Rules changed", "Reguli modificate")} · ${rows.length} /
        ${t("Dates changed", "Date modificate")} ·
        ${rows.filter((row: any) => row.prior !== row.next).length}
      </p>
      ${!this.replace && r.changes.some((c: any) => c.retained.length)
        ? html`<p>
            ${t(
              "Individual rules still take priority. Select Replace above to use profile schedules.",
              "Regulile individuale au prioritate. Bifează Înlocuiește pentru a folosi programele profilurilor.",
            )}
          </p>`
        : nothing}
      <small
        >${t(
          "Before → after. Intervals in days from Jan to Dec. A dash means paused. Repotting lists allowed month numbers.",
          "Înainte → după. Intervale în zile din ianuarie până în decembrie. Linia indică pauză. La replantare apar numerele lunilor permise.",
        )}</small
      >
      ${r.changes.map(
        (c: any) =>
          html`<details>
            <summary>
              ${c.name} · ${c.previous ? c.previous + " → " : ""}${c.profile}
              (${c.rows.length})
            </summary>
            ${c.retained.length
              ? html`<small
                  >${t("Individual", "Individuale")} ·
                  ${c.retained.map((a: string) => label[a]).join(", ")}</small
                >`
              : nothing}
            ${c.rows.map(
              (row: any) =>
                html`<div class="change">
                  <strong>${label[row.activity]}</strong> · ${row.prior || "—"}
                  → ${row.next || "—"}
                  <div>
                    ${this.describe(row.before)} → ${this.describe(row.after)}
                  </div>
                  ${row.blocked
                    ? t("Blocked by room", "Oprită în cameră")
                    : nothing}
                </div>`,
            )}
          </details>`,
      )}
      <button
        class="primary"
        ?disabled=${!r.added && !r.updated}
        @click=${() => this.run(() => this.profiles(true))}
      >
        ${t("Apply profiles", "Aplică profilurile")}
      </button>
      <button
        @click=${() => {
          this.report = null;
        }}
      >
        ${t("Cancel", "Anulează")}
      </button>
    </section>`;
  }
  async preview(file: File) {
    this.report = null;
    this.files.clear();
    const zip = file.name.toLowerCase().endsWith(".zip");
    if (file.size > (zip ? limit : manifestLimit))
      throw Error(this.t("File too large", "Fișier prea mare"));
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (zip) this.files = unpack(bytes);
    const manifest = zip ? this.files.get("leafroster.json") : bytes;
    if (!manifest) throw Error("Missing leafroster.json");
    const data = JSON.parse(strFromU8(manifest));
    if (!zip && data?.kind === "leafroster.profiles") {
      this.data = data;
      this.replace = false;
      this.keep = true;
      return this.profiles();
    }
    if (
      !Array.isArray(data.photos) ||
      data.photos.some(
        (p: any) => !this.files.has("photos/" + p.id + ".jpg"),
      ) ||
      this.files.size !== (zip ? 1 : 0) + data.photos.length
    )
      throw Error(this.t("Photo index mismatch", "Index foto incorect"));
    this.data = data;
    this.report = await this.call("import/preview", { data });
  }
  async apply() {
    const result = await this.call("import/apply", { data: this.data });
    this.dispatchEvent(new CustomEvent("changed"));
    let i = 0;
    for (const photo of this.data.photos) {
      this.message =
        this.t("Photo", "Fotografie") +
        " " +
        ++i +
        " / " +
        this.data.photos.length;
      await this.call("import/photo", {
        photo_id: photo.id,
        data: encode(this.files.get("photos/" + photo.id + ".jpg")!),
      });
    }
    this.message =
      this.t("Import complete", "Import finalizat") +
      " · " +
      this.summary(result);
    this.report = null;
    this.files.clear();
    this.dispatchEvent(new CustomEvent("changed"));
  }
  summary(r: any) {
    return (
      this.t("New plants", "Plante noi") +
      ": " +
      r.added +
      " · " +
      this.t("Skipped", "Omise") +
      ": " +
      r.skipped
    );
  }
  render() {
    const t = this.t;
    return html`<h1>${t("Settings", "Setări")}</h1>
      <p>LeafRoster · ${version}</p>
      <fieldset ?disabled=${this.busy}>
        <h2>Export</h2>
        <p>
          ${t(
            "Save the collection locally. Keep this file private.",
            "Salvează colecția local. Păstrează fișierul privat.",
          )}
        </p>
        <button @click=${() => this.run(() => this.download(false))}>
          JSON · ${t("Without photos", "Fără fotografii")}
        </button>
        <button @click=${() => this.run(() => this.download(true))}>
          ZIP · ${t("With photos", "Cu fotografii")}
        </button>
        <h2>Import</h2>
        <p>
          ${t(
            "Choose a LeafRoster backup or profile plan. JSON up to 2.5 MB or ZIP up to 128 MiB. Photos transfer after the records. Retry the same file if interrupted.",
            "Alege o copie LeafRoster sau un plan de profiluri. JSON până la 2,5 MB sau ZIP până la 128 MiB. Fotografiile se transferă după date. Reia cu același fișier dacă transferul se întrerupe.",
          )}
        </p>
        <input
          type="file"
          accept=".json,.zip"
          @change=${(e: any) => {
            const file = e.target.files[0];
            e.target.value = "";
            if (file) void this.run(() => this.preview(file));
          }}
        />
        ${this.report
          ? this.report.changes
            ? this.profilePreview()
            : html`<h3>${this.summary(this.report)}</h3>
                <p>${this.data.photos.length} ${t("photos", "fotografii")}</p>
                ${this.report.warnings.map((w: string) => html`<p>${w}</p>`)}
                <button
                  class="primary"
                  @click=${() => this.run(() => this.apply())}
                >
                  ${t("Confirm import", "Confirmă importul")}</button
                ><button
                  @click=${() => {
                    this.report = null;
                    this.files.clear();
                  }}
                >
                  ${t("Cancel", "Anulează")}
                </button>`
          : nothing}
      </fieldset>
      <p role="status">${this.message}</p>
      ${this.error ? html`<p role="alert">${this.error}</p>` : nothing}`;
  }
  static styles = [
    styles,
    css`
      :host {
        height: auto;
        overflow: visible;
        color: inherit;
        background: inherit;
        --bg: inherit;
        --surface: inherit;
        --ink: inherit;
        --accent: inherit;
        --mint: inherit;
        --on-accent: inherit;
        --muted: inherit;
        --line: inherit;
      }
      .plan label {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 0;
      }
      .plan input {
        flex: none;
        width: 18px;
        height: 18px;
        accent-color: var(--accent);
      }
      .plan details {
        border-bottom: 1px solid var(--line);
        overflow-wrap: anywhere;
      }
      .plan summary {
        cursor: pointer;
        padding: 14px 0;
        font-weight: 600;
      }
      .plan .change {
        padding: 10px 12px;
        background: var(--bg);
        border-radius: 12px;
        margin: 6px 0;
        font-size: 14px;
      }
      .plan .change div {
        color: var(--muted);
        margin-top: 5px;
      }
      fieldset {
        min-width: 0;
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 20px;
        padding: 20px;
      }
      button {
        background: var(--mint);
        margin: 10px 0;
      }
      input {
        max-width: 100%;
      }
    `,
  ];
}
customElements.define("lr-transfer", Transfer);
