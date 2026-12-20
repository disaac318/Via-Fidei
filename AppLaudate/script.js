"use strict";
const $ = id => document.getElementById(id);
const groups = [
    ["Introductory Rites", ["Entrance Hymn", "Kyrie", "Gloria"]],
    ["Liturgy of the Word", ["Responsorial Psalm", "Gospel Acclamation"]],
    ["Liturgy of the Eucharist", ["Offertory", "Holy, Holy (Sanctus)", "Memorial Acclamation", "Great Amen"]],
    ["Communion Rite", ["Lord’s Prayer", "Lamb of God", "Communion Hymn"]],
    ["Concluding Rites", ["Recessional Hymn"]]
];
const parts = groups.flatMap(g => g[1]);
const samples = ["O Come, O Come, Emmanuel", "Kyrie eleison", "Responsorial Psalm", "Gospel Acclamation", "The Lord’s Prayer", "Lamb of God"];
let songs = [];
try { songs = JSON.parse(localStorage.getItem("alleluia-songs")) || []; } catch { }
if (!localStorage.getItem("alleluia-initialized")) {
    songs = [0, 1, 2, 3, 4, 5].map((n) => ({ id: crypto.randomUUID(), part: [parts[0], parts[1], parts[3], parts[4], parts[9], parts[10]][n], title: samples[n], composer: "Sample title", notes: "" }));
    localStorage.setItem("alleluia-songs", JSON.stringify(songs)); localStorage.setItem("alleluia-initialized", "1");
}
function save() { localStorage.setItem("alleluia-songs", JSON.stringify(songs)); render(); }
const db = new Promise((resolve, reject) => {
    const r = indexedDB.open("alleluia-audio", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
});
async function storeFile(id, file) { const d = await db; return new Promise((res, rej) => { const t = d.transaction("files", "readwrite"); if (file) t.objectStore("files").put(file, id); else t.objectStore("files").delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function getFile(id) { const d = await db; return new Promise((res, rej) => { const r = d.transaction("files").objectStore("files").get(id); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
function day(y, m, d) { return new Date(y, m, d, 12); }
function add(d, n) { const a = new Date(d); a.setDate(a.getDate() + n); return a; }
function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), v = h + l - 7 * m + 114;
    return day(y, Math.floor(v / 31) - 1, v % 31 + 1);
}
function liturgy() {
    const now = new Date(), y = now.getFullYear(), today = day(y, now.getMonth(), now.getDate()), e = easter(y), a = day(y, 11, 25); a.setDate(a.getDate() - 21 - a.getDay());
    const same = (x, z) => x.getTime() === z.getTime();
    let season = "Ordinary Time", title = "Weekday in Ordinary Time", reflection = "The Church follows the public ministry of Christ and grows in discipleship.", color = "#386448";
    if (today >= a && today < day(y, 11, 25)) {
        season = "Advent"; color = "#62437d"; let week = Math.min(4, Math.floor((Date.UTC(y, now.getMonth(), now.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000 / 7) + 1);
        title = now.getDay() === 0 ? ["First", "Second", "Third", "Fourth"][week - 1] + " Sunday of Advent" : "Weekday of Advent";
        reflection = "We prepare our hearts for Christ’s coming, remembering the promise of salvation and looking forward in hope.";
    } else if (today >= day(y, 11, 25) || today <= add(day(y, 0, 6), 0)) {
        season = "Christmas"; color = "#876820"; title = same(today, day(y, 11, 25)) ? "The Nativity of the Lord" : "Christmas Season";
        reflection = "We celebrate the mystery of the Word made flesh and God’s presence among us.";
    } else if (today >= add(e, -46) && today < e) {
        season = "Lent"; color = "#62437d"; title = same(today, add(e, -46)) ? "Ash Wednesday" : now.getDay() === 0 ? "Sunday of Lent" : "Weekday of Lent";
        if (today >= add(e, -7)) title = same(today, add(e, -7)) ? "Palm Sunday" : "Holy Week";
        reflection = "We walk with Christ in prayer, repentance and charity as we prepare for Easter.";
    } else if (today >= e && today <= add(e, 49)) {
        season = "Easter"; color = "#876820"; title = same(today, e) ? "Easter Sunday" : same(today, add(e, 49)) ? "Pentecost Sunday" : "Easter Season";
        if (same(today, add(e, 49))) color = "#a33332";
        reflection = "We rejoice in the risen Christ and the new life of his Resurrection.";
    } else if (now.getDay() === 0) { title = "Sunday in Ordinary Time"; }
    document.documentElement.style.setProperty("--accent", color);
    $("celebration").textContent = title; $("reflection").textContent = reflection; $("season").textContent = season;
    $("date").textContent = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}
document.getElementById("copyright-year").textContent = new Date().getFullYear();
const audio = $("audio"); let active = null, url = null, editing = null, request = 0;
function render() {
    const root = $("program"); root.replaceChildren();
    let ready = 0;
    groups.forEach(([name, ps], i) => {
        const group = document.createElement("section"); group.className = "group";
        const h = document.createElement("h3"); const num = document.createElement("span"); num.className = "num"; num.textContent = "0" + (i + 1); h.append(num, document.createTextNode(name)); group.append(h);
        ps.forEach(p => {
            const list = songs.filter(s => s.part === p);
            (list.length ? list : [null]).forEach(s => {
                const row = document.createElement("div"); row.className = "row";
                const part = document.createElement("div"); part.className = "part"; part.textContent = p;
                const info = document.createElement("div"); info.className = "song";
                const b = document.createElement("b"); b.textContent = s ? s.title : "No song assigned"; info.append(b);
                if (s) info.append(document.createTextNode(s.composer || "Audio program"));
                const btn = document.createElement("button"); btn.className = "play"; btn.textContent = s && s.hasAudio ? "▶ Play" : "Add audio"; btn.setAttribute("aria-label", s ? "Play " + s.title : "Add audio for " + p);
                if (s && s.hasAudio) { ready++; btn.onclick = () => play(s); } else btn.onclick = () => openEditor(s, p);
                row.append(part, info, btn); group.append(row);
            });
        }); root.append(group);
    });
    $("count").textContent = ready + " audio tracks ready";
    renderEdits();
}
async function play(s) {
    const token = ++request;
    try {
        const file = await getFile(s.id); if (token !== request) return;
        if (!file) throw Error("Audio file missing. Please attach it again.");
        audio.pause(); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(file); audio.src = url; active = s;
        $("now").textContent = s.title; $("detail").textContent = s.part; $("toggle").disabled = false;
        await audio.play();
    } catch (e) { $("status").textContent = "PLAYBACK ERROR"; $("detail").textContent = e.message; }
}
audio.onplay = () => { $("status").textContent = "NOW PLAYING"; $("toggle").textContent = "Ⅱ"; };
audio.onpause = () => { $("status").textContent = "PAUSED"; $("toggle").textContent = "▶"; };
audio.onended = () => { $("status").textContent = "FINISHED"; };
$("toggle").onclick = () => { if (audio.paused) audio.play().catch(() => { }); else audio.pause(); };
parts.forEach(p => { const o = document.createElement("option"); o.value = p; o.textContent = p; $("part").append(o); });
function reset() { editing = null; $("songform").reset(); $("formtitle").textContent = "Add a song"; $("cancel").hidden = true; }
function openEditor(s, p) {
    reset(); if (s) { editing = s.id; $("title").value = s.title; $("composer").value = s.composer || ""; $("notes").value = s.notes || ""; $("formtitle").textContent = "Edit song"; $("cancel").hidden = false; }
    if (p) $("part").value = p;
    if (!$("editor").open) $("editor").showModal();
}
$("manage").onclick = () => openEditor(); $("close").onclick = () => $("editor").close(); $("cancel").onclick = reset;
$("songform").onsubmit = async e => {
    e.preventDefault(); const title = $("title").value.trim(); if (!title) return;
    const id = editing || crypto.randomUUID(), old = songs.find(s => s.id === id), file = $("file").files[0];
    try {
        if (file) await storeFile(id, file);
        const s = { id, title, part: $("part").value, composer: $("composer").value.trim(), notes: $("notes").value.trim(), hasAudio: !!file || !!old?.hasAudio };
        if (old) Object.assign(old, s); else songs.push(s);
        save(); reset(); $("message").textContent = "Song saved.";
    } catch (err) { $("message").textContent = "Could not save audio: " + err.message; }
};
function renderEdits() {
    const root = $("editlist"); root.replaceChildren();
    songs.forEach((s, i) => {
        const row = document.createElement("div"); row.className = "editrow"; const label = document.createElement("span"); label.textContent = s.title + " · " + s.part;
        function button(t, fn) { const b = document.createElement("button"); b.textContent = t; b.type = "button"; b.onclick = fn; row.append(b); }
        row.append(label); button("Edit", () => openEditor(s, s.part)); button("↑", () => { if (i) { [songs[i - 1], songs[i]] = [songs[i], songs[i - 1]]; save(); } }); button("Delete", async () => { if (!confirm("Remove " + s.title + "?")) return; try { await storeFile(s.id, null); songs = songs.filter(x => x.id !== s.id); if (active?.id === s.id) { request++; audio.pause(); audio.removeAttribute("src"); active = null; $("toggle").disabled = true; $("now").textContent = "Select a song to play"; $("status").textContent = "PLAYER READY"; $("detail").textContent = "Your Mass music program"; } save(); reset(); } catch (e) { $("message").textContent = e.message; } });
        root.append(row);
    });
}
function dataURL(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }
$("export").onclick = async () => {
    try {
        const entries = await Promise.all(songs.map(async s => ({ ...s, audio: s.hasAudio ? await dataURL(await getFile(s.id)) : null })));
        const u = URL.createObjectURL(new Blob([JSON.stringify(entries)], { type: "application/json" })); const a = document.createElement("a"); a.href = u; a.download = "mass-program.json"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
    } catch (e) { $("message").textContent = "Export failed: " + e.message; }
};
$("import").onchange = async () => {
    const f = $("import").files[0]; if (!f) return;
    try {
        const data = JSON.parse(await f.text()); if (!Array.isArray(data) || data.some(s => !s || typeof s.title !== "string" || !parts.includes(s.part) || s.audio && !/^data:audio\//i.test(s.audio))) throw Error("Invalid program file");
        if (!confirm("Replace the current program with this import?")) return;
        const incoming = [];
        for (const s of data) { const id = crypto.randomUUID(); if (s.audio) { const r = await fetch(s.audio); await storeFile(id, await r.blob()); } incoming.push({ id, title: s.title, part: s.part, composer: String(s.composer || ""), notes: String(s.notes || ""), hasAudio: !!s.audio }); }
        request++; audio.pause(); audio.removeAttribute("src"); active = null; $("toggle").disabled = true; $("now").textContent = "Select a song to play"; $("status").textContent = "PLAYER READY"; $("detail").textContent = "Your Mass music program";
        for (const s of songs) await storeFile(s.id, null);
        songs = incoming; save(); reset(); $("message").textContent = "Program imported.";
    } catch (e) { $("message").textContent = "Import failed: " + e.message; } finally { $("import").value = ""; }
};
liturgy(); render(); setInterval(liturgy, 60000);
