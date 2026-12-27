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
const playedSongIds = new Set();
if (!localStorage.getItem("alleluia-initialized")) {
    songs = [0, 1, 2, 3, 4, 5].map((n) => ({ id: crypto.randomUUID(), part: [parts[0], parts[1], parts[3], parts[4], parts[9], parts[10]][n], title: samples[n], composer: "Sample title", notes: "" }));
    localStorage.setItem("alleluia-songs", JSON.stringify(songs)); localStorage.setItem("alleluia-initialized", "1");
}
let meditationSongs = [];
try { meditationSongs = JSON.parse(localStorage.getItem("alleluia-meditation-songs")) || []; } catch { meditationSongs = []; }
let meditationOrder = [], meditationIndex = -1, meditationShuffle = false, meditationSmart = false, meditationQueue = [], editingMeditationId = null;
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
function dailyReflection(date, season) {
    const reflections = {
        Advent: [
            "Stay awake in hope, making room in your heart for Christ.",
            "Prepare the way of the Lord through patience, prayer, and kindness.",
            "Let the promise of Christ's coming renew your hope today.",
            "Watch for God's presence in the quiet moments of this day."
        ],
        Christmas: [
            "The Word became flesh and made his home among us.",
            "Receive the light of Christ and share it with someone today.",
            "In the child of Bethlehem, God draws near to every home.",
            "May the joy of Christ's birth bring peace to your heart."
        ],
        Lent: [
            "Return to the Lord with a sincere heart and renewed trust.",
            "Make space for prayer, generosity, and reconciliation today.",
            "Walk with Christ in the desert, trusting God one step at a time.",
            "Choose one small act of mercy and offer it with love."
        ],
        Easter: [
            "Christ is risen; let hope take root in the choices you make today.",
            "Carry the joy of the Resurrection into the lives you meet.",
            "The risen Christ brings new life even into difficult places.",
            "Give thanks for a sign of new life, however small, today."
        ],
        "Ordinary Time": [
            "Meet Christ in the ordinary work and encounters of today.",
            "Let the Gospel shape one choice you make today.",
            "Offer your daily work and relationships to God with gratitude.",
            "Make time to listen for God's voice in the middle of the day."
        ]
    };
    const start = new Date(date.getFullYear(), 0, 0);
    const dayNumber = Math.floor((date - start) / 86400000);
    const options = reflections[season] || reflections["Ordinary Time"];
    return options[(dayNumber - 1) % options.length];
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
    reflection = dailyReflection(now, season);
    $("celebration").textContent = title; $("reflection").textContent = reflection; $("season").textContent = season;
    $("date").textContent = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}
async function updateOfficialLiturgy() {
    const today = new Date();
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const url = `https://www.liturgyoffice.org.uk/Calendar/${today.getFullYear()}/${monthNames[today.getMonth()]}.shtml`;
    try {
        const response = await fetch(url);
        if (!response.ok) return;
        const html = await response.text();
        const doc = new DOMParser().parseFromString(html, "text/html");
        const rows = [...doc.querySelectorAll("tr")];
        const row = rows.find(tr => {
            const cells = [...tr.querySelectorAll("th, td")];
            return cells.length >= 3 && Number(cells[1].textContent.trim()) === today.getDate();
        });
        if (!row) return;
        const cells = [...row.querySelectorAll("th, td")];
        const celebration = cells[2].textContent.replace(/\s+/g, " ").trim();
        if (!celebration) return;
        const season = celebration.match(/Advent|Christmas|Lent|Easter|Ordinary Time/i)?.[0] || $("season").textContent;
        $("celebration").textContent = celebration;
        $("season").textContent = season;
        $("reflection").textContent = dailyReflection(today, season);
    } catch (error) {
        console.info("Using the built-in liturgical season while the official calendar is unavailable.", error);
    }
}
document.getElementById("copyright-year").textContent = new Date().getFullYear();
const audio = $("audio"); let active = null, url = null, editing = null, request = 0;
const meditationAudio = $("meditation-audio"); let meditationUrl = null, meditationRequest = 0;
function confirmPlaybackSwitch(targetAudio) {
    const otherAudio = targetAudio === audio ? meditationAudio : audio;
    if (otherAudio.paused || otherAudio.ended) return true;
    if (!window.confirm("Another player is currently playing. Stop it and start this track?")) return false;
    otherAudio.pause();
    return true;
}
const meditationFileCache = new Map();
function updateSliderFill(slider) {
    const min = Number(slider.min) || 0;
    const max = Number(slider.max) || 100;
    const value = Number(slider.value) || 0;
    const percent = Math.max(0, Math.min(100, (value - min) / (max - min) * 100));
    slider.style.setProperty("--slider-fill", `${percent}%`);
}

