import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
const bridge = spawn(
  process.env.PYTHON || "python3",
  ["tests/care_bridge.py"],
  {
    cwd: "..",
    env: { ...process.env, PYTHONPATH: "." },
    stdio: ["pipe", "pipe", "inherit"],
  },
);
const lines = createInterface({ input: bridge.stdout })[Symbol.asyncIterator]();
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addScriptTag({
    path: "../custom_components/leafroster/frontend/panel.js",
  });
  page.on("dialog", (dialog) => dialog.accept());
  await page.exposeFunction("care", async (payload) => {
    bridge.stdin.write(JSON.stringify(payload) + "\n");
    return JSON.parse((await lines.next()).value);
  });
  await page.evaluate(() => {
    const plants = [];
    const rooms = [
      {
        name: "Terasă",
        area_id: "terrace",
        revision: 0,
        room_type: "outdoor",
        default_light: "sunny",
        misting_enabled: false,
      },
    ];
    const panel = document.createElement("leafroster-panel");
    document.body.style.margin = 0;
    document.body.append(panel);
    panel.hass = {
      language: "ro",
      themes: { darkMode: false },
      states: {},
      callWS: async ({ type, ...params }) => {
        switch (type.slice(11)) {
          case "reminders":
            if (params.action === "test") return { failed: [] };
            if (params.action === "save") window.preferences = params.settings;
            return {
              settings: window.preferences || {
                enabled: false,
                days: [0, 1, 2, 3, 4, 5, 6],
                targets: [],
                activities: ["watering", "repotting"],
                time: "09:00",
                evening: false,
                evening_time: "19:00",
                advance: 0,
              },
              targets: { "persistent_notification.create": "Home Assistant" },
              timezone: "Europe/Bucharest",
            };
          case "profiles/import":
            return window.care({ ...params, pack: params.data });
          case "care/list":
            return window.care(null);
          case "care/apply":
            return window.care(params);
          case "plants/list":
            return { plants: [...plants] };
          case "rooms/list":
            return { rooms, pot_materials: [], soil_types: [] };
          case "plants/create":
            plants.push({ ...params, id: "1", revision: 1 });
            return { plant: plants[0] };
          case "photos/get":
            return { data: null };
          case "photos/list":
            return { photos: [] };
          case "rooms/update":
            Object.assign(rooms[0], params);
            return { room: rooms[0] };
          default:
            throw Error(type);
        }
      },
    };
  });
  await page.setViewportSize({ width: 919, height: 810 });
  const sidebar = await page.addStyleTag({
    content: "body { margin-left: 256px !important; }",
  });
  const buttons = await page.locator("leafroster-panel nav button").all();
  assert.equal(buttons.length, 5);
  for (const button of buttons) {
    const box = await button.boundingBox();
    assert.ok(box && box.x >= 256 && box.x + box.width <= 919 && box.y > 700);
    await button.click({ trial: true });
  }
  await sidebar.evaluate((el) => el.remove());
  const iphone = await page.addStyleTag({
    content: "body {padding-top:59px; --safe-area-inset-bottom:34px;}",
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(
    () =>
      document
        .querySelector("leafroster-panel")
        .shadowRoot.querySelector("nav")
        .getBoundingClientRect().bottom === 844,
  );
  for (const button of buttons) {
    const box = await button.boundingBox();
    assert.ok(box && box.y + box.height <= 844 - 34);
    await button.click({ trial: true });
  }
  await iphone.evaluate((el) => el.remove());
  await page.setViewportSize({ width: 375, height: 810 });
  await page.waitForFunction(
    () =>
      document
        .querySelector("leafroster-panel")
        .shadowRoot.querySelector("nav")
        .getBoundingClientRect().bottom === 810,
  );
  const nav = page.locator("leafroster-panel nav");
  const bottomButton = await buttons[0].boundingBox();
  assert.ok(810 - bottomButton.y - bottomButton.height >= 20);
  assert.ok(
    (await nav.boundingBox()).y >=
      (await page.locator("leafroster-panel .scroll").boundingBox()).height,
  );
  await page.locator("button.primary").click();
  await page.locator("[name=name]").fill("Lămâi");
  await page.locator("form button.primary").click();
  await page.locator(".card").waitFor();
  await page.locator(".card").click();
  assert.equal(await page.locator("[name=name]").inputValue(), "Lămâi");
  await page.locator("lr-editor header button").click();
  await page.getByText("Camere", { exact: true }).click();
  await page.locator(".room").click();
  await page.locator("input[type=checkbox]").check();
  await page.locator("button.primary").click();
  await page.locator(".room").waitFor();
  assert.match(await page.locator(".room").innerText(), /Da/);
  await page.evaluate(() => {
    const p = document.querySelector("leafroster-panel");
    p.hass = { ...p.hass, language: "en", themes: { darkMode: true } };
  });
  await page.setViewportSize({ width: 1250, height: 800 });
  await page.getByText("Plants", { exact: true }).click();
  await page.locator("[dark] .card").waitFor();
  await page.getByText("Select", { exact: true }).click();
  await page.getByText(/Select all/).click();
  await page.locator("[name=operation]").selectOption("schedule");
  await page.locator("[name=days]").fill("7");
  await page.locator("[name=first]").fill("2026-06-01");
  await page.getByText(/Preview/).click();
  await page.getByText("Select", { exact: true }).waitFor();
  await page.getByText("Care", { exact: true }).click();
  const care = page.locator("lr-care");
  await care.locator("select").first().selectOption({ index: 1 });
  await care.getByText("Schedule", { exact: true }).first().click();
  await care.locator("[name=watering]").check();
  await care.locator("[name=watering0]").fill("7");
  await care.getByText("Copy January to all months").click();
  await care.locator("[name=first]").fill("2026-06-01");
  await care.getByText("Save", { exact: true }).click();
  await care.getByText("Log care").click();
  await care.getByText("Postpone", { exact: true }).click();
  await care.getByText(/2026-06-10.*2026-06-17/).waitFor();
  await care.getByText("Log care").click();
  await care.getByText("Done", { exact: true }).click();
  await care.getByText(/Last done.*2026-06-01/s).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await care.getByText("Schedule", { exact: true }).last().click();
  await care.locator("[name=repotMode]").selectOption("repeat");
  await care.getByText("2 years", { exact: true }).click();
  for (const month of [1, 2, 6, 7, 8, 9, 10, 11, 12])
    await care.locator('[name=allowed][value="' + month + '"]').uncheck();
  await care.locator("[name=first]").fill("2026-09-10");
  await care.getByText("Save", { exact: true }).click();
  await care.getByText(/2029-03-01.*2031-03-01/s).waitFor();
  await care.getByText("Schedule", { exact: true }).last().click();
  assert.equal(await care.locator("[name=allowed]:checked").count(), 3);
  assert.equal(await care.locator("[name=period]").inputValue(), "2");
  await care.getByText("Cancel", { exact: true }).click();
  await care.getByText(/‹\s+Today/).click();
  await care.locator("select[name=status]").selectOption("all");
  await care.locator(".grouping").getByText("Activity").click();
  assert.equal(await care.locator("h3").count(), 5);
  await care.locator(".counts .watering").click();
  assert.equal(await care.locator(".task").count(), 1);
  assert.equal(
    await care.locator("select[name=activity]").inputValue(),
    "watering",
  );
  assert.match(await care.locator("h3").innerText(), /Water.*1/);
  await care.locator(".counts .repotting").click();
  assert.match(await care.locator("h3").innerText(), /Repot.*1/);
  await care.locator(".counts .all").click();
  assert.equal(await care.locator(".task").count(), 5);
  await care.locator(".grouping").getByText("Room").click();
  assert.match(await care.locator("h3").innerText(), /Unassigned.*5/);
  await care.getByText("Profiles", { exact: true }).click();
  await care.getByText(/New profile/).click();
  await care.locator("[name=name]").fill("Indoor");
  await care.locator("[name=repotMode]").selectOption("repeat");
  await care.getByText("6 months", { exact: true }).click();
  await care.getByText("Save", { exact: true }).click();
  await care.getByText("Indoor", { exact: true }).waitFor();
  await care.getByText("History", { exact: true }).click();
  await care.getByText(/2026-06-01.*Postpone/s).waitFor();
  await page.getByText("Settings", { exact: true }).click();
  const alerts = page.locator("lr-reminders");
  await alerts.getByLabel("Enable notifications").check();
  assert.ok(await alerts.getByText("Save", { exact: true }).isDisabled());
  await alerts.getByLabel("Home Assistant inbox").check();
  await alerts.getByLabel("Evening reminder").check();
  await alerts.getByLabel("Repotting notice").selectOption("14");
  await alerts.getByText("Save", { exact: true }).click();
  await alerts.getByText("Notifications saved.").waitFor();
  await alerts.getByText("Send test notification").click();
  await alerts.getByText("Test sent.").waitFor();
  assert.equal(await page.evaluate(() => window.preferences.advance), 14);
  assert.ok(await alerts.evaluate((el) => el.scrollWidth <= el.clientWidth));
  const pid = await page.evaluate(
    async () => (await window.care(null)).plants[0].id,
  );
  const key = "2fa155da-bf35-4d0f-87f2-4b6cba748aa2";
  const pack = {
    kind: "leafroster.profiles",
    version: 1,
    profiles: [
      {
        id: key,
        name: "Lemon summer",
        rules: {
          watering: {
            enabled: true,
            intervals: [12, 12, 10, 9, 7, 5, 4, 4, 7, 9, 12, 12],
          },
        },
      },
    ],
    assignments: [{ id: pid, profile_id: key }],
  };
  const transfer = page.locator("lr-transfer");
  await transfer.locator("input[type=file]").setInputFiles({
    name: "profiles.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(pack)),
  });
  await transfer.getByText(/Individual rules still/).waitFor();
  await transfer.getByLabel(/Replace individual/).check();
  await transfer.locator("summary").click();
  await transfer.getByText(/12 · 12 · 10/).waitFor();
  assert.ok(await transfer.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await transfer.getByRole("button", { name: "Apply profiles" }).click();
  await transfer.getByText(/Plants updated.*1/).waitFor();
  const migrated = await page.evaluate(() => window.care(null));
  assert.equal(migrated.plants[0].profile_id, key);
  assert.ok(!migrated.plants[0].overrides.watering);
  assert.ok(migrated.plants[0].overrides.repotting);
  await page.getByText("Plants", { exact: true }).click();
  await page.locator("leafroster-panel").evaluate(async (panel) => {
    panel.rooms = Array.from({ length: 22 }, (_, i) => ({
      area_id: "room" + i,
      name: "Room with long name " + i,
    }));
    panel.plants = Array.from({ length: 25 }, (_, i) => ({
      id: String(i),
      name: String(i),
      area_id: "room" + (i % 6),
    }));
    panel.requestUpdate();
    await panel.updateComplete;
  });
  const filters = page.locator(".chips button");
  assert.equal(await filters.count(), 7);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 810 });
    assert.ok(
      await filters.evaluateAll((items) =>
        items.every((b) => b.scrollWidth <= b.clientWidth + 1),
      ),
    );
    if (width > 640)
      assert.ok(
        await page
          .locator(".chips")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      );
    await filters.last().click();
    assert.equal(await page.locator(".card").count(), 4);
    await filters.first().click();
    assert.equal(await page.locator(".card").count(), 25);
  }
  assert.deepEqual(errors, []);
  console.log("Mobile and desktop smoke checks passed");
} finally {
  bridge.stdin.end();
  await browser.close();
}
