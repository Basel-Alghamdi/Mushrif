// الهوية البصرية: each user's look stays her own, the institution's belongs to the admin, occasions and the calendar follow
// their dates, announcements reach the whole team — and nothing of her file, folders or permissions changes along the way.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { DEFAULT_ACADEMIC_YEAR, DEFAULT_APPEARANCE, DEFAULT_OCCASIONS, addDays, inHerOrder, nextDates, normalizeAppearance, occasionOn, riyadhDate, schoolDay, type Identity } from "@rasd/schemas";
import { testRoster } from "../roster.fixture.js";
import { startApi, type TestApi } from "./harness.js";

/** A real 2×3 PNG. */
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEElEQVR4nGNgYPgPRlAKAB3uA/0R6JnYAAAAAElFTkSuQmCC", "base64");
const pngOf = (width: number, height: number) => { const data = Buffer.from(PNG); data.writeUInt32BE(width, 16); data.writeUInt32BE(height, 20); return data; };
const form = (data: Buffer | string, name = "p.png") => { const body = new FormData(); body.append("files", new File([data as unknown as BlobPart], name)); return body; };

let api: TestApi;
let head = "", first = "", second = "";
let firstId = "";
const identity = async (token: string) => (await api.call<Identity>("GET", "/identity", undefined, token)).data;