function setupVolume(player, sliderId, muteId, storageKey, label) {
    const slider = $(sliderId), mute = $(muteId);
    const stored = Number(localStorage.getItem(storageKey));
    player.volume = Number.isFinite(stored) ? Math.max(0, Math.min(1, stored)) : 0.8;
    slider.value = String(Math.round(player.volume * 100));
    updateSliderFill(slider);
    let previousVolume = player.volume || 0.8;
    function updateIcon() {
        const isMuted = player.muted || player.volume === 0;
        const icon = isMuted ? "fa-volume-xmark" : player.volume < 0.5 ? "fa-volume-low" : "fa-volume-high";
        mute.innerHTML = `<i class="fa-solid ${icon}" aria-hidden="true"></i>`;
        mute.setAttribute("aria-label", (isMuted ? "Unmute " : "Mute ") + label);
        mute.title = isMuted ? "Unmute" : "Mute";
    }
    slider.oninput = () => {
        player.volume = Number(slider.value) / 100;
        updateSliderFill(slider);
        player.muted = player.volume === 0;
        if (player.volume > 0) previousVolume = player.volume;
        localStorage.setItem(storageKey, String(player.volume)); updateIcon();
    };
    mute.onclick = () => {
        if (player.muted || player.volume === 0) { player.muted = false; player.volume = previousVolume; slider.value = String(Math.round(previousVolume * 100)); updateSliderFill(slider); }
        else { previousVolume = player.volume; player.muted = true; }
        localStorage.setItem(storageKey, String(player.volume)); updateIcon();
    };
    updateIcon();
}
setupVolume(audio, "volume", "mute", "alleluia-mass-volume", "Mass player");
setupVolume(meditationAudio, "meditation-volume", "meditation-mute", "alleluia-meditation-volume", "meditation player");
function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const value = Math.floor(seconds);
    return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}
