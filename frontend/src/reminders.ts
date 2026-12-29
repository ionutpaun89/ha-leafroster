import { LitElement, html, css, nothing } from "lit";
import { styles } from "./styles";
import leafy from "./assets/mascot-happy.svg";

type Settings = {
  enabled: boolean;
  targets: string[];
  days: number[];
  activities: string[];
  time: string;
  evening: boolean;
  evening_time: string;
  advance: number;
};
class Reminders extends LitElement {
  static properties = {
    hass: { attribute: false },
    ro: { type: Boolean },
    cfg: { state: true },
    busy: { state: true },
    notice: { state: true },
  };
  hass: any;
  ro = false;
  cfg?: Settings;
  targets: Record<string, string> = {};
  zone = "";
  busy = false;
  notice = "";
  failed = false;
  dirty = false;
  t(en: string, ro: string) {
    return this.ro ? ro : en;
  }
  firstUpdated() {
    void this.request("get");
  }
  async request(action: "get" | "save" | "test") {
    if (this.busy) return;
    this.busy = true;
    this.notice = "";
    this.failed = false;
    try {
      const r = await this.hass.callWS({
        type: "leafroster/reminders",
        action,
        ...(action === "get" ? {} : { settings: this.cfg }),
      });
      if (action === "test") {
        this.failed = !!r.failed.length;
        this.notice = this.failed
          ? this.t("Failed: ", "Livrare eșuată: ") + r.failed.join(", ")
          : this.t("Test sent.", "Test trimis.");
      } else {
        this.cfg = r.settings;
        this.targets = r.targets;
        this.zone = r.timezone;
        this.dirty = false;
        if (action === "save")
          this.notice = this.t("Notifications saved.", "Notificări salvate.");
      }
    } catch {
      this.failed = true;
      this.notice = this.t(
        "Could not complete the request. Check the destinations and try again.",
        "Verifică destinațiile și încearcă din nou.",
      );
    } finally {
      this.busy = false;
    }
  }
  change(patch: Partial<Settings>) {
    this.cfg = { ...this.cfg!, ...patch };
    this.notice = "";
    this.dirty = true;
  }
  toggle(
    key: "days" | "activities" | "targets",
    value: number | string,
    label: string,
  ) {
    const values = new Set<number | string>(this.cfg![key]);
    return html`<label class="choice"
      ><input
        type="checkbox"
        .checked=${values.has(value)}
        @change=${(e: Event) => {
          (e.target as HTMLInputElement).checked
            ? values.add(value)
            : values.delete(value);
          this.change({ [key]: Array.from(values) });
        }}
      />${label}</label
    >`;
  }
  render() {
    const t = this.t.bind(this),
      c = this.cfg;
    if (!c)
      return html`<p role="status">
          ${this.notice ||
          t("Loading notifications…", "Se încarcă notificările…")}
        </p>
        ${this.failed
          ? html`<button @click=${() => this.request("get")}>
              ${t("Retry", "Reîncearcă")}
            </button>`
          : nothing}`;
    const selected = [...new Set([...Object.keys(this.targets), ...c.targets])];
    const issues =
      !c.time || !c.evening_time || (c.evening && c.evening_time <= c.time)
        ? t(
            "Choose a later evening time.",
            "Alege o oră de seară după prima alertă.",
          )
        : c.targets.some((k) => !this.targets[k])
          ? t(
              "Remove unavailable destinations.",
              "Deselectează destinațiile indisponibile.",
            )
          : c.enabled &&
              (!c.targets.length || !c.activities.length || !c.days.length)
            ? t(
                "Select a destination, day and activity.",
                "Alege cel puțin o destinație, o zi și o activitate.",
              )
            : "";
    return html`<fieldset ?disabled=${this.busy}>
      <div class="intro">
        <img src=${leafy} alt="" />
        <div>
          <h2>${t("Notifications", "Notificări")}</h2>
          <small
            >${t(
              "One summary for due and overdue care. Quiet when there’s nothing to do.",
              "Un rezumat pentru azi și restanțe. Fără mesaje când nu ai nimic de făcut.",
            )}</small
          >
        </div>
      </div>
      <label class="choice"
        ><input
          type="checkbox"
          .checked=${c.enabled}
          @change=${() => this.change({ enabled: !c.enabled })}
        />${t("Enable notifications", "Activează notificările")}</label
      >
      <h3>${t("Destinations", "Destinații")}</h3>
      <div class="choices">
        ${selected.map((k) =>
          this.toggle(
            "targets",
            k,
            k === "persistent_notification.create"
              ? t("Home Assistant inbox", "Notificări persistente HA")
              : this.targets[k] || k + t(" (unavailable)", " (indisponibil)"),
          ),
        )}
      </div>
      <small
        >${t(
          "Add phones, Telegram or email in Home Assistant. Tests go to all selected destinations, even when reminders are off.",
          "Adaugă telefoane, Telegram sau email în Home Assistant. Testul ajunge la toate destinațiile bifate, chiar dacă notificările sunt oprite.",
        )}</small
      >
      <h3>${t("Schedule", "Program")} · ${this.zone}</h3>
      <div class="choices days">
        ${(this.ro
          ? ["Lu", "Ma", "Mi", "Jo", "Vi", "Sâ", "Du"]
          : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        ).map((label, i) => this.toggle("days", i, label))}
      </div>
      <div class="times">
        <label
          >${t("Daily summary", "Rezumat zilnic")}<input
            type="time"
            .value=${c.time}
            @change=${(e: any) => this.change({ time: e.target.value })}
        /></label>
        <label class="choice"
          ><input
            type="checkbox"
            .checked=${c.evening}
            @change=${() => this.change({ evening: !c.evening })}
          />${t("Evening reminder", "Reminder de seară")}</label
        >
        ${c.evening
          ? html`<label
              >${t("Remaining tasks", "Activități rămase")}<input
                type="time"
                .value=${c.evening_time}
                @change=${(e: any) =>
                  this.change({ evening_time: e.target.value })}
            /></label>`
          : nothing}
      </div>
      <h3>${t("Activities", "Activități")}</h3>
      <div class="choices">
        ${Object.entries({
          watering: t("Water", "Udare"),
          fertilizing: t("Fertilize", "Fertilizare"),
          misting: t("Mist", "Pulverizare"),
          cleaning: t("Clean leaves", "Curățare frunze"),
          repotting: t("Repot", "Replantare"),
        }).map(([k, v]) => this.toggle("activities", k, v))}
      </div>
      ${c.activities.includes("repotting")
        ? html`<label
              >${t("Repotting notice", "Alertă înainte de replantare")}
              <select
                @change=${(e: any) =>
                  this.change({ advance: Number(e.target.value) })}
              >
                ${[0, 7, 14, 30].map(
                  (n) =>
                    html`<option value=${n} .selected=${n === c.advance}>
                      ${n
                        ? n + t(" days before", " zile înainte")
                        : t("Off", "Oprită")}
                    </option>`,
                )}
              </select></label
            >
            ${c.advance
              ? html`<small
                  >${t(
                    "Only on the exact date if that weekday is selected.",
                    "Doar la data exactă, dacă ziua săptămânii este bifată.",
                  )}</small
                >`
              : nothing}`
        : nothing}
      <div class="actions">
        <button
          class="primary"
          ?disabled=${!!issues || !this.dirty}
          @click=${() => this.request("save")}
        >
          ${t("Save", "Salvează")}
        </button>
        <button
          ?disabled=${!!issues || !c.targets.length}
          @click=${() => this.request("test")}
        >
          ${t("Send test notification", "Trimite notificare de test")}
        </button>
      </div>
      <div role="status">${issues || this.notice}</div>
    </fieldset>`;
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
        margin: 18px 0;
        padding: clamp(14px, 3cqw, 28px);
        border: 1px solid var(--line);
        border-radius: 24px;
        background: var(--surface);
        min-width: 0;
      }
      .intro,
      .choices,
      .times,
      .actions,
      .choice {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .intro {
        margin-bottom: 14px;
      }
      .intro img {
        width: 64px;
      }
      h2 {
        margin: 0;
      }
      h3 {
        margin: 20px 0 10px;
        font-size: 16px;
      }
      .choices,
      .times,
      .actions {
        flex-wrap: wrap;
        margin: 10px 0;
        gap: 8px;
      }
      .choice {
        background: var(--bg);
        border-radius: 15px;
        min-height: 44px;
        padding: 8px 12px;
        width: fit-content;
        overflow-wrap: anywhere;
        cursor: pointer;
      }
      .choice:has(:checked) {
        background: var(--mint);
      }
      input[type="checkbox"] {
        width: 17px;
        height: 17px;
        flex: none;
        margin: 0;
        padding: 0;
        accent-color: var(--accent);
      }
      .days .choice {
        gap: 5px;
        padding: 6px 9px;
      }
      .times {
        align-items: flex-end;
        gap: 16px;
      }
      input[type="time"],
      select {
        display: block;
        width: auto;
        max-width: 100%;
        margin-top: 5px;
        background: var(--bg);
        border-radius: 12px;
        padding: 10px;
      }
      .actions {
        margin-top: 22px;
        border-top: 1px solid var(--line);
        padding-top: 16px;
      }
      [role="status"] {
        overflow-wrap: anywhere;
      }
    `,
  ];
}
customElements.define("lr-reminders", Reminders);