describe("visual identity", () => {
  before(async () => {
    api = await startApi();
    head = await api.signInHead();
    [first, second] = await Promise.all([api.activate(testRoster[0].email), api.activate(testRoster[1].email)]);
    firstId = (await api.team(head)).find(member => member.email === testRoster[0].email).id;
  });
  after(async () => { await api.stop(); });

  test("opens with the letterhead, the school year and the register; the world days wait for the admin", async () => {
    const [mine, hers] = await Promise.all([identity(first), identity(second)]); // the first two requests race to fill the registers
    assert.equal(mine.institution.lines.length, 5);
    assert.equal(mine.institution.lines[4], "النطاق التاسع");
    assert.deepEqual([mine.appearance, mine.admin], [DEFAULT_APPEARANCE, false]);
    assert.deepEqual(hers.institution, mine.institution);
    assert.equal(mine.today, riyadhDate());
    const { data } = await api.call("GET", "/district/identity", undefined, head);
    assert.equal(data.years.length, 1, "filled once");
    assert.equal(data.occasions.length, DEFAULT_OCCASIONS.length);
    assert.ok(data.occasions.filter((item: any) => item.category === "professional").every((item: any) => item.mode === "off"));
    assert.ok(data.occasions.filter((item: any) => item.category !== "professional").every((item: any) => item.mode === "auto"));
  });

  test("a member's look is saved for her alone, part by part, and comes back on any device", async () => {
    const color = { "member:professional_development": { color: "#2450b2", icon: "book" } };
    assert.equal((await api.call("PATCH", "/me/appearance", { theme: "navy", mode: "dark" }, first)).status, 200);
    const saved = await api.call("PATCH", "/me/appearance", { folders: color, order: { member: ["visit_plan", "initiatives"] }, pins: ["member:visit_plan"] }, first);
    assert.deepEqual([saved.data.theme, saved.data.mode, saved.data.folders], ["navy", "dark", color], "earlier parts stay, and keys keep their underscores");
    const { token } = await api.signIn(testRoster[0].email); // another device
    assert.deepEqual((await identity(token)).appearance, saved.data);
    assert.deepEqual((await identity(second)).appearance, DEFAULT_APPEARANCE);
    assert.deepEqual((await identity(head)).appearance, DEFAULT_APPEARANCE);
  });

  test("bad values never reach the page, and decoration is not counted as work on her file", async () => {
    const { data } = await api.call("PATCH", "/me/appearance", {
      theme: "<script>", primary: "red;}", font: "huge", background: { kind: "image", imageId: "x", opacity: 900 },
      folders: { "member:visit_plan": { color: "url(x)" }, "../x": { color: "#ffffff" } }, pins: ["nope"], extra: 1,
    }, second);
    assert.deepEqual(data, { ...DEFAULT_APPEARANCE, background: { ...DEFAULT_APPEARANCE.background, opacity: 100 } });
    assert.equal((await api.call("PATCH", "/me/appearance", { nothing: 1 }, second)).status, 422);
    const me = (await api.team(head)).find(member => member.email === testRoster[1].email);
    assert.equal(me.submission, "missing", "changing colours does not mark her as updated today");
  });

  test("reset brings back the default look and nothing else", async () => {
    await api.call("PATCH", "/me/card", { vision: "رؤيتي" }, second);
    await api.call("PATCH", "/me/appearance", { theme: "rose" }, second);
    const folders = (await api.call("GET", "/cluster/me/folders", undefined, second)).data;
    assert.deepEqual((await api.call("DELETE", "/me/appearance", undefined, second)).data, DEFAULT_APPEARANCE);
    const now = await identity(second);
    assert.deepEqual([now.appearance, now.card.vision], [DEFAULT_APPEARANCE, "رؤيتي"]);
    assert.deepEqual((await api.call("GET", "/cluster/me/folders", undefined, second)).data, folders);
  });

  test("the look changes no folder name, key, order or file", async () => {
    const folders = (await api.call("GET", "/cluster/me/folders", undefined, first)).data;
    assert.ok(folders.member.some((folder: any) => folder.key === "professional_development" && folder.label === "التطوير المهني"));
    assert.equal(folders.member[0].key, "professional_development", "her visual order is not the folders' order");
    const shown = inHerOrder(folders.member as { key: string }[], ["visit_plan", "gone", "initiatives"]);
    assert.deepEqual(shown.slice(0, 2).map(folder => folder.key), ["visit_plan", "initiatives"]);
    assert.equal(shown.length, folders.member.length, "an old order never hides a folder");
  });

  test("the professional card: optional, limited, seen by the head with her file", async () => {
    const card = await api.call("PATCH", "/me/card", { vision: "رؤية\nمن سطرين ", values: "الأمانة", quote: "عبارة", signature: "أ. فلانة", avatarIcon: "book" }, first);
    assert.deepEqual([card.data.vision, card.data.values, card.data.mission], ["رؤية\nمن سطرين", "الأمانة", ""]);
    assert.equal((await api.call("PATCH", "/me/card", { vision: "ر".repeat(601) }, first)).status, 422);
    assert.equal((await api.call("PATCH", "/me/card", { avatarIcon: "star" }, first)).status, 422);
    const detail = await api.call("GET", `/district/members/${firstId}`, undefined, head);
    assert.equal(detail.data.card.values, "الأمانة");
    assert.ok((await api.call("GET", `/district/members/${firstId}/timeline`, undefined, head)).data.some((entry: any) => entry.body === "الرؤية المهنية"));
  });

  test("pictures: real images only, within limits, and private", async () => {
    const upload = (data: Buffer | string, token: string, purpose = "avatar", name = "p.png") => api.call("POST", `/me/images?purpose=${purpose}`, form(data, name), token);
    assert.equal((await upload("<svg onload=alert(1)></svg>", first)).status, 422, "the name does not make it a picture");
    assert.equal((await upload(pngOf(9000, 10), first)).status, 422);
    assert.equal((await upload(Buffer.concat([PNG, Buffer.alloc(4 * 1024 * 1024)]), first)).status, 413);
    assert.equal((await upload(PNG, first, "logo")).status, 422, "a member cannot add the platform's pictures");
    const photo = await upload(PNG, first);
    assert.deepEqual([photo.status, photo.data.width, photo.data.height], [201, 2, 3]);
    const background = (await upload(PNG, first, "background")).data.id;
    assert.equal((await api.call("PATCH", "/me/card", { photoId: photo.data.id }, first)).status, 200);
    assert.equal((await api.call("PATCH", "/me/card", { photoId: photo.data.id }, second)).status, 404, "not hers");
    assert.equal((await api.call("PATCH", "/me/card", { coverId: photo.data.id }, first)).status, 404, "a photo is not a cover");
    const get = async (id: string, token?: string) => (await api.call("GET", `/images/${id}`, undefined, token)).status;
    assert.deepEqual([await get(photo.data.id, first), await get(photo.data.id, head), await get(photo.data.id, second), await get(photo.data.id)], [200, 200, 404, 401]);
    assert.deepEqual([await get(background, first), await get(background, head)], [200, 404], "her background is hers alone");
    assert.equal((await api.call("GET", `/public/logos/${photo.data.id}`)).status, 404);
    assert.equal((await api.call("PATCH", "/me/appearance", { background: { kind: "image", imageId: background, opacity: 40, brightness: 100 } }, second)).status, 404);
    assert.equal((await api.call("PATCH", "/me/appearance", { background: { kind: "image", imageId: background, opacity: 40, brightness: 100 } }, first)).status, 200);
    await api.call("DELETE", `/me/images/${photo.data.id}`, undefined, first);
    assert.equal((await identity(first)).card.photoId, null);
    assert.equal(await get(photo.data.id, first), 404);
  });

  test("members reach none of the head's or the admin's routes", async () => {
    for (const [method, path, body] of [
      ["GET", "/district/identity"], ["GET", "/district/leadership"], ["GET", "/district/announcements"], ["PATCH", "/district/identity", { lines: ["x"] }],
      ["PATCH", "/district/statement", { vision: "x" }], ["PATCH", "/district/me", { title: "x" }], ["POST", "/district/announcements", { kind: "thanks", body: "x", endsOn: "2030-01-01" }],
      ["POST", "/district/occasions", { name: "x" }], ["POST", "/district/years", {}], ["PATCH", `/district/admins/${firstId}`, { admin: true }], ["POST", "/district/images?purpose=logo", {}],
    ] as const) assert.equal((await api.call(method, path, body, first)).status, 403, `${method} ${path}`);
  });

  test("the letterhead: changed by the admin only, for everyone at once", async () => {
    assert.deepEqual((await api.call("GET", "/public/identity")).data.ministryLogoId, null);
    const logo = (await api.call("POST", "/district/images?purpose=logo", form(PNG), head)).data.id;
    const changed = await api.call("PATCH", "/district/identity", { lines: ["وزارة التعليم", " النطاق العاشر ", ""], ministryLogoId: logo }, head);
    assert.deepEqual(changed.data.institution, { lines: ["وزارة التعليم", "النطاق العاشر"], ministryLogoId: logo, platformLogoId: null });
    assert.deepEqual((await identity(second)).institution, changed.data.institution);
    assert.deepEqual((await api.call("GET", "/public/identity")).data, changed.data.institution, "the login page follows");
    assert.equal((await api.call("GET", `/public/logos/${logo}`)).status, 200);
    assert.equal((await api.call("PATCH", "/district/identity", { lines: [] }, head)).status, 422);
    assert.equal((await identity(first)).appearance.theme, "navy", "her own look stays");
  });

  test("the last admin stays; a head account without the role manages no identity but keeps her own work", async () => {
    const [me] = await api.sql`select id, district_id from profiles where role = 'head'`;
    assert.equal((await api.call("PATCH", `/district/admins/${me.id}`, { admin: false }, head)).status, 422);
    assert.equal((await api.call("PATCH", `/district/admins/${firstId}`, { admin: true }, head)).status, 404, "members are never admins");
    const { forgetActor } = await import("../../auth.js");
    await api.sql`update profiles set platform_admin = false where id = ${me.id}`;
    forgetActor(String(me.id));
    assert.equal((await api.call("GET", "/district/identity", undefined, head)).status, 403);
    assert.equal((await api.call("GET", "/district/leadership", undefined, head)).status, 200);
    await api.sql`update profiles set platform_admin = true where id = ${me.id}`;
    forgetActor(String(me.id));
  });

  test("the leadership page: every member, by name, with facts and no scores", async () => {
    const { data } = await api.call<any[]>("GET", "/district/leadership", undefined, head);
    assert.equal(data.length, testRoster.length);
    assert.deepEqual(data.map(item => item.name), [...data.map(item => item.name)].sort((a, b) => a.localeCompare(b, "ar")));
    for (const item of data) {
      assert.deepEqual(Object.keys(item).sort(), ["avatarIcon", "clusterLabel", "documentCount", "folderCount", "id", "lastActivityAt", "mission", "name", "photoId", "quote", "schoolCount", "title", "values", "vision"]);
    }
    assert.equal((await api.call("PATCH", "/district/statement", { vision: "رؤية النطاق" }, head)).data.vision, "رؤية النطاق");
    assert.equal((await api.call("PATCH", "/district/me", { title: "مساعدة رئيسة النطاق" }, head)).status, 200);
    assert.equal((await api.call("GET", "/auth/me", undefined, head)).data.user.title, "مساعدة رئيسة النطاق");
  });

  test("announcements show from their date and hide by themselves", async () => {
    const today = riyadhDate();
    const post = (startsOn: string, endsOn: string, body = "شكرًا لكن") => api.call("POST", "/district/announcements", { kind: "thanks", body, startsOn, endsOn }, head);
    const now = await post(today, today);
    assert.equal(now.status, 201);
    await post(addDays(today, 1), addDays(today, 3), "غدًا");
    await post(addDays(today, -5), addDays(today, -1), "انتهت");
    assert.equal((await post(today, addDays(today, -1))).status, 422);
    assert.equal((await post(today, today, "  ")).status, 422);
    assert.deepEqual((await identity(first)).announcements.map(item => item.body), ["شكرًا لكن"]);
    assert.equal((await api.call<any[]>("GET", "/district/announcements", undefined, head)).data.length, 3);
    await api.call("PATCH", `/district/announcements/${now.data.id}`, { body: "تعديل" }, head);
    assert.deepEqual((await identity(second)).announcements.map(item => item.body), ["تعديل"]);
    await api.call("DELETE", `/district/announcements/${now.data.id}`, undefined, head);
    assert.deepEqual((await identity(first)).announcements, []);
  });

  test("occasions: add, show by date or by hand, prefer by priority, stop, remove and restore", async () => {
    const today = riyadhDate();
    const [, month, day] = today.split("-").map(Number);
    const schedule = { type: "gregorian", start: { month, day }, end: { month, day }, year: null };
    const add = (name: string, extra: object = {}) => api.call("POST", "/district/occasions", { name, schedule, phrase: "عبارة", priority: 99, ...extra }, head);
    const one = await add("مناسبة اليوم");
    assert.equal(one.status, 201);
    assert.deepEqual([(await identity(first)).occasion?.name, (await identity(head)).occasion?.name], ["مناسبة اليوم", "مناسبة اليوم"]);
    const two = await add("أعلى أولوية", { priority: 100 });
    assert.equal((await identity(first)).occasion?.name, "أعلى أولوية");
    await api.call("PATCH", `/district/occasions/${one.data.id}`, { mode: "on" }, head);
    assert.equal((await identity(first)).occasion?.name, "مناسبة اليوم", "shown by hand comes first");
    for (const item of [one, two]) await api.call("PATCH", `/district/occasions/${item.data.id}`, { mode: "off" }, head);
    assert.notEqual((await identity(first)).occasion?.priority, 99);
    await api.call("DELETE", `/district/occasions/${one.data.id}`, undefined, head);
    assert.equal((await api.call("POST", `/district/occasions/${one.data.id}/restore`, {}, head)).data.name, "مناسبة اليوم");
    assert.equal((await add("س", { schedule: { type: "hijri", start: { month: 13, day: 1 }, end: { month: 1, day: 1 } } })).status, 422);
    assert.equal((await add("س", { primary: "red" })).status, 422);
    assert.equal((await identity(first)).appearance.theme, "navy", "an occasion never touches her look");
  });

  test("the school calendar is the admin's, and refuses dates that end before they start", async () => {
    const { data } = await api.call("GET", "/district/identity", undefined, head);
    const [year] = data.years;
    const events = [...year.events, { kind: "finals", start: "2027-06-13", end: "2027-06-24" }];
    assert.equal((await api.call("PATCH", `/district/years/${year.id}`, { events }, head)).data.events.length, year.events.length + 1);
    assert.equal((await api.call("PATCH", `/district/years/${year.id}`, { terms: [{ label: "ف", start: "2027-02-01", end: "2027-01-01" }] }, head)).status, 422);
    const next = await api.call("POST", "/district/years", { hijri: "1449-1450", gregorian: "2027-2028", terms: [{ label: "الأول", start: "2027-08-22", end: "2028-01-06" }] }, head);
    assert.equal(next.status, 201);
    assert.equal((await api.call("DELETE", `/district/years/${next.data.id}`, undefined, head)).status, 200);
    assert.equal((await identity(first)).years.length, 1);
  });

  test("dates: weeks, holidays and occasions as the calendars give them", () => {
    const years = [DEFAULT_ACADEMIC_YEAR];
    const occasions = DEFAULT_OCCASIONS.map(item => ({ ...item, shiftDays: 0 }));
    const nameOn = (date: string) => occasionOn(occasions, date, years)?.occasion.name ?? null;
    assert.deepEqual([schoolDay(years, "2026-08-23").week, schoolDay(years, "2027-01-07").week], [1, 19], "19 study weeks: the autumn break is not counted");
    assert.deepEqual([schoolDay(years, "2026-11-24").week, schoolDay(years, "2026-11-24").holiday], [null, "إجازة الخريف"]);
    assert.deepEqual([schoolDay(years, "2027-01-17").term, schoolDay(years, "2027-01-17").week], ["الفصل الدراسي الثاني", 1]);
    assert.equal(schoolDay(years, "2029-01-01").hijri, "");
    assert.deepEqual(["2026-09-23", "2027-02-08", "2027-02-22", "2027-03-09", "2027-05-15", "2027-05-16", "2027-01-02"].map(nameOn),
      ["اليوم الوطني السعودي", "شهر رمضان المبارك", "يوم التأسيس السعودي", "عيد الفطر المبارك", "يوم عرفة", "عيد الأضحى المبارك", null]);
    const ramadan = occasions.find(item => item.key === "ramadan")!;
    assert.equal(nextDates(ramadan, "2027-01-02", years)?.start, "2027-02-08");
    assert.equal(nextDates({ ...ramadan, shiftDays: 1 }, "2027-01-02", years)?.start, "2027-02-09", "moved by the official announcement");
    assert.equal(nextDates(occasions.find(item => item.key === "quality")!, "2027-01-02", years)?.start, "2027-11-11", "the second Thursday of November");
    assert.deepEqual(normalizeAppearance(null), DEFAULT_APPEARANCE);
  });
});
