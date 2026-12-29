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
      <p>LeafRoster · 1.1.0</p>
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
            "Choose a LeafRoster file. JSON up to 2.5 MB or ZIP up to 128 MiB. Photos transfer after the records. Retry the same file if interrupted.",
            "Alege un fișier LeafRoster. JSON până la 2,5 MB sau ZIP până la 128 MiB. Fotografiile se transferă după date. Reia cu același fișier dacă transferul se întrerupe.",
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
          ? html`<h3>${this.summary(this.report)}</h3>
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
