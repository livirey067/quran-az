(() => {
  "use strict";

  const API_BASE = "https://api.alquran.cloud/v1";
  const SITE_TITLE = "Qurani-Kərim • Коран (AZ / RU)";
  const QURAN_RAW_BASE = "https://raw.githubusercontent.com/fawazahmed0/quran-api/1/editions/";
  const QURAN_CDN_BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/";
  const ARABIC_EDITION = "ara-quranuthmanihaf";
  const SURAH_CACHE = "quran-az-surah-v1";
  const RUSSIAN_EDITION = "rus-elmirkuliev";
  const RUSSIAN_CACHE_BASE = `${API_BASE}/surah`;
  const META_KEY = "quran-az-meta";
  const READING_KEY = "quran-az-reading";
  const BOOKMARKS_KEY = "quran-az-bookmarks";
  const SETTINGS_KEY = "quran-az-settings";

  const state = {
    surahs: [],
    surah: null,
    surahNumber: 1,
    script: "latin",
    showArabic: true,
    fontSize: 17,
    bookmarks: []
  };
  let loadGeneration = 0;

  const $ = (selector) => document.querySelector(selector);
  const elements = {
    menuButton: $("#menuButton"),
    closeMenu: $("#closeMenu"),
    panel: $("#surahPanel"),
    backdrop: $("#panelBackdrop"),
    surahList: $("#surahList"),
    surahSearch: $("#surahSearch"),
    surahTitle: $("#surahTitle"),
    surahArabicName: $("#surahArabicName"),
    surahNumber: $("#surahNumber"),
    ayahList: $("#ayahList"),
    status: $("#status"),
    ayahJump: $("#ayahJump"),
    ayahNumber: $("#ayahNumber"),
    themeButton: $("#themeButton"),
    arabicToggle: $("#arabicToggle"),
    fontDecrease: $("#fontDecrease"),
    fontIncrease: $("#fontIncrease"),
    continueButton: $("#continueButton"),
    continueLabel: $("#continueLabel"),
    bookmarksButton: $("#bookmarksButton"),
    bookmarksDialog: $("#bookmarksDialog"),
    closeBookmarks: $("#closeBookmarks"),
    bookmarkList: $("#bookmarkList")
  };

  const cyrillicMap = {
    "Ə": "Ә", "ə": "ә", "Ö": "Ө", "ö": "ө", "Ü": "Ү", "ü": "ү",
    "Ğ": "Ғ", "ğ": "ғ", "Ç": "Ч", "ç": "ч", "Ş": "Ш", "ş": "ш",
    "I": "Ы", "ı": "ы", "İ": "И", "i": "и", "C": "Ҹ", "c": "ҹ",
    "G": "Ҝ", "g": "ҝ", "H": "Һ", "h": "һ", "Y": "Ј", "y": "ј",
    "J": "Ж", "j": "ж", "X": "Х", "x": "х", "Q": "Г", "q": "г",
    "A": "А", "a": "а", "B": "Б", "b": "б", "D": "Д", "d": "д",
    "E": "Е", "e": "е", "F": "Ф", "f": "ф", "K": "К", "k": "к",
    "L": "Л", "l": "л", "M": "М", "m": "м", "N": "Н", "n": "н",
    "O": "О", "o": "о", "P": "П", "p": "п", "R": "Р", "r": "р",
    "S": "С", "s": "с", "T": "Т", "t": "т", "V": "В", "v": "в",
    "U": "У", "u": "у", "W": "В", "w": "в", "Z": "З", "z": "з"
  };

  function transliterate(text) {
    return Array.from(text, (char) => cyrillicMap[char] ?? char).join("");
  }

  function readJSON(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function openPanel() {
    elements.panel.classList.add("open");
    elements.backdrop.classList.add("open");
    elements.panel.setAttribute("aria-hidden", "false");
    elements.menuButton.setAttribute("aria-expanded", "true");
  }

  function closePanel() {
    elements.panel.classList.remove("open");
    elements.backdrop.classList.remove("open");
    elements.panel.setAttribute("aria-hidden", "true");
    elements.menuButton.setAttribute("aria-expanded", "false");
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const settings = readJSON(SETTINGS_KEY, {});
    settings.theme = theme;
    writeJSON(SETTINGS_KEY, settings);
    document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#101916" : "#e9f3ec";
  }

  function setFontSize(size) {
    state.fontSize = Math.max(14, Math.min(24, size));
    document.documentElement.style.setProperty("--ayah-size", `${state.fontSize}px`);
    const settings = readJSON(SETTINGS_KEY, {});
    settings.fontSize = state.fontSize;
    writeJSON(SETTINGS_KEY, settings);
  }

  async function fetchJSON(url) {
    const response = await fetch(url, { cache: "no-cache" });
    if (!response.ok) throw new Error(`API xətası: ${response.status}`);
    return response.json();
  }

  function showLoadingStatus() {
    elements.status.innerHTML = '<div class="spinner"></div><span>Surə yüklənir...</span>';
    elements.status.hidden = false;
  }

  async function getSurahMeta() {
    const cached = readJSON(META_KEY, null);
    if (cached?.length === 114) return cached;
    showLoadingStatus();
    try {
      const data = await fetchJSON("https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/info.min.json");
      if (!Array.isArray(data?.chapters) || data.chapters.length !== 114) {
        throw new Error("CDN surə siyahısı dəstəklənmir");
      }
      const chapters = data.chapters.map((chapter) => ({
        number: Number(chapter.chapter),
        englishName: chapter.name,
        englishNameTranslation: chapter.englishname,
        name: chapter.arabicname,
        numberOfAyahs: chapter.verses?.length,
        revelationType: chapter.revelation
      }));
      if (chapters.some((chapter) =>
        !Number.isInteger(chapter.number) || !chapter.englishName ||
        !chapter.englishNameTranslation || !chapter.name ||
        !Number.isInteger(chapter.numberOfAyahs))) {
        throw new Error("CDN surə siyahısının formatı dəstəklənmir");
      }
      writeJSON(META_KEY, chapters);
      return chapters;
    } catch {
      const data = await fetchJSON(`${API_BASE}/surah`);
      if (data?.status !== "OK" || !Array.isArray(data.data)) throw new Error("Surə siyahısı yüklənmədi");
      writeJSON(META_KEY, data.data);
      return data.data;
    }
  }

  async function getCachedSurah(number) {
    if (!("caches" in window)) return null;
    try {
      const cache = await caches.open(SURAH_CACHE);
      const response = await cache.match(`${API_BASE}/surah/${number}/editions/quran-uthmani,az.mammadaliyev`);
      return response ? response.json() : null;
    } catch {
      return null;
    }
  }

  async function getCachedRussianSurah(number) {
    if (!("caches" in window)) return null;
    try {
      const cache = await caches.open(SURAH_CACHE);
      const response = await cache.match(`${RUSSIAN_CACHE_BASE}/${number}/editions/ru.kuliev`);
      return response ? response.json() : null;
    } catch {
      return null;
    }
  }

  async function cacheRussianSurah(number, data) {
    if (!("caches" in window)) return;
    try {
      const cache = await caches.open(SURAH_CACHE);
      const url = `${RUSSIAN_CACHE_BASE}/${number}/editions/ru.kuliev`;
      await cache.put(url, new Response(JSON.stringify(data), {
        headers: { "Content-Type": "application/json" }
      }));
    } catch (error) {
      console.warn("Russian translation cache is unavailable", error);
    }
  }

  async function fetchAPISurah(number) {
    const url = `${API_BASE}/surah/${number}/editions/quran-uthmani,az.mammadaliyev`;
    const response = await fetch(url, { cache: "no-cache" });
    if (!response.ok) throw new Error(`Surə yüklənmədi: ${response.status}`);
    const data = await response.clone().json();
    if (!getAyahs(data)) throw new Error("API məlumat formatı dəstəklənmir");
    await cacheSurah(number, data, response.clone());
    return data;
  }

  async function cacheSurah(number, data, response = null) {
    if (!("caches" in window)) return;
    try {
      const cache = await caches.open(SURAH_CACHE);
      const url = `${API_BASE}/surah/${number}/editions/quran-uthmani,az.mammadaliyev`;
      const cachedResponse = response ?? new Response(JSON.stringify(data), {
        headers: { "Content-Type": "application/json" }
      });
      await cache.put(url, cachedResponse);
    } catch (error) {
      console.warn("Surah cache is unavailable", error);
    }
  }

  async function fetchEditionSurah(number, baseURL) {
    const translationURL = `${baseURL}aze-vasimmammadaliy/${number}.json`;
    const arabicURL = `${baseURL}${ARABIC_EDITION}/${number}.json`;
    const [translationData, arabicData] = await Promise.all([
      fetchJSON(translationURL),
      fetchJSON(arabicURL)
    ]);
    const translationVerses = translationData?.chapter ?? translationData?.data?.chapter;
    const arabicVerses = arabicData?.chapter ?? arabicData?.data?.chapter;
    if (!Array.isArray(translationVerses) || !Array.isArray(arabicVerses) ||
        translationVerses.length === 0 || translationVerses.length !== arabicVerses.length) {
      throw new Error("CDN mənbəyindən surə məlumatı alınmadı");
    }

    const translationAyahs = [];
    const arabicAyahs = [];
    for (let index = 0; index < translationVerses.length; index += 1) {
      const translationVerse = translationVerses[index];
      const arabicVerse = arabicVerses[index];
      const numberInSurah = Number(translationVerse.verse);
      if (!Number.isInteger(numberInSurah) || numberInSurah !== Number(arabicVerse.verse) ||
          typeof translationVerse.text !== "string" ||
          typeof arabicVerse.text !== "string") {
        throw new Error("CDN məlumat formatı dəstəklənmir");
      }
      translationAyahs.push({ numberInSurah, text: translationVerse.text });
      arabicAyahs.push({ numberInSurah, text: arabicVerse.text });
    }

    return {
      data: [
        { identifier: "quran-uthmani", ayahs: arabicAyahs },
        { identifier: "az.mammadaliyev", ayahs: translationAyahs }
      ]
    };
  }

  function normalizeRussianSurah(data, expectedCount) {
    const verses = data?.chapter ?? data?.data?.chapter ??
      data?.data?.find?.((edition) => edition.identifier === "ru.kuliev")?.ayahs ??
      data?.data?.ayahs ?? data?.ayahs;
    if (!Array.isArray(verses) || verses.length !== expectedCount) {
      throw new Error("Russian translation format is not supported");
    }

    const ayahs = verses.map((verse, index) => {
      const numberInSurah = Number(verse.verse ?? verse.numberInSurah);
      if (numberInSurah !== index + 1 || typeof verse.text !== "string" || !verse.text.trim()) {
        throw new Error("Russian translation format is not supported");
      }
      return { numberInSurah, text: verse.text };
    });
    return { data: [{ identifier: "ru.kuliev", ayahs }] };
  }

  async function fetchRussianEdition(number, source, expectedCount) {
    const data = await fetchJSON(source(number));
    return normalizeRussianSurah(data, expectedCount);
  }

  async function fetchRussianSurah(number, expectedCount) {
    try {
      return await fetchRussianEdition(
        number,
        (surahNumber) => `${QURAN_RAW_BASE}${RUSSIAN_EDITION}/${surahNumber}.json`,
        expectedCount
      );
    } catch {
      try {
        return await fetchRussianEdition(
          number,
          (surahNumber) => `${QURAN_CDN_BASE}${RUSSIAN_EDITION}/${surahNumber}.json`,
          expectedCount
        );
      } catch {
        return fetchRussianEdition(
          number,
          (surahNumber) => `${API_BASE}/surah/${surahNumber}/editions/ru.kuliev`,
          expectedCount
        );
      }
    }
  }

  async function fetchFallbackSurah(number) {
    try {
      return await fetchEditionSurah(number, QURAN_RAW_BASE);
    } catch {
      try {
        return await fetchEditionSurah(number, QURAN_CDN_BASE);
      } catch {
        return fetchAPISurah(number);
      }
    }
  }

  function getAyahs(data) {
    if (!Array.isArray(data?.data)) return null;
    const arabic = data.data.find((edition) => edition.identifier === "quran-uthmani");
    const translation = data.data.find((edition) => edition.identifier === "az.mammadaliyev");
    if (!arabic?.ayahs || !translation?.ayahs) return null;
    return translation.ayahs.map((ayah, index) => ({
      numberInSurah: ayah.numberInSurah,
      translation: ayah.text,
      arabic: arabic.ayahs[index]?.text ?? ""
    }));
  }

  function renderSurahList(filter = "") {
    const needle = filter.trim().toLocaleLowerCase("az");
    const filtered = state.surahs.filter((surah) => {
      const haystack = `${surah.number} ${surah.englishName} ${surah.englishNameTranslation} ${surah.name}`.toLocaleLowerCase("az");
      return haystack.includes(needle);
    });

    elements.surahList.innerHTML = filtered.map((surah) => `
      <button class="surah-item ${surah.number === state.surahNumber ? "active" : ""}" type="button" data-surah="${surah.number}">
        <span class="surah-index">${surah.number}</span>
        <span class="surah-item-name">
          <strong>${escapeHTML(surah.englishName)}</strong>
          <small>${escapeHTML(surah.englishNameTranslation || "")}</small>
        </span>
        <span class="surah-item-arabic" dir="rtl">${escapeHTML(surah.name)}</span>
      </button>
    `).join("");
  }

  function bookmarkKey(numberInSurah) {
    return `${state.surahNumber}:${numberInSurah}`;
  }

  function isBookmarked(numberInSurah) {
    return state.bookmarks.some((item) => item.key === bookmarkKey(numberInSurah));
  }

  function renderAyahs(ayahs) {
    elements.ayahList.innerHTML = ayahs.map((ayah) => {
      const key = bookmarkKey(ayah.numberInSurah);
      const saved = isBookmarked(ayah.numberInSurah);
      return `
        <section class="ayah-card" id="ayah-${ayah.numberInSurah}" data-ayah="${ayah.numberInSurah}">
          ${elements.arabicToggle.getAttribute("aria-pressed") === "true"
            ? `<p class="arabic-text" dir="rtl">${escapeHTML(ayah.arabic)}</p>`
            : ""}
          <p class="translation">${escapeHTML(state.script === "cyrillic" ? transliterate(ayah.translation) : ayah.translation)}</p>
          <div class="ayah-meta">${state.surahNumber} : ${ayah.numberInSurah}</div>
          <button class="bookmark ${saved ? "saved" : ""}" type="button" data-bookmark="${escapeHTML(key)}" aria-label="${saved ? "Əlfəcini sil" : "Əlfəcinə əlavə et"}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg>
          </button>
        </section>
      `;
    }).join("");
  }

  function escapeHTML(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function updateReading(numberInSurah) {
    const reading = { surah: state.surahNumber, ayah: numberInSurah };
    writeJSON(READING_KEY, reading);
    elements.continueLabel.textContent = `${state.surah?.englishName || "Surə"} · ayə ${numberInSurah}`;
    elements.continueButton.hidden = false;
  }

  async function loadSurah(number, preferredAyah = null) {
    number = Number(number);
    if (!Number.isInteger(number) || number < 1 || number > 114) return;
    const generation = ++loadGeneration;
    closePanel();
    state.surahNumber = number;
    state.surah = state.surahs.find((item) => item.number === number) ?? null;
    elements.status.hidden = true;
    elements.ayahList.innerHTML = "";
    elements.surahNumber.textContent = number;
    elements.surahTitle.textContent = state.surah?.englishName || `Surə ${number}`;
    elements.surahArabicName.textContent = state.surah?.name || "";
    elements.ayahNumber.max = state.surah?.numberOfAyahs || "";
    renderSurahList(elements.surahSearch.value);
    document.title = SITE_TITLE;

    try {
      let cached = await getCachedSurah(number);
      if (generation !== loadGeneration) return;
      let ayahs = getAyahs(cached);
      if (!ayahs) {
        showLoadingStatus();
        cached = await fetchFallbackSurah(number);
        if (generation !== loadGeneration) return;
        ayahs = getAyahs(cached);
        if (ayahs) await cacheSurah(number, cached);
      }
      if (!ayahs) throw new Error("Surə məlumatı yüklənmədi");
      if (state.script === "russian") {
        let russianData = await getCachedRussianSurah(number);
        if (generation !== loadGeneration) return;
        let russianAyahs = null;
        try {
          russianAyahs = normalizeRussianSurah(russianData, ayahs.length).data[0].ayahs;
        } catch {
          russianAyahs = null;
        }
        if (!russianAyahs) {
          showLoadingStatus();
          russianData = await fetchRussianSurah(number, ayahs.length);
          if (generation !== loadGeneration) return;
          russianAyahs = russianData.data[0].ayahs;
          await cacheRussianSurah(number, russianData);
        }
        ayahs = ayahs.map((ayah, index) => ({
          ...ayah,
          translation: russianAyahs[index].text
        }));
      }
      if (generation !== loadGeneration) return;
      state.surah = { ...state.surah, ayahs };
      renderAyahs(ayahs);
      elements.status.hidden = true;
      if (preferredAyah) {
        requestAnimationFrame(() => jumpToAyah(preferredAyah));
      } else {
        updateReading(1);
      }
    } catch (error) {
      if (generation !== loadGeneration) return;
      console.error("Surah could not be loaded", error);
      elements.status.innerHTML = "<span>Surəni yükləmək mümkün olmadı. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.</span>";
    }
  }

  function jumpToAyah(number) {
    const card = document.querySelector(`[data-ayah="${number}"]`);
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "start" });
    card.classList.add("highlight");
    window.setTimeout(() => card.classList.remove("highlight"), 1400);
    updateReading(Number(number));
  }

  function toggleArabic() {
    const pressed = elements.arabicToggle.getAttribute("aria-pressed") !== "true";
    elements.arabicToggle.setAttribute("aria-pressed", String(pressed));
    const settings = readJSON(SETTINGS_KEY, {});
    settings.showArabic = pressed;
    writeJSON(SETTINGS_KEY, settings);
    if (state.surah?.ayahs) renderAyahs(state.surah.ayahs);
  }

  function toggleBookmark(key) {
    const existing = state.bookmarks.find((item) => item.key === key);
    if (existing) {
      state.bookmarks = state.bookmarks.filter((item) => item.key !== key);
    } else {
      const [surahNumber, ayahNumber] = key.split(":").map(Number);
      const card = document.querySelector(`[data-ayah="${ayahNumber}"]`);
      const translation = card?.querySelector(".translation")?.textContent || "";
      state.bookmarks.push({
        key,
        surah: surahNumber,
        ayah: ayahNumber,
        surahName: state.surahs.find((item) => item.number === surahNumber)?.englishName || `Surə ${surahNumber}`,
        translation
      });
    }
    writeJSON(BOOKMARKS_KEY, state.bookmarks);
    if (state.surah?.ayahs) renderAyahs(state.surah.ayahs);
  }

  function renderBookmarks() {
    if (!state.bookmarks.length) {
      elements.bookmarkList.innerHTML = '<div class="bookmark-empty">Hələ əlfəcin yoxdur.</div>';
      return;
    }
    elements.bookmarkList.innerHTML = state.bookmarks
      .slice()
      .sort((a, b) => a.surah - b.surah || a.ayah - b.ayah)
      .map((item) => `
        <button class="bookmark-item" type="button" data-open-bookmark="${item.surah}:${item.ayah}">
          <strong>${escapeHTML(item.surahName)} · ayə ${item.ayah}</strong>
          <span>${escapeHTML(item.translation)}</span>
        </button>
      `).join("");
  }

  function bindEvents() {
    elements.menuButton.addEventListener("click", openPanel);
    elements.closeMenu.addEventListener("click", closePanel);
    elements.backdrop.addEventListener("click", closePanel);
    elements.surahSearch.addEventListener("input", (event) => renderSurahList(event.target.value));

    elements.surahList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-surah]");
      if (button) loadSurah(button.dataset.surah);
    });

    elements.themeButton.addEventListener("click", () => {
      setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });

    elements.fontDecrease.addEventListener("click", () => setFontSize(state.fontSize - 1));
    elements.fontIncrease.addEventListener("click", () => setFontSize(state.fontSize + 1));

    document.querySelectorAll("[data-script]").forEach((button) => {
      button.addEventListener("click", () => {
        if (state.script === button.dataset.script) return;
        document.querySelectorAll("[data-script]").forEach((item) => item.classList.remove("active"));
        button.classList.add("active");
        state.script = button.dataset.script;
        const settings = readJSON(SETTINGS_KEY, {});
        settings.script = state.script;
        writeJSON(SETTINGS_KEY, settings);
        const reading = readJSON(READING_KEY, null);
        loadSurah(state.surahNumber, reading?.surah === state.surahNumber ? reading.ayah : null);
      });
    });

    elements.arabicToggle.addEventListener("click", toggleArabic);

    elements.ayahJump.addEventListener("submit", (event) => {
      event.preventDefault();
      const number = Number(elements.ayahNumber.value);
      if (number >= 1) jumpToAyah(number);
    });

    elements.ayahList.addEventListener("click", (event) => {
      const bookmark = event.target.closest("[data-bookmark]");
      if (bookmark) toggleBookmark(bookmark.dataset.bookmark);
    });

    elements.ayahList.addEventListener("click", (event) => {
      const card = event.target.closest(".ayah-card");
      if (!card) return;
      updateReading(Number(card.dataset.ayah));
    });

    elements.continueButton.addEventListener("click", () => {
      const reading = readJSON(READING_KEY, null);
      if (reading) loadSurah(reading.surah, reading.ayah);
    });

    elements.bookmarksButton.addEventListener("click", () => {
      renderBookmarks();
      elements.bookmarksDialog.showModal();
    });
    elements.closeBookmarks.addEventListener("click", () => elements.bookmarksDialog.close());
    elements.bookmarksDialog.addEventListener("click", (event) => {
      if (event.target === elements.bookmarksDialog) elements.bookmarksDialog.close();
    });
    elements.bookmarkList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-open-bookmark]");
      if (!button) return;
      const [surah, ayah] = button.dataset.openBookmark.split(":").map(Number);
      elements.bookmarksDialog.close();
      loadSurah(surah, ayah);
    });

    window.addEventListener("scroll", () => {
      const cards = [...document.querySelectorAll(".ayah-card")];
      let nearest = null;
      let nearestTop = Infinity;
      for (const card of cards) {
        const top = Math.abs(card.getBoundingRect?.().top ?? card.getBoundingClientRect().top - 140);
        if (top < nearestTop) {
          nearestTop = top;
          nearest = card;
        }
      }
      if (nearest) updateReading(Number(nearest.dataset.ayah), false);
    }, { passive: true });
  }

  async function init() {
    const settings = readJSON(SETTINGS_KEY, {});
    state.script = ["cyrillic", "russian"].includes(settings.script) ? settings.script : "latin";
    state.showArabic = settings.showArabic !== false;
    state.fontSize = Number(settings.fontSize) || 17;
    state.bookmarks = readJSON(BOOKMARKS_KEY, []);
    setFontSize(state.fontSize);

    const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    setTheme(settings.theme || preferredTheme);
    elements.arabicToggle.setAttribute("aria-pressed", String(state.showArabic));
    document.querySelectorAll("[data-script]").forEach((button) => {
      button.classList.toggle("active", button.dataset.script === state.script);
    });

    bindEvents();

    try {
      state.surahs = await getSurahMeta();
      elements.status.hidden = true;
      renderSurahList();
      const reading = readJSON(READING_KEY, null);
      if (reading?.surah) {
        elements.continueLabel.textContent = `${state.surahs.find((item) => item.number === reading.surah)?.englishName || "Surə"} · ayə ${reading.ayah}`;
        elements.continueButton.hidden = false;
      }
      await loadSurah(reading?.surah || 1);
    } catch (error) {
      elements.status.innerHTML = `<span>${escapeHTML(error.message || "Məlumat yüklənmədi")}</span>`;
      elements.status.hidden = false;
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  init();
})();