function updateTimeline() {
    const progress = $("progress"), duration = audio.duration;
    $("elapsed").textContent = formatTime(audio.currentTime);
    if (Number.isFinite(duration) && duration > 0) {
        progress.value = String(Math.round(audio.currentTime / duration * 1000));
        updateSliderFill(progress);
        progress.disabled = false;
        $("duration").textContent = formatTime(duration);
    } else {
        progress.value = "0"; updateSliderFill(progress); progress.disabled = true;
        $("duration").textContent = "0:00";
    }
}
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
                const part = document.createElement("div"); part.className = "part";
                const partName = document.createElement("span"); partName.textContent = p; part.append(partName);
                   if (p === "Kyrie") {
                    const note = document.createElement("small"); note.className = "part-badge";
                    note.textContent = "right after priest absolution..."; part.append(note);
                }
                if (p === "Lamb of God") {
                    const note = document.createElement("small"); note.className = "part-badge";
                    note.textContent = "right after offer of peace..."; part.append(note);
                }
                  if (p === "Offertory") {
                    const note = document.createElement("small"); note.className = "part-badge";
                    note.textContent = "right after the prayer of the priest after prayer of the faithful..."; part.append(note);
                }
                if (p === "Gloria") {
                    const note = document.createElement("small"); note.className = "part-badge";
                    note.textContent = "right after Kyrie."; part.append(note);
                }
                if (p === "Gospel Acclamation") {
                    const note = document.createElement("small"); note.className = "part-badge";
                    note.textContent = "Play right after the second reading."; part.append(note);
                }
                if (p.includes("Prayer")) {
                    const badge = document.createElement("small"); badge.className = "part-badge";
                    badge.textContent = "The priest invites to say Our Father"; part.append(badge);
                }
                if (p.includes("Memorial Acclamation")) {
                    const badge = document.createElement("small"); badge.className = "part-badge";
                    badge.textContent = "The priest says 'The mystery of faith'"; part.append(badge);
                }
                if (p.includes("Holy, Holy (Sanctus)")) {
                    const badge = document.createElement("small"); badge.className = "part-badge";
                    badge.textContent = "The priest invites to sing the Sanctus"; part.append(badge);
                }
                 if (p.includes("Recessional Hymn")) {
                    const badge = document.createElement("small"); badge.className = "part-badge";
                    badge.textContent = "right after the final blessing"; part.append(badge);
                }

                const info = document.createElement("div"); info.className = "song";
                const b = document.createElement("b"); b.textContent = s ? s.title : "No song assigned"; info.append(b);
                if (s) info.append(document.createTextNode(s.composer || "Audio program"));
                const btn = document.createElement("button"); btn.className = "play"; btn.textContent = s && s.hasAudio ? "▶ Play" : "Add audio"; btn.setAttribute("aria-label", s ? "Play " + s.title : "Add audio for " + p);
                if (s) btn.dataset.songId = String(s.id);
                if (s && s.hasAudio && playedSongIds.has(s.id)) {
                    btn.classList.add("is-played");
                    btn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Played';
                    btn.setAttribute("aria-label", s.title + " has been played. Play again");
                }
                if (p === "Responsorial Psalm") {
                    btn.disabled = true;
                    btn.setAttribute("aria-label", "Responsorial Psalm playback unavailable");
                } else if (s && s.hasAudio) {
                    ready++;
                    btn.onclick = () => active && active.id === s.id && !audio.paused ? openPlayer() : play(s);
                } else btn.onclick = () => openEditor(s, p);
                row.append(part, info, btn);
                group.append(row);
                
                if (p === "Great Amen") {
                    btn.disabled = true;
                    btn.setAttribute("aria-label", "Great Amen playback unavailable");
                } else if (s && s.hasAudio) {
                    ready++;
                    btn.onclick = () => active && active.id === s.id && !audio.paused ? openPlayer() : play(s);
                } else btn.onclick = () => openEditor(s, p);
                row.append(part, info, btn);
                group.append(row);
            });
        }); root.append(group);
    });
    $("count").textContent = ready + " audio tracks ready";
    renderEdits();
    renderMeditation();
}
function saveMeditation() { localStorage.setItem("alleluia-meditation-songs", JSON.stringify(meditationSongs)); }
function renderMeditation() {
    const root = $("meditation-list"); root.replaceChildren();
    const playlist = meditationSongs;
    if (playlist.length && !meditationQueue.length) meditationQueue = playlist.map(song => song.id);
    $("meditation-count").textContent = `${playlist.length} ${playlist.length === 1 ? "song" : "songs"}`;
    ["meditation-shuffle", "meditation-previous", "meditation-toggle", "meditation-next"].forEach(id => $(id).disabled = playlist.length === 0);
    if (!playlist.length) {
        const empty = document.createElement("p"); empty.className = "playlist-empty"; empty.textContent = "Your meditation playlist is empty. Add a hymn above."; root.append(empty); return;
    }
    playlist.forEach((song, index) => {
        const row = document.createElement("div"); row.className = "meditation-row" + (meditationQueue[meditationIndex] === song.id ? " is-current" : "");
        row.tabIndex = 0;
        row.setAttribute("role", "group");
        row.setAttribute("aria-label", song.title + ". Press Enter or Space to play.");
        row.onclick = event => { if (!event.target.closest("button")) startMeditation(song.id); };
        row.onkeydown = event => {
            if ((event.key === "Enter" || event.key === " ") && !event.target.closest("button")) {
                event.preventDefault();
                startMeditation(song.id);
            }
        };
        const number = document.createElement("span"); number.className = "meditation-number"; number.textContent = String(index + 1).padStart(2, "0");
        const info = document.createElement("div"); info.className = "meditation-song-info";
        const title = document.createElement("strong"); title.textContent = song.title;
        const detail = document.createElement("span"); detail.textContent = song.composer || "Meditation hymn"; info.append(title, detail);
        const playButton = document.createElement("button"); playButton.type = "button"; playButton.className = "playlist-row-play"; playButton.textContent = "\u25B6"; playButton.title = "Play hymn"; playButton.setAttribute("aria-label", "Play " + song.title); playButton.onclick = () => startMeditation(song.id);
        const edit = document.createElement("button"); edit.type = "button"; edit.className = "playlist-edit"; edit.textContent = "\u270E"; edit.title = "Edit hymn"; edit.setAttribute("aria-label", "Edit " + song.title);
        edit.onclick = () => openMeditationForm(song);
        const remove = document.createElement("button"); remove.type = "button"; remove.className = "playlist-remove"; remove.textContent = "\u{1F5D1}"; remove.title = "Remove hymn"; remove.setAttribute("aria-label", "Remove " + song.title + " from playlist"); remove.onclick = async () => {
            if (meditationQueue.includes(song.id)) { meditationRequest++; meditationAudio.pause(); meditationAudio.removeAttribute("src"); meditationQueue = meditationQueue.filter(id => id !== song.id); if (meditationIndex >= meditationQueue.length) meditationIndex = meditationQueue.length - 1; }
            try { await storeFile(song.id, null); meditationFileCache.delete(song.id); } catch { }
            meditationSongs = meditationSongs.filter(item => item.id !== song.id); saveMeditation(); renderMeditation();
        };
        const up = document.createElement("button"); up.type = "button"; up.className = "playlist-order"; up.textContent = "\u2191"; up.title = "Move up"; up.disabled = index === 0; up.setAttribute("aria-label", "Move " + song.title + " up"); up.onclick = () => moveMeditationSong(index, -1);
        const down = document.createElement("button"); down.type = "button"; down.className = "playlist-order"; down.textContent = "\u2193"; down.title = "Move down"; down.disabled = index === playlist.length - 1; down.setAttribute("aria-label", "Move " + song.title + " down"); down.onclick = () => moveMeditationSong(index, 1);
        row.append(number, info, playButton, edit, up, down, remove); root.append(row);
    });
}
function moveMeditationSong(index, direction) {
    const target = index + direction; if (target < 0 || target >= meditationSongs.length) return;
    [meditationSongs[index], meditationSongs[target]] = [meditationSongs[target], meditationSongs[index]];
    saveMeditation(); renderMeditation();
}
function shuffledQueue(ids, smart = false) {
    const result = [...ids];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}
