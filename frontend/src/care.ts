import { LitElement, html, css, nothing } from "lit";
import { styles } from "./styles";
import happy from "./assets/mascot-happy.svg";
import sleepy from "./assets/mascot-sleepy.svg";
import celebrate from "./assets/mascot-celebrate.svg";
import concerned from "./assets/mascot-concerned.svg";

const recurring = ["watering", "fertilizing", "misting", "cleaning"];
const labels: Record<string, string[]> = {
  watering: ["Water", "Udare"],
  fertilizing: ["Fertilize", "Fertilizare"],
  misting: ["Mist", "Pulverizare"],
  cleaning: ["Clean leaves", "Curățare frunze"],
  repotting: ["Repot", "Schimbare ghiveci"],
  unconfigured: ["Needs setup", "De configurat"],
  inactive_season: ["Off season", "Sezon inactiv"],
  disabled: ["Disabled", "Dezactivat"],
  suppressed: ["Blocked by room", "Oprită în cameră"],
  due_today: ["Today", "Astăzi"],
  upcoming: ["Upcoming", "În curând"],
  overdue: ["Overdue", "Restantă"],
  complete: ["Done", "Efectuat"],
  skip: ["Skip", "Omite"],
  postpone: ["Postpone", "Amână"],
  today: ["Today", "Astăzi"],
  profiles: ["Profiles", "Profiluri"],
  history: ["History", "Istoric"],
  calendar: ["Calendar", "Calendar"],
  projected: ["Projected", "Estimare"],
  due: ["Due now", "Scadente"],
  all: ["All", "Toate"],
};
class Care extends LitElement {
  static properties = {
    hass: { attribute: false },
    ro: { type: Boolean },
    covers: { attribute: false },
    initial: {},
    rooms: { attribute: false },
    month: { state: true },
    day: { state: true },
    filters: { state: true },
    groupBy: { state: true },
    selection: { state: true },
    data: { state: true },
    pid: {},
    tab: {},
    busy: {},
    error: {},
    draft: { state: true },
    offset: {},
    action: { state: true },
  };
  hass: any;
  ro = false;
  covers = new Map();
  initial = "";
  rooms: any[] = [];
  month = "";
  day = "";
  filters: Record<string, string> = {};
  groupBy = "room";
  selection = new Set<string>();
  pid = "";
  tab = "today";
  data: any;
  busy = false;
  error = "";
  draft: any = null;
  offset = 0;
  action: any = null;
  t = (en: string, ro: string) => (this.ro ? ro : en);
  label = (k: string) => labels[k]?.[this.ro ? 1 : 0] || k;
  timer: any;
  connectedCallback() {
    super.connectedCallback();
    try {
      if (localStorage.getItem("leafroster.today.groupBy") === "activity")
        this.groupBy = "activity";
    } catch {
      /* Storage may be disabled in embedded browsers. */
    }
    this.pid = this.initial || "";
    void this.load();
    this.timer = setInterval(() => {
      if (
        !document.hidden &&
        !this.busy &&
        !this.draft &&
        !this.action &&
        !this.selection.size
      )
        void this.load(null, this.offset);
    }, 60000);
  }
  disconnectedCallback() {
    clearInterval(this.timer);
    super.disconnectedCallback();
  }
  async load(payload?: any, offset = 0) {
    if (this.busy) return;
    this.busy = true;
    this.error = "";
    try {
      if (!payload && (this.draft || this.action)) {
        if (
          !confirm(
            this.t(
              "Discard edits and reload?",
              "Renunți la modificări și reîncarci?",
            ),
          )
        )
          return;
        this.draft = this.action = null;
      }
      const requestId = () =>
        crypto.randomUUID?.() ??
        "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const n = crypto.getRandomValues(new Uint8Array(1))[0] & 15;
          return (c === "x" ? n : (n & 3) | 8).toString(16);
        });
      const command = {
        type: "leafroster/care/apply",
        expected_revision: this.data?.revision,
        ...payload,
      };
      if (
        payload &&
        (["configure", "profile_save", "postpone"].includes(payload.action) ||
          payload.items)
      ) {
        const preview = await this.hass.callWS({
          ...command,
          request_id: requestId(),
          preview: true,
        });
        const changes = preview.tasks.flatMap((q: any, i: number) => {
          const old = this.data.tasks[i];
          if (
            !old ||
            old.plant_id !== q.plant_id ||
            old.activity !== q.activity
          )
            return [];
          const text = (x: any) =>
            x.projections.join(" → ") || this.label(x.status);
          return text(q) === text(old)
            ? []
            : [
                this.name(q.plant_id) +
                  " · " +
                  this.label(q.activity) +
                  "\n" +
                  text(old) +
                  " ⇒ " +
                  text(q),
              ];
        });
        if (
          (changes.length || payload.items) &&
          !confirm(
            (payload.items ? this.label(payload.action) + " · " : "") +
              this.t("Apply changes?", "Aplici modificările?") +
              " (" +
              (payload.items?.length ?? changes.length) +
              ")\n" +
              changes.slice(0, 8).join("\n") +
              (changes.length > 8 ? "\n…" : ""),
          )
        )
          return;
      }
      const r = await this.hass.callWS(
        payload
          ? {
              type: "leafroster/care/apply",
              expected_revision: this.data.revision,
              request_id: requestId(),
              ...payload,
            }
          : {
              type: "leafroster/care/list",
              offset,
              ...(this.tab === "history" ? this.historyParams() : {}),
            },
      );
      this.data = r;
      this.selection = new Set();
      this.offset = offset;
      if (payload) this.draft = this.action = null;
      if (this.tab === "calendar") {
        this.month ||= r.today.slice(0, 7);
        const calendar = await this.hass.callWS({
          type: "leafroster/calendar/list",
          month: this.month,
        });
        this.data = { ...r, occurrences: calendar.occurrences };
      }
    } catch (e: any) {
      if (this.tab === "calendar" && this.data)
        this.data = { ...this.data, occurrences: null };
      if (this.tab === "history" && this.data)
        this.data = { ...this.data, history: [], more: false };
      this.dispatchEvent(new CustomEvent("top"));
      this.error =
        e.code === "conflict"
          ? this.t(
              "Data changed. Refresh and retry.",
              "Date modificate. Reîncarcă și încearcă din nou.",
            )
          : e.code === "invalid_care"
            ? this.t(
                "Check the schedule, date and activity. A postponement must reach at least today.",
                "Verifică programul, data și activitatea. Amânarea trebuie să ajungă cel puțin până azi.",
              )
            : e.message || String(e);
    } finally {
      this.busy = false;
    }
  }
  get plant() {
    return this.data.plants.find((p: any) => p.id === this.pid);
  }
  get active() {
    return this.data.plants.filter((p: any) => !p.archived_at);
  }
  get tasks() {
    return this.data.tasks.filter((q: any) => q.plant_id === this.pid);
  }
  name(id: string) {
    const p = this.plantById.get(id);
    return [p?.name, p?.common_name].filter(Boolean).join(" · ");
  }
  open(id = "") {
    this.selection = new Set();
    this.pid = id;
    this.draft = this.action = null;
    this.error = "";
    this.dispatchEvent(new CustomEvent("top"));
  }
  profilePicker() {
    const p = this.plant,
      t = this.t;
    return html`<label
      >${t("Care profile", "Profil de îngrijire")}<select
        @change=${(e: any) => {
          const v = e.target.value;
          e.target.value = p.profile_id || "";
          if (
            confirm(
              t(
                "Update inherited schedules and keep individual rules?",
                "Actualizezi programele moștenite și păstrezi regulile individuale?",
              ),
            )
          )
            void this.load({
              action: "configure",
              plant_id: p.id,
              profile_id: v || null,
            });
        }}
      >
        <option value="">${t("Independent", "Independent")}</option>
        ${this.data.profiles.map(
          (x: any) =>
            html`<option value=${x.id} .selected=${x.id === p.profile_id}>
              ${x.name}
            </option>`,
        )}
      </select></label
    >`;
  }
  repotFields(r: any, profile: boolean) {
    const t = this.t,
      mode = !r?.enabled ? "off" : r.interval_months ? "repeat" : "fixed";
    const n = r?.interval_months || 12,
      years = n % 12 === 0;
    const dates = this.plant?.states?.repotting;
    const canSeed =
      !profile &&
      !dates?.last_completed_date &&
      !dates?.last_skip_effective_date;
    const inherited =
      !!this.plant?.profile_id && !this.plant?.overrides.repotting;
    const sync = (e: any) => {
      const f = e.target.form.elements;
      const inherit = !!f.inherit?.checked;
      const repeat = inherit
        ? !!this.data.profiles.find((x: any) => x.id === this.plant.profile_id)
            ?.rules.repotting?.enabled
        : f.repotMode.value === "repeat";
      f.repotMode.disabled = inherit;
      for (const [el, show] of [
        [f.cycle, repeat && !inherit],
        [f.fixed, f.repotMode.value === "fixed" && !inherit],
        [f.seed, repeat],
      ] as any) {
        if (el) {
          el.hidden = !show;
          el.disabled = !show;
        }
      }
    };
    return html`<section>
      <h3>${this.label("repotting")}</h3>
      ${!profile && this.plant.profile_id
        ? html`<label
            ><input
              type="checkbox"
              name="inherit"
              .checked=${inherited}
              @change=${sync}
            />
            ${t("Use profile rule", "Folosește regula profilului")}</label
          >`
        : nothing}
      <label
        >${t("Schedule type", "Tip de program")}
        <select name="repotMode" ?disabled=${inherited} @change=${sync}>
          <option value="off" .selected=${mode === "off"}>
            ${t("Disabled", "Dezactivat")}
          </option>
          <option value="repeat" .selected=${mode === "repeat"}>
            ${t("Recurring", "Recurent")}
          </option>
          ${profile
            ? nothing
            : html`<option value="fixed" .selected=${mode === "fixed"}>
                ${t("Fixed date", "Dată fixă")}
              </option>`}
        </select></label
      >
      ${profile
        ? nothing
        : html`<fieldset
            name="fixed"
            ?hidden=${mode !== "fixed" || inherited}
            ?disabled=${mode !== "fixed" || inherited}
          >
            <label
              >${t("Next date", "Următoarea dată")}<input
                type="date"
                name="next"
                .value=${r?.next_date || ""}
            /></label>
          </fieldset>`}
      <fieldset
        name="cycle"
        ?hidden=${mode !== "repeat" || inherited}
        ?disabled=${mode !== "repeat" || inherited}
      >
        <div class="actions">
          ${[6, 12, 24, 36].map(
            (v, i) =>
              html`<button
                type="button"
                class="mint"
                @click=${(e: any) => {
                  const f = e.target.form.elements;
                  f.period.value = v === 6 ? 6 : v / 12;
                  f.unit.value = v === 6 ? "1" : "12";
                  f.period.max = v === 6 ? "1200" : "100";
                }}
              >
                ${this.ro
                  ? ["6 luni", "1 an", "2 ani", "3 ani"][i]
                  : ["6 months", "1 year", "2 years", "3 years"][i]}
              </button>`,
          )}
        </div>
        <div class="actions">
          <label
            >${t("Every", "La fiecare")}<input
              name="period"
              required
              min="1"
              max=${years ? 100 : 1200}
              type="number"
              .value=${String(years ? n / 12 : n)}
          /></label>
          <label
            >${t("Unit", "Unitate")}<select
              name="unit"
              @change=${(e: any) =>
                (e.target.form.elements.period.max =
                  1200 / Number(e.target.value))}
            >
              <option value="1" .selected=${!years}>
                ${t("Months", "Luni")}
              </option>
              <option value="12" .selected=${years}>
                ${t("Years", "Ani")}
              </option>
            </select></label
          >
        </div>
        <strong>${t("Allowed months", "Luni permise")}</strong>
        <div class="months">
          ${Array.from(
            { length: 12 },
            (_, i) =>
              html`<label
                ><input
                  type="checkbox"
                  name="allowed"
                  value=${i + 1}
                  .checked=${r?.allowed_months?.includes(i + 1) ?? true}
                />${this.monthLabel(i + 1)}</label
              >`,
          )}
        </div>
        <p>
          ${t(
            "Outside these months, repotting moves to the first day of the next allowed month.",
            "Dacă data cade în afara perioadei, replantarea se mută în prima zi a următoarei luni permise.",
          )}
        </p>
      </fieldset>
      ${canSeed
        ? html`<fieldset
            name="seed"
            ?hidden=${mode !== "repeat"}
            ?disabled=${mode !== "repeat"}
          >
            <label
              >${t("First due date", "Prima dată programată")}<input
                type="date"
                name="first"
                .value=${dates?.first_due_date || r?.next_date || ""}
            /></label>
          </fieldset>`
        : nothing}
    </section>`;
  }
  monthLabel(m: number) {
    return new Date(2026, m - 1, 1).toLocaleString(this.ro ? "ro" : "en", {
      month: "short",
    });
  }
  ruleFields(a: string, r: any) {
    const t = this.t;
    return html`<section>
      <h3>${this.label(a)}</h3>
      <label
        ><input type="checkbox" name=${a} .checked=${!!r?.enabled} /> ${t(
          "Enabled",
          "Activ",
        )}</label
      >
      <p>
        ${t(
          "Days between tasks by month · 0 pauses the month",
          "Interval în zile pe lună · 0 dezactivează luna",
        )}
      </p>
      <div class="months">
        ${Array.from(
          { length: 12 },
          (_, i) =>
            html`<label
              >${new Date(2026, i, 1).toLocaleString(this.ro ? "ro" : "en", {
                month: "short",
              })}<input
                required
                type="number"
                name=${a + i}
                min="0"
                max="730"
                .value=${String(r?.intervals?.[i] ?? 0)}
            /></label>`,
        )}
      </div>
      <button
        type="button"
        @click=${(e: any) => {
          const f = e.target.form;
          for (let i = 1; i < 12; i++)
            f.elements[a + i].value = f.elements[a + 0].value;
        }}
      >
        ${t("Copy January to all months", "Copiază ianuarie în toate lunile")}
      </button>
    </section>`;
  }
  form() {
    const d = this.draft,
      t = this.t,
      p = this.plant;
    const submit = (e: any) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const mode = f.get("repotMode");
      const months = f.getAll("allowed").map(Number);
      if (mode === "repeat" && !months.length) {
        this.error = t(
          "Select at least one month",
          "Selectează cel puțin o lună",
        );
        this.dispatchEvent(new CustomEvent("top"));
        return;
      }
      const repot =
        mode === "fixed"
          ? { enabled: true, next_date: f.get("next") || null }
          : mode === "repeat"
            ? {
                enabled: true,
                interval_months:
                  Number(f.get("period")) * Number(f.get("unit")),
                allowed_months: months,
              }
            : d.activity
              ? { enabled: false, next_date: null }
              : null;
      const rule = (a: string) => ({
        enabled: f.has(a),
        intervals: Array.from({ length: 12 }, (_, i) => Number(f.get(a + i))),
      });
      if (d.activity) {
        const payload: any = {
          action: "configure",
          plant_id: this.pid,
          activity: d.activity,
        };
        if (f.has("first")) payload.first_due_date = f.get("first") || null;
        if (!f.has("inherit"))
          payload.rule = d.activity === "repotting" ? repot : rule(d.activity);
        else payload.rule = null;
        void this.load(payload);
      } else {
        const rules: any = Object.fromEntries(
          recurring.map((a) => [a, rule(a)]),
        );
        if (repot) rules.repotting = repot;
        void this.load({
          action: "profile_save",
          profile_id: d.id || null,
          name: f.get("name"),
          rules,
        });
      }
    };
    return html`<form @submit=${submit}>
      ${d.activity
        ? html`
            <h2>${this.name(p.id)}</h2>
            ${d.activity === "repotting"
              ? this.repotFields(d.rule, false)
              : html` ${p.profile_id
                    ? html`<label
                        ><input
                          type="checkbox"
                          name="inherit"
                          .checked=${!p.overrides[d.activity]}
                          @change=${(e: any) => {
                            e.target.form.querySelector("fieldset").disabled =
                              e.target.checked;
                          }}
                        />
                        ${t(
                          "Use profile rule",
                          "Folosește regula profilului",
                        )}</label
                      >`
                    : nothing}
                  <fieldset
                    ?disabled=${!!p.profile_id && !p.overrides[d.activity]}
                  >
                    ${this.ruleFields(d.activity, d.rule)}
                  </fieldset>
                  ${!d.last_completed_date &&
                  !p.states[d.activity]?.last_skip_effective_date
                    ? html`<label
                        >${t("First due date", "Prima dată programată")}<input
                          type="date"
                          name="first"
                          .value=${d.first_due_date || ""}
                      /></label>`
                    : nothing}`}
          `
        : html`<label
              >${t("Profile name", "Nume profil")}<input
                name="name"
                required
                maxlength="255"
                .value=${d.name || ""}
            /></label>
            <p>
              ${t("Plants using this profile", "Plante cu acest profil")}:
              ${this.data.plants
                .filter((x: any) => d.id && x.profile_id === d.id)
                .map((x: any) => x.name)
                .join(", ") || "—"}
            </p>
            ${recurring.map((a) =>
              this.ruleFields(a, d.rules[a]),
            )}${this.repotFields(d.rules.repotting, true)}`}
      <div class="actions">
        <button type="button" @click=${() => (this.draft = null)}>
          ${t("Cancel", "Anulează")}</button
        ><button class="primary">${t("Save", "Salvează")}</button>
      </div>
    </form>`;
  }
  task(q: any) {
    const t = this.t,
      a = q.activity,
      p = this.plantById.get(q.plant_id);
    const usable = ["due_today", "overdue", "upcoming"].includes(q.status);
    const selected = this.action === q;
    return html`<section class="task">
      <div class="row">
        ${!this.pid && usable
          ? html`<input
              type="checkbox"
              aria-label=${t("Select", "Selectează") +
              " " +
              this.name(p.id) +
              " · " +
              this.label(a)}
              .checked=${this.selection.has(this.key(q))}
              @change=${(e: any) => {
                const checked = new Set(this.selection);
                if (e.target.checked) checked.add(this.key(q));
                else checked.delete(this.key(q));
                this.selection = checked;
                this.action = null;
              }}
            />`
          : nothing}
        <div class="task-title">
          ${!this.pid
            ? html`<button class="link" @click=${() => this.open(p.id)}>
                ${this.covers.has(p.id)
                  ? html`<img
                      width="46"
                      height="46"
                      src=${this.covers.get(p.id)}
                      alt=""
                    />`
                  : nothing}${this.name(p.id)}
              </button>`
            : nothing}
          <strong
            >${!this.pid && this.groupBy === "activity"
              ? p.room ||
                (p.area_id
                  ? t("Missing area", "Zonă inexistentă")
                  : t("Unassigned", "Fără zonă"))
              : this.label(a)}</strong
          >
          ·
          <span class=${q.status}>${this.label(q.status)}</span> ${q.due_date ||
          ""}
        </div>
        ${this.pid
          ? html`<button
              @click=${() => {
                this.action = null;
                this.draft = q;
              }}
            >
              ${t("Schedule", "Program")}
            </button>`
          : nothing}
      </div>
      ${this.pid
        ? html`<p>
              ${p.overrides[a]
                ? t("Individual", "Individual")
                : q.rule
                  ? t("Inherited", "Moștenit")
                  : "—"}
              · ${t("Last done", "Ultima efectuare")}:
              ${q.last_completed_date || "—"}
            </p>
            ${q.rule?.interval_months
              ? html`<p>
                  ${t("Every", "La fiecare")} ${q.rule.interval_months}
                  ${t("months", "luni")} ·
                  ${q.rule.allowed_months
                    .map((m: number) => this.monthLabel(m))
                    .join(", ")}
                </p>`
              : nothing}
            ${q.projections.length > 1
              ? html`<p>
                  ${t("Projected", "Estimări")}:
                  ${q.projections.slice(1).join(" · ")}
                </p>`
              : nothing}`
        : nothing}
      ${usable ||
      (q.status === "unconfigured" &&
        (q.rule?.intervals?.[Number(this.data.today.slice(5, 7)) - 1] ||
          q.rule?.allowed_months?.includes(
            Number(this.data.today.slice(5, 7)),
          )))
        ? html` ${selected
            ? html`<form
                @submit=${(e: any) => {
                  e.preventDefault();
                  const f = new FormData(e.target),
                    action = e.submitter?.value;
                  if (!action) return;
                  if (
                    action === "skip" &&
                    !confirm(
                      t("Skip this occurrence?", "Omiți această activitate?"),
                    )
                  )
                    return;
                  void this.load({
                    action,
                    plant_id: p.id,
                    activity: a,
                    ...(action === "complete"
                      ? { effective_date: f.get("date") }
                      : action === "postpone"
                        ? { days: Number(f.get("days")) }
                        : {}),
                  });
                }}
              >
                <div class="actions">
                  <input
                    required
                    type="date"
                    name="date"
                    max=${this.data.today}
                    .value=${this.data.today}
                    aria-label=${t("Completion date", "Data efectuării")}
                  /><button class="primary" value="complete">
                    ${this.label("complete")}
                  </button>
                </div>
                ${usable
                  ? html`<div class="actions">
                      <label
                        >${t("Days from due date", "Zile de la scadență")}<input
                          name="days"
                          type="number"
                          min="1"
                          max="730"
                          value="2" /></label
                      ><button value="postpone">
                        ${this.label("postpone")}</button
                      ><button value="skip">${this.label("skip")}</button>
                    </div>`
                  : nothing}
                <button type="button" @click=${() => (this.action = null)}>
                  ${t("Cancel", "Anulează")}
                </button>
              </form>`
            : this.selection.size
              ? nothing
              : html`<button class="mint" @click=${() => (this.action = q)}>
                  ${t("Log care", "Înregistrează îngrijirea")}
                </button>`}`
        : nothing}
    </section>`;
  }
  private plantById = new Map<string, any>();
  private key(q: any) {
    return q.plant_id + ":" + q.activity;
  }
  private setFilter(field: string, value: string) {
    this.action = null;
    this.selection = new Set();
    this.filters = { ...this.filters, [field]: value };
    if (this.tab === "history") void this.load();
  }
  private historyParams() {
    return Object.fromEntries(
      Object.entries(this.filters)
        .filter(([, v]) => v)
        .map(([k, v]) => ["history_" + k, v]),
    );
  }
  private matchesFilter(q: any, ignoreActivity = false) {
    const { plant_id, activity, area_id } = this.filters;
    return (
      (!plant_id || q.plant_id === plant_id) &&
      (ignoreActivity || !activity || q.activity === activity) &&
      (!area_id ||
        (this.plantById.get(q.plant_id)?.area_id || "_none") === area_id)
    );
  }
  private filterBar() {
    const t = this.t,
      f = this.filters,
      history = this.tab === "history";
    const select = (
      key: string,
      label: string,
      entries: string[][],
      all = t("All", "Toate"),
    ) =>
      html`<label
        >${label}
        <select
          name=${key}
          @change=${(e: any) => this.setFilter(key, e.target.value)}
        >
          ${[["", all], ...entries].map(
            ([value, name]) =>
              html`<option value=${value} .selected=${value === (f[key] || "")}>
                ${name}
              </option>`,
          )}
        </select></label
      >`;
    const areas = new Map<string, string>(
      this.rooms.map((r) => [r.area_id, r.name]),
    );
    for (const p of this.data.plants)
      if (p.area_id && !areas.has(p.area_id))
        areas.set(p.area_id, p.room || t("Missing area", "Zonă inexistentă"));
    if (!history) areas.set("_none", t("Unassigned", "Fără zonă"));
    return html`<div class="filters">
      ${select("area_id", t("Room", "Cameră"), [...areas])}
      ${select(
        "activity",
        t("Activity", "Activitate"),
        [...recurring, "repotting"].map((a) => [a, this.label(a)]),
      )}
      ${select(
        "plant_id",
        t("Plant", "Plantă"),
        (history ? this.data.plants : this.active).map((p: any) => [
          p.id,
          this.name(p.id),
        ]),
      )}
      ${history
        ? html`<label
            >${t("Date", "Data")}<input
              type="date"
              name="date"
              .value=${f.date || ""}
              @change=${(e: any) => this.setFilter("date", e.target.value)}
          /></label>`
        : this.tab === "today"
          ? select(
              "status",
              t("Status", "Stare"),
              [
                "due_today",
                "overdue",
                "upcoming",
                "unconfigured",
                "disabled",
                "inactive_season",
                "suppressed",
                "all",
              ].map((k) => [k, this.label(k)]),
              this.label("due"),
            )
          : nothing}
    </div>`;
  }

  private bulk(tasks: any[]) {
    const t = this.t,
      selected = tasks.filter((q) => this.selection.has(this.key(q)));
    if (!tasks.length) return nothing;
    const all = selected.length === tasks.length;
    const submit = (e: SubmitEvent) => {
      e.preventDefault();
      const action = (e.submitter as HTMLButtonElement)?.value;
      if (!action || !selected.length || selected.length > 250) return;
      const form = new FormData(e.target as HTMLFormElement);
      void this.load({
        action,
        items: selected.map(({ plant_id, activity }) => ({
          plant_id,
          activity,
        })),
        ...(action === "postpone"
          ? { days: Number(form.get("days")) }
          : action === "complete"
            ? { effective_date: form.get("date") }
            : {}),
      });
    };
    return html`<div class="selection">
      <div class="actions">
        <button
          class="mint"
          @click=${() => {
            this.selection = all
              ? new Set()
              : new Set(tasks.map((q) => this.key(q)));
            this.action = null;
          }}
        >
          ${all
            ? t("Clear selection", "Anulează selecția")
            : t("Select all eligible", "Selectează toate eligibile")}
          (${tasks.length})
        </button>
        <strong>${selected.length} ${t("selected", "selectate")}</strong>
        ${selected.length && !all
          ? html`<button @click=${() => (this.selection = new Set())}>
              ${t("Clear", "Deselectează")}
            </button>`
          : nothing}
      </div>
      ${selected.length > 250
        ? html`<p role="alert">
            ${t(
              "Select at most 250 tasks.",
              "Selectează cel mult 250 de activități.",
            )}
          </p>`
        : selected.length
          ? html`<form class="actions" @submit=${submit}>
              <label
                >${t("Completion date", "Data efectuării")}<input
                  name="date"
                  type="date"
                  required
                  .value=${this.data.today}
                  max=${this.data.today}
              /></label>
              <button class="primary" value="complete">
                ${this.label("complete")}
              </button>
              <label
                >${t("Days from due date", "Zile de la scadență")}<input
                  type="number"
                  name="days"
                  value="2"
                  min="1"
                  max="730"
                  required
              /></label>
              <button class="mint" value="postpone">
                ${this.label("postpone")}
              </button>
              <button value="skip">${this.label("skip")}</button>
            </form>`
          : nothing}
    </div>`;
  }
  private todayList(available: any[], due: any[]) {
    const t = this.t;
    const status = this.filters.status;
    const candidates = (
      status
        ? available.filter((q) => status === "all" || q.status === status)
        : due
    ).filter((q) => this.matchesFilter(q, true));
    const filtered = candidates.filter(
      (q) => !this.filters.activity || this.filters.activity === q.activity,
    );
    const byActivity = this.groupBy === "activity";
    const usable = filtered.filter((q) =>
      ["overdue", "due_today", "upcoming"].includes(q.status),
    );
    const groups = new Map<string, any[]>();
    for (const q of filtered) {
      const key = byActivity
        ? q.activity
        : this.plantById.get(q.plant_id)?.area_id || "";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(q);
    }
    return html`
      ${this.filterBar()}
      <div
        class="actions grouping"
        role="group"
        aria-label=${t("Group by", "Grupează după")}
      >
        <small>${t("Group by", "Grupează după")}</small>
        ${["room", "activity"].map(
          (key) =>
            html`<button
              aria-pressed=${this.groupBy === key}
              @click=${() => {
                this.groupBy = key;
                try {
                  localStorage.setItem("leafroster.today.groupBy", key);
                } catch {
                  /* Use session state only. */
                }
              }}
            >
              ${key === "room"
                ? t("Room", "Cameră")
                : t("Activity", "Activitate")}
            </button>`,
        )}
      </div>
      <div
        class="actions counts"
        role="group"
        aria-label=${t("Filter by activity", "Filtrează după activitate")}
      >
        ${["", ...recurring, "repotting"].map((a) => {
          const count = a
            ? candidates.filter((q) => q.activity === a).length
            : candidates.length;
          const active = (this.filters.activity || "") === a;
          return count || active || !a
            ? html`<button
                class=${a || "all"}
                aria-pressed=${active}
                @click=${() => this.setFilter("activity", active ? "" : a)}
              >
                ${this.label(a || "all")} · ${count}
              </button>`
            : nothing;
        })}
      </div>
      ${this.bulk(usable)}
      ${!filtered.length
        ? html`<p>
            ${t(
              "No activities match this view.",
              "Nicio activitate pentru filtrele alese.",
            )}
          </p>`
        : nothing}
      ${[...groups].map(
        ([area, qs]) =>
          html`<h3>
              ${byActivity
                ? this.label(area)
                : area
                  ? this.plantById.get(qs[0].plant_id)?.room ||
                    t("Missing area", "Zonă inexistentă")
                  : t("Unassigned", "Fără zonă")}
              · ${qs.length}
            </h3>
            ${qs.map((q) => this.task(q))}`,
      )}
    `;
  }

  private calendar() {
    if (!this.month) return nothing;
    const t = this.t,
      [year, month] = this.month.split("-").map(Number);
    const start = new Date(year, month - 1, 1);
    const allowed = (delta: number) =>
      Math.abs(
        Date.UTC(year, month - 1 + delta, 1) - Date.parse(this.data.today),
      ) <=
      1096 * 86400000;
    const step = (delta: number) => {
      const date = new Date(year, month - 1 + delta, 1);
      this.month =
        date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
      this.day = "";
      void this.load();
    };
    const locale = this.ro ? "ro-RO" : "en-GB";
    const dates = new Map<string, any[]>();
    for (const q of this.data.occurrences || []) {
      if (!this.matchesFilter(q)) continue;
      if (!dates.has(q.date)) dates.set(q.date, []);
      dates.get(q.date)!.push(q);
    }
    const agenda = [...dates].filter(
      ([date]) => !this.day || this.day === date,
    );
    return html`<div class="row">
        <button
          aria-label=${t("Previous month", "Luna precedentă")}
          ?disabled=${!allowed(-1)}
          @click=${() => step(-1)}
        >
          ‹
        </button>
        <h2>
          ${start.toLocaleDateString(locale, {
            month: "long",
            year: "numeric",
          })}
        </h2>
        <button
          aria-label=${t("Next month", "Luna următoare")}
          ?disabled=${!allowed(1)}
          @click=${() => step(1)}
        >
          ›
        </button>
      </div>
      ${this.filterBar()}
      <p>
        ${t(
          "Projections assume care happens on each planned date.",
          "Estimările presupun efectuarea activităților la datele programate.",
        )}
      </p>
      ${this.busy
        ? "…"
        : !this.data.occurrences
          ? nothing
          : html`
              <section class="week">
                ${Array.from(
                  { length: 7 },
                  (_, i) =>
                    html`<strong
                      >${new Date(2024, 0, i + 1).toLocaleDateString(locale, {
                        weekday: "short",
                      })}</strong
                    >`,
                )}
                ${Array.from(
                  { length: new Date(year, month, 0).getDate() },
                  (_, i) => {
                    const date =
                        this.month + "-" + String(i + 1).padStart(2, "0"),
                      count = dates.get(date)?.length;
                    return html`<button
                      class=${count ? "marked" : ""}
                      aria-pressed=${date === this.day}
                      aria-current=${date === this.data.today
                        ? "date"
                        : "false"}
                      aria-label=${date + " · " + (count || 0)}
                      style=${i === 0
                        ? "grid-column-start:" +
                          (((start.getDay() + 6) % 7) + 1)
                        : ""}
                      @click=${() => (this.day = this.day === date ? "" : date)}
                    >
                      ${i + 1}<small>${count || ""}</small>
                    </button>`;
                  },
                )}
              </section>
              ${this.day
                ? html`<button class="mint" @click=${() => (this.day = "")}>
                    ${t("Show whole month", "Arată toată luna")} ×
                  </button>`
                : nothing}
              ${!agenda.length
                ? html`<p>
                    ${t(
                      "No activities for this period.",
                      "Nicio activitate în această perioadă.",
                    )}
                  </p>`
                : nothing}
              ${agenda.map(
                ([date, items]) =>
                  html`<section>
                    <strong>${date}</strong>
                    ${items.map(
                      (q) =>
                        html`<div class="row">
                          <button
                            class="link"
                            @click=${() => this.open(q.plant_id)}
                          >
                            ${this.name(q.plant_id)}
                          </button>
                          <span class=${q.status}
                            >${this.label(q.activity)} ·
                            ${this.label(q.status)}</span
                          >
                        </div>`,
                    )}
                  </section>`,
              )}
            `}`;
  }
  overview() {
    const t = this.t,
      d = this.data;
    const available = d.tasks.filter(
      (q: any) => !this.plantById.get(q.plant_id)?.archived_at,
    );
    const due = available
      .filter((q: any) => ["overdue", "due_today"].includes(q.status))
      .sort((a: any, b: any) => a.due_date.localeCompare(b.due_date));
    const total = due.length + d.done;
    const mascot = due.some((q: any) => q.status === "overdue")
      ? concerned
      : !due.length
        ? celebrate
        : d.done
          ? happy
          : sleepy;
    const missing = available.filter(
      (q: any) => q.status === "unconfigured",
    ).length;
    return html`${total
        ? html`<div class="hero row">
            <div>
              <h2>${d.done} / ${total} ${t("done", "efectuate")}</h2>
              <progress max=${total} value=${d.done}></progress>
            </div>
            <img src=${mascot} alt="Leafy" />
          </div>`
        : html`<h2>${t("No tasks due", "Nu ai sarcini scadente")}</h2>`}
      ${missing
        ? html`<p>
            ${t("Activities needing setup", "Activități de configurat")}:
            ${missing}
          </p>`
        : nothing}
      <label
        >${t(
          "Choose a plant to manage care",
          "Alege o plantă pentru îngrijire",
        )}<select @change=${(e: any) => this.open(e.target.value)}>
          <option value="">—</option>
          ${this.active.map(
            (p: any) => html`<option value=${p.id}>${this.name(p.id)}</option>`,
          )}
        </select></label
      >
      ${this.todayList(available, due)}`;
  }
  render() {
    this.plantById = new Map(
      (this.data?.plants || []).map((p: any) => [p.id, p]),
    );
    const t = this.t,
      d = this.data;
    return html`<fieldset ?disabled=${this.busy}>
      ${this.error ? html`<p role="alert">${this.error}</p>` : nothing}
      ${!d
        ? "…"
        : this.draft
          ? this.form()
          : this.pid && this.plant
            ? html` <button @click=${() => this.open()}>
                  ‹ ${this.label(this.tab)}
                </button>
                <div class="row">
                  <h2>${this.name(this.pid)}</h2>
                  <button
                    class="mint"
                    @click=${() => {
                      this.filters = { plant_id: this.pid };
                      this.tab = "history";
                      this.open();
                      void this.load();
                    }}
                  >
                    ${this.label("history")}
                  </button>
                </div>
                ${this.profilePicker()}${this.tasks.map((q: any) =>
                  this.task(q),
                )}`
            : html` <div class="actions">
                  ${["today", "calendar", "profiles", "history"].map(
                    (k) =>
                      html`<button
                        aria-pressed=${this.tab === k}
                        @click=${() => {
                          this.tab = k;
                          this.filters = {};
                          this.day = "";
                          this.open();
                          void this.load();
                        }}
                      >
                        ${this.label(k)}
                      </button>`,
                  )}
                </div>
                ${this.tab === "today"
                  ? this.overview()
                  : this.tab === "calendar"
                    ? this.calendar()
                    : this.tab === "profiles"
                      ? html` <button
                            class="primary"
                            @click=${() => (this.draft = { rules: {} })}
                          >
                            + ${t("New profile", "Profil nou")}
                          </button>
                          ${d.profiles.map(
                            (p: any) =>
                              html`<section>
                                <strong>${p.name}</strong>
                                <p>
                                  ${t("Plants", "Plante")} ·
                                  ${d.plants
                                    .filter((x: any) => x.profile_id === p.id)
                                    .map((x: any) => x.name)
                                    .join(", ") || "—"}
                                </p>
                                <div class="actions">
                                  <button @click=${() => (this.draft = p)}>
                                    ${t("Edit", "Editează")}</button
                                  ><button
                                    ?disabled=${d.plants.some(
                                      (x: any) => x.profile_id === p.id,
                                    )}
                                    @click=${() =>
                                      confirm(
                                        t(
                                          "Delete profile?",
                                          "Ștergi profilul?",
                                        ),
                                      ) &&
                                      this.load({
                                        action: "profile_delete",
                                        profile_id: p.id,
                                      })}
                                  >
                                    ${t("Delete", "Șterge")}
                                  </button>
                                </div>
                              </section>`,
                          )}`
                      : html` ${this.filterBar()}
                          ${!this.busy && !this.error && !d.history.length
                            ? html`<p>
                                ${t(
                                  "No care recorded yet",
                                  "Nicio activitate înregistrată",
                                )}
                              </p>`
                            : nothing}
                          ${d.history.map(
                            (e: any) =>
                              html`<section>
                                <strong
                                  >${e.name} · ${this.label(e.activity)}</strong
                                >
                                <p>
                                  ${e.effective_date} · ${e.room || "—"} ·
                                  ${this.label(e.action)}
                                  ${e.postponed_to ? "→ " + e.postponed_to : ""}
                                </p>
                              </section>`,
                          )}
                          <div class="actions">
                            ${this.offset || d.more
                              ? html`<span
                                  >${this.offset + 1} –
                                  ${this.offset + d.history.length}</span
                                >`
                              : nothing}
                            ${this.offset
                              ? html`<button
                                  @click=${() =>
                                    this.load(null, this.offset - 100)}
                                >
                                  ←
                                </button>`
                              : nothing}${d.more
                              ? html`<button
                                  @click=${() =>
                                    this.load(null, this.offset + 100)}
                                >
                                  →
                                </button>`
                              : nothing}
                          </div>`}`}
    </fieldset>`;
  }
  static styles = [
    styles,
    css`
      :host {
        display: block;
        height: auto;
        overflow: visible;
        max-width: 780px;
        margin: auto;
        background: inherit;
        color: inherit;
        --bg: inherit;
        --surface: inherit;
        --ink: inherit;
        --muted: inherit;
        --line: inherit;
        --accent: inherit;
        --on-accent: inherit;
        --mint: inherit;
      }
      fieldset {
        margin: 0;
        padding: 0;
        border: 0;
        min-width: 0;
      }
      section,
      .hero {
        background: var(--surface);
        padding: 16px;
        border: 1px solid var(--line);
        border-radius: 20px;
        margin: 14px 0;
        overflow-wrap: anywhere;
      }
      .mint,
      .hero {
        background: var(--mint);
      }
      .hero img {
        width: 32%;
        max-width: 166px;
      }
      progress {
        width: 100%;
        accent-color: var(--accent);
      }
      .actions,
      .row {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin: 10px 0;
      }
      .actions button {
        padding: 9px 11px;
      }
      .link {
        padding: 0;
        color: var(--accent);
      }
      img {
        border-radius: 14px;
        object-fit: cover;
      }
      @media (max-width: 480px) {
        .filters {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .week {
          gap: 2px;
          padding: 5px;
        }
        .week strong {
          font-size: 11px;
        }
        .actions button {
          padding: 9px 8px;
        }
        .task-title .link {
          flex-wrap: wrap;
          justify-content: start;
        }
      }
      .overdue {
        color: light-dark(#a11d23, #ff9088);
      }
      input:not([type="checkbox"]) {
        background: var(--surface);
        padding: 10px;
        border: 1px solid var(--line);
        border-radius: 12px;
        width: 100%;
        display: block;
      }
      label {
        display: block;
        margin: 10px 0;
        font-size: 14px;
      }
      .filters {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
        gap: 8px;
      }
      .filters label {
        margin: 0;
        min-width: 0;
      }
      .filters select {
        padding-inline: 10px;
      }
      .task-title {
        flex: 1;
        min-width: 145px;
      }
      .task-title .link {
        margin: 0 0 8px;
        text-align: left;
      }
      .task {
        padding: 10px 16px;
      }
      .task .row {
        gap: 14px;
      }
      .selection {
        margin: 12px 0;
      }
      input[type="checkbox"] {
        accent-color: var(--accent);
        height: 21px;
        width: 21px;
        vertical-align: middle;
      }
      .grouping button[aria-pressed="true"] {
        background: var(--mint);
        color: var(--accent);
      }
      .counts button[aria-pressed="true"] {
        box-shadow: inset 0 0 0 2px currentColor;
      }
      .counts .all {
        background: var(--surface);
        color: var(--ink);
        border: 1px solid var(--line);
      }
      .counts button {
        padding: 8px 14px;
        font-size: 14px;
        font-weight: 650;
        border-radius: 20px;
        color: #242c33;
      }
      .counts .watering {
        background: #dceeff;
      }
      .counts .fertilizing {
        background: #ffe1cf;
      }
      .counts .misting {
        background: #e8e2fa;
      }
      .counts .cleaning {
        background: #ddf5e5;
      }
      .counts .repotting {
        background: #ffe8a9;
      }
      .week {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        text-align: center;
        gap: 5px;
        padding: 10px;
      }
      .week strong {
        font-size: 13px;
        color: var(--muted);
      }
      .week button {
        min-width: 0;
        flex-direction: column;
        gap: 0;
        min-height: 54px;
        padding: 4px;
        border-radius: 12px;
      }
      .week .marked {
        background: var(--mint);
      }
      .week button[aria-current="date"] {
        box-shadow: inset 0 0 0 2px var(--accent);
      }
      .week button[aria-pressed="true"] {
        background: var(--accent);
        color: var(--on-accent);
      }
      .week small {
        font-size: 11px;
        color: inherit;
      }
      .months {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(64px, 1fr));
        gap: 6px;
      }
      .actions input:not([type="checkbox"]) {
        width: auto;
        max-width: 160px;
      }
    `,
  ];
}
customElements.define("lr-care", Care);