function showMeditationSong(song, file, token, autoplay) {
    if (token !== meditationRequest) return;
    if (autoplay && !confirmPlaybackSwitch(meditationAudio)) return;
    if (!file) { $("meditation-status").textContent = "PLAYBACK ERROR"; $("meditation-message").textContent = "Audio file missing for " + song.title + "."; return; }
    audio.pause();
    meditationAudio.pause(); if (meditationUrl) URL.revokeObjectURL(meditationUrl); meditationUrl = URL.createObjectURL(file); meditationAudio.src = meditationUrl;
    $("meditation-now").textContent = song.title; $("meditation-detail").textContent = song.composer || "Meditation hymn";
    $("meditation-status").textContent = autoplay ? "NOW PLAYING" : "READY TO PLAY";
    $("meditation-toggle").innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i>'; $("meditation-toggle").setAttribute("aria-label", "Play"); $("meditation-toggle").title = "Play";
    $("meditation-progress").disabled = true; $("meditation-progress").value = "0"; $("meditation-elapsed").textContent = "0:00"; $("meditation-duration").textContent = "0:00";
    renderMeditation();
    if (autoplay) meditationAudio.play().catch(error => { $("meditation-status").textContent = "TAP PLAY TO CONTINUE"; $("meditation-message").textContent = "The browser blocked automatic playback: " + error.message; });
}
function loadMeditationSong(id, autoplay = true) {
    if (autoplay && !confirmPlaybackSwitch(meditationAudio)) return;
    const song = meditationSongs.find(s => s.id === id); if (!song) return;
    const token = ++meditationRequest;
    const cached = meditationFileCache.get(song.id);
    if (cached) { showMeditationSong(song, cached, token, autoplay); return; }
    getFile(song.id).then(file => { if (file) meditationFileCache.set(song.id, file); showMeditationSong(song, file, token, autoplay); })
        .catch(error => { if (token === meditationRequest) { $("meditation-status").textContent = "PLAYBACK ERROR"; $("meditation-message").textContent = error.message; } });
}
function startMeditation(id, mode = "normal") {
    const ids = meditationSongs.map(song => song.id);
    if (!ids.length) return;
    if (!meditationAudio.paused && !meditationAudio.ended) {
        const currentId = meditationQueue[meditationIndex];
        if (id === currentId) return;
        if (!window.confirm("A meditation hymn is playing. Switch to the selected hymn?")) return;
        meditationAudio.pause();
    }
    if (!confirmPlaybackSwitch(meditationAudio)) return;
    meditationShuffle = mode !== "normal"; meditationSmart = mode === "smart";
    $("meditation-shuffle").classList.toggle("is-active", meditationShuffle);
    $("meditation-shuffle").setAttribute("aria-pressed", String(meditationShuffle));
    meditationQueue = meditationShuffle ? shuffledQueue(ids, meditationSmart) : [...ids];
    for (const songId of ids) getFile(songId).then(file => { if (file) meditationFileCache.set(songId, file); }).catch(() => { });
    meditationIndex = meditationQueue.indexOf(id); if (meditationIndex < 0) meditationIndex = 0;
    renderMeditation(); loadMeditationSong(meditationQueue[meditationIndex]);
}
function advanceMeditation(direction) {
    if (!meditationQueue.length) return;
    if (!confirmPlaybackSwitch(meditationAudio)) return;
    const next = meditationIndex + direction;
    if (direction > 0 && next >= meditationQueue.length) { $("meditation-status").textContent = "PLAYLIST FINISHED"; meditationAudio.pause(); return; }
    if (next < 0) return;
    meditationIndex = next; renderMeditation(); loadMeditationSong(meditationQueue[meditationIndex]);
}
$("meditation-form").onsubmit = async event => {
    event.preventDefault();
    const title = $("meditation-title-input").value.trim(), file = $("meditation-file-input").files[0];
    if (!title || (!file && !editingMeditationId)) return;
    const id = editingMeditationId || crypto.randomUUID();
    try {
        if (file) { await storeFile(id, file); meditationFileCache.set(id, file); }
        const song = meditationSongs.find(item => item.id === id);
        if (song) { song.title = title; song.composer = $("meditation-composer-input").value.trim(); }
        else meditationSongs.push({ id, title, composer: $("meditation-composer-input").value.trim() });
        saveMeditation(); renderMeditation(); $("meditation-form").reset(); editingMeditationId = null; $("meditation-message").textContent = "Meditation hymn saved."; $("meditation-dialog").close();
    } catch (error) { $("meditation-message").textContent = "Could not add hymn: " + error.message; }
};
function openMeditationForm(song = null) {
    editingMeditationId = song?.id || null;
    $("meditation-form").reset(); $("meditation-message").textContent = "";
    $("meditation-title-input").value = song?.title || ""; $("meditation-composer-input").value = song?.composer || "";
    $("meditation-form-title").textContent = song ? "Edit meditation hymn" : "Add a meditation hymn";
    $("meditation-form-description").textContent = song ? "Update the hymn details or choose replacement audio." : "Add a track and its audio file to your personal playlist.";
    $("meditation-file-input").required = !song;
    $("meditation-dialog").showModal();
}
$("open-meditation-form").onclick = () => openMeditationForm();
$("cancel-meditation").onclick = () => { editingMeditationId = null; $("meditation-dialog").close(); };
async function play(s) {
    if (!confirmPlaybackSwitch(audio)) return;
    openPlayer();
    const token = ++request;
    try {
        const file = await getFile(s.id); if (token !== request) return;
        if (!file) throw Error("Audio file missing. Please attach it again.");
        if (!confirmPlaybackSwitch(audio)) return;
        meditationAudio.pause();
        audio.pause(); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(file); audio.src = url; active = s;
        $("now").textContent = s.title; $("detail").textContent = s.part; $("toggle").disabled = false;
        $("rewind").disabled = false; $("forward").disabled = false;
        $("progress").disabled = true; $("progress").value = "0";
        $("elapsed").textContent = "0:00"; $("duration").textContent = "0:00";
        await audio.play();
    } catch (e) { $("status").textContent = "PLAYBACK ERROR"; $("detail").textContent = e.message; }
}
const playerDialog = $("player-dialog");
const closePlayerButton = $("close-player");
let playerCloseTimer;
document.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || !active || audio.paused || playerDialog.open) return;
    if (button.classList.contains("play") && button.dataset.songId === String(active.id)) return;
    if (!window.confirm("A track is still playing. Stop playback and continue?")) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
    }
    audio.pause();
}, true);
function openPlayer() {
    clearTimeout(playerCloseTimer);
    playerDialog.classList.remove("closing");
    if (!playerDialog.open) {
        playerDialog.classList.remove("is-visible");
        playerDialog.classList.remove("is-positioned");
        playerDialog.style.left = "50%";
        playerDialog.style.top = "50%";
        playerDialog.style.right = "auto";
        playerDialog.style.bottom = "auto";
        playerDialog.showModal();
        requestAnimationFrame(() => playerDialog.classList.add("is-visible"));
    } else {
        playerDialog.classList.add("is-visible");
    }
    playerDialog.classList.add("is-draggable");
    closePlayerButton.hidden = false;
}
let dragState = null;
playerDialog.addEventListener("pointerdown", event => {
    if (event.target.closest("button, input, audio")) return;
    const rect = playerDialog.getBoundingClientRect();
    dragState = { pointerId: event.pointerId, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
    playerDialog.classList.add("is-positioned");
    playerDialog.style.left = `${rect.left}px`;
    playerDialog.style.top = `${rect.top}px`;
    playerDialog.classList.add("is-dragging");
    playerDialog.setPointerCapture(event.pointerId);
});
playerDialog.addEventListener("pointermove", event => {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    const margin = 32;
    const maxX = Math.max(margin, window.innerWidth - playerDialog.offsetWidth - margin);
    const maxY = Math.max(margin, window.innerHeight - playerDialog.offsetHeight - margin);
    const x = Math.max(margin, Math.min(maxX, event.clientX - dragState.offsetX));
    const y = Math.max(margin, Math.min(maxY, event.clientY - dragState.offsetY));
    playerDialog.style.left = `${x}px`;
    playerDialog.style.top = `${y}px`;
});
function stopPlayerDrag(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    dragState = null;
    playerDialog.classList.remove("is-dragging");
}
playerDialog.addEventListener("pointerup", stopPlayerDrag);
playerDialog.addEventListener("pointercancel", stopPlayerDrag);
function closePlayerWithFade() {
    clearTimeout(playerCloseTimer);
    playerDialog.classList.add("closing");
    playerCloseTimer = setTimeout(() => {
        playerDialog.close();
        playerDialog.classList.remove("closing", "is-visible");
    }, 3000);
}
closePlayerButton.onclick = () => {
    clearTimeout(playerCloseTimer);
    playerDialog.close();
    playerDialog.classList.remove("closing", "is-visible");
};
function syncCurrentPlayingButton(isPlaying) {
    document.querySelectorAll(".play.is-currently-playing").forEach(button => {
        button.classList.remove("is-currently-playing");
        button.querySelector(".currently-playing-badge")?.remove();
    });
    if (isPlaying && active) {
        document.querySelectorAll(".play").forEach(button => {
            if (button.dataset.songId === String(active.id)) {
                button.classList.add("is-currently-playing");
                const badge = document.createElement("span");
                badge.className = "currently-playing-badge";
                badge.setAttribute("aria-hidden", "true");
                badge.innerHTML = '<span class="currently-playing-badge-text">Currently playing</span>';
                button.append(badge);
            }
        });
    }
}
audio.onplay = () => { meditationAudio.pause(); openPlayer(); playerDialog.classList.remove("is-paused"); playerDialog.classList.add("is-playing"); $("status").textContent = "NOW PLAYING"; $("toggle").innerHTML = '<i class="fa-solid fa-pause" aria-hidden="true"></i>'; $("toggle").setAttribute("aria-label", "Pause"); $("toggle").title = "Pause"; syncCurrentPlayingButton(true); };
audio.onpause = () => { syncCurrentPlayingButton(false); playerDialog.classList.remove("is-playing"); if (!audio.ended) { playerDialog.classList.add("is-paused"); $("status").textContent = "PAUSED"; } else playerDialog.classList.remove("is-paused"); $("toggle").innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i>'; $("toggle").setAttribute("aria-label", "Play"); $("toggle").title = "Play"; if (playerDialog.open) closePlayerButton.hidden = false; };
audio.onended = () => {
    if (active) {
        playedSongIds.add(active.id);
        render();
    }
    playerDialog.classList.remove("is-playing", "is-paused"); $("status").textContent = "FINISHED"; closePlayerWithFade();
};
audio.ontimeupdate = updateTimeline;
audio.onloadedmetadata = updateTimeline;
$("progress").oninput = () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = Number($("progress").value) / 1000 * audio.duration;
        updateSliderFill($("progress"));
        $("elapsed").textContent = formatTime(audio.currentTime);
    }
};
meditationAudio.addEventListener("timeupdate", () => {
    if (!meditationQueue.length) return;
    const progress = $("meditation-progress"), duration = meditationAudio.duration;
    $("meditation-elapsed").textContent = formatTime(meditationAudio.currentTime);
    if (Number.isFinite(duration) && duration > 0) { progress.value = String(Math.round(meditationAudio.currentTime / duration * 1000)); progress.disabled = false; $("meditation-duration").textContent = formatTime(duration); }
});
meditationAudio.addEventListener("loadedmetadata", () => {
    if (!meditationQueue.length) return;
    $("meditation-duration").textContent = formatTime(meditationAudio.duration); $("meditation-progress").disabled = false;
});
meditationAudio.addEventListener("play", () => {
    audio.pause();
    if (!meditationQueue.length) return;
    $("meditation-status").textContent = "NOW PLAYING"; $("meditation-toggle").innerHTML = '<i class="fa-solid fa-pause" aria-hidden="true"></i>'; $("meditation-toggle").setAttribute("aria-label", "Pause"); $("meditation-toggle").title = "Pause";
});
meditationAudio.addEventListener("pause", () => {
    if (!meditationQueue.length || meditationAudio.ended) return;
    $("meditation-toggle").innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i>'; $("meditation-toggle").setAttribute("aria-label", "Play"); $("meditation-toggle").title = "Play";
});
meditationAudio.addEventListener("ended", () => { if (meditationQueue.length) advanceMeditation(1); });
$("meditation-toggle").onclick = async () => {
    if (!meditationQueue.length) return;
    if (meditationAudio.paused) {
        if (!confirmPlaybackSwitch(meditationAudio)) return;
        try { await meditationAudio.play(); }
        catch (error) { $("meditation-status").textContent = "PLAYBACK ERROR"; $("meditation-message").textContent = "Could not resume playback: " + error.message; }
    } else {
        meditationAudio.pause();
        $("meditation-status").textContent = "PAUSED";
    }
};
$("meditation-previous").onclick = () => { if (meditationAudio.currentTime > 3) meditationAudio.currentTime = 0; else advanceMeditation(-1); };
$("meditation-next").onclick = () => advanceMeditation(1);
$("meditation-shuffle").onclick = () => {
    const currentId = meditationQueue[meditationIndex] || meditationSongs[0]?.id;
    if (!currentId) return;
    meditationShuffle = !meditationShuffle;
    meditationSmart = false;
    const ids = meditationSongs.map(song => song.id);
    if (meditationShuffle) {
        meditationQueue = [currentId, ...shuffledQueue(ids.filter(id => id !== currentId))];
    } else {
        const currentPosition = ids.indexOf(currentId);
        meditationQueue = [...ids.slice(currentPosition), ...ids.slice(0, currentPosition)];
    }
    meditationIndex = 0;
    $("meditation-shuffle").classList.toggle("is-active", meditationShuffle);
    $("meditation-shuffle").setAttribute("aria-pressed", String(meditationShuffle));
    renderMeditation();
};
$("meditation-progress").oninput = () => { if (Number.isFinite(meditationAudio.duration) && meditationAudio.duration > 0) { meditationAudio.currentTime = Number($("meditation-progress").value) / 1000 * meditationAudio.duration; $("meditation-elapsed").textContent = formatTime(meditationAudio.currentTime); } };
$("toggle").onclick = async () => { if (audio.paused) { if (!confirmPlaybackSwitch(audio)) return; try { await audio.play(); } catch (error) { $("status").textContent = "PLAYBACK ERROR"; $("detail").textContent = error.message; } } else audio.pause(); };
$("rewind").onclick = () => { if (Number.isFinite(audio.duration)) audio.currentTime = Math.max(0, audio.currentTime - 10); };
$("forward").onclick = () => { if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration, audio.currentTime + 10); };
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
liturgy(); updateOfficialLiturgy(); render();
const liturgyDateKeyFor = date => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
let liturgyDateKey = liturgyDateKeyFor(new Date());
function refreshLiturgyIfDateChanged() {
    const todayKey = liturgyDateKeyFor(new Date());
    if (todayKey === liturgyDateKey) return;
    liturgyDateKey = todayKey;
    liturgy();
    updateOfficialLiturgy();
}
function scheduleLiturgyRefresh() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    setTimeout(() => {
        refreshLiturgyIfDateChanged();
        scheduleLiturgyRefresh();
    }, midnight.getTime() - now.getTime() + 1000);
}
scheduleLiturgyRefresh();
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshLiturgyIfDateChanged();
});
