(() => {
  "use strict";

  const API_BASE = "https://api.alquran.cloud/v1";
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
  const AYAH_COUNTS = [7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6];
  const RECITERS = [
    {
      id: "ar.alafasy",
      audioDirectory: "Alafasy_128kbps",
      name: ["Mişari Rəşid əl-Əfasi", "Мишари Рәшид әл-Әфаси", "Мишари Рашид аль-Афаси"]
    },
    {
      id: "ar.husary",
      audioDirectory: "Husary_128kbps",
      name: ["Mahmud Xəlil əl-Hüsəri", "Маһмуд Хәлил әл-Һүсәри", "Махмуд Халиль аль-Хусари"]
    },
    {
      id: "ar.abdurrahmaansudais",
      audioDirectory: "Abdurrahmaan_As-Sudais_192kbps",
      name: ["Əbdürrəhman əs-Sudeys", "Әбдүррәһман әс-Судејс", "Абдуррахман ас-Судайс"]
    }
  ];

  const state = {
    surahs: [],
    surah: null,
    surahNumber: 1,
    script: "latin",
    showArabic: true,
    fontSize: 17,
    bookmarks: [],
    reciter: "ar.alafasy"
  };
  let loadGeneration = 0;
  let scriptChangeGeneration = 0;
  let activeAudio = null;
  let audioGeneration = 0;
  let audioSegments = null;
  let toastTimer = 0;
  let toastHideTimer = 0;
  const audio = new Audio();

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
    bookmarkList: $("#bookmarkList"),
    brandTitle: $("#brandTitle"),
    brandSubtitle: $("#brandSubtitle"),
    surahListEyebrow: $("#surahListEyebrow"),
    surahListTitle: $("#surahListTitle"),
    continueText: $("#continueText"),
    surahMeaning: $("#surahMeaning"),
    scriptSelector: $("#scriptSelector"),
    arabicToggleText: $("#arabicToggleText"),
    ayahJumpLabel: $("#ayahJumpLabel"),
    ayahJumpButton: $("#ayahJumpButton"),
    statusText: $("#statusText"),
    bookmarksEyebrow: $("#bookmarksEyebrow"),
    bookmarksTitle: $("#bookmarksTitle"),
    reciterLabel: $("#reciterLabel"),
    reciterSelect: $("#reciterSelect"),
    toast: $("#toast")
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

  const i18n = {
    latin: {
      pageTitle: "Qurani-Kərim",
      description: "Azərbaycan dilində Müqəddəs Quran",
      headerTitle: "Qurani-Kərim",
      headerSubtitle: "Müqəddəs Quran",
      listPrefix: "QURAN •",
      listTitle: "Surələr",
      search: "Ad və ya nömrə ilə axtar",
      menu: "Surələr menyusu",
      closeMenu: "Menyunu bağla",
      fontDecrease: "Şrift ölçüsünü azalt",
      fontIncrease: "Şrift ölçüsünü artır",
      theme: "Mövzunu dəyiş",
      scriptSelector: "Tərcümə dili",
      scriptNames: ["Azərbaycanca (Latın)", "Azərbaycanca (Kiril)", "Rusca"],
      arabic: "Ərəbcə",
      ayahJump: "Ayəyə keç:",
      ayahJumpButton: "Ayəyə keç",
      continue: "Oxumağa davam et",
      progressAyah: "ayə",
      loading: "Surə yüklənir...",
      loadError: "Surəni yükləmək mümkün olmadı. İnternet bağlantınızı yoxlayıb yenidən cəhd edin.",
      dataError: "Məlumat yüklənmədi",
      ayahs: "Ayələr",
      bookmarksButton: "Seçilmiş ayələr",
      bookmarksEyebrow: "Yadda saxlanmışlar",
      bookmarksTitle: "Əlfəcinlər",
      closeBookmarks: "Bağla",
      bookmarkAdd: "Əlfəcinə əlavə et",
      bookmarkRemove: "Əlfəcini sil",
      bookmarkEmpty: "Hələ əlfəcin yoxdur.",
      share: "Paylaş",
      copied: "Ayə mətni kopyalandı",
      copyError: "Mətni kopyalamaq mümkün olmadı",
      audioPlay: "Ayəni dinlə",
      audioPause: "Dinləməni dayandır",
      audioError: "Ayənin səsini yükləmək mümkün olmadı",
      reciter: "Qari",
      reciters: RECITERS.map((reciter) => reciter.name[0])
    },
    cyrillic: {
      pageTitle: "Гурани-Кәрим",
      description: "Азәрбајҹан дилиндә Мүгәддәс Гуран",
      headerTitle: "Гурани-Кәрим",
      headerSubtitle: "Мүгәддәс Гуран",
      listPrefix: "ГУРАН •",
      listTitle: "Сурәләр",
      search: "Ад вә ја нөмрә илә ахтар",
      menu: "Сурәләр менјусу",
      closeMenu: "Менјуну бағла",
      fontDecrease: "Шрифт өлчүсүнү азалт",
      fontIncrease: "Шрифт өлчүсүнү артыр",
      theme: "Мөвзуну дәјиш",
      scriptSelector: "Тәрҹүмә дили",
      scriptNames: ["Азәрбајҹанҹа (Латын)", "Азәрбајҹанҹа (Кирил)", "Русҹа"],
      arabic: "Әрәбҹә",
      ayahJump: "Ајәјә кеч:",
      ayahJumpButton: "Ајәјә кеч",
      continue: "Охумаға давам ет",
      progressAyah: "ајә",
      loading: "Сурә јүкләнир...",
      loadError: "Сурәни јүкләмәк мүмкүн олмады. Интернет әлагәсини јохлајыб јенидән ҹәһд един.",
      dataError: "Мә’лумат јүкләнмәди",
      ayahs: "Ајәләр",
      bookmarksButton: "Сечилмиш ајәләр",
      bookmarksEyebrow: "Јадда сахланмышлар",
      bookmarksTitle: "Әлфәҹинләр",
      closeBookmarks: "Бағла",
      bookmarkAdd: "Әлфәҹинә әлавә ет",
      bookmarkRemove: "Әлфәҹини сил",
      bookmarkEmpty: "Һәлә әлфәҹин јохдур.",
      share: "Пајлаш",
      copied: "Ајә мәтни копијаланды",
      copyError: "Мәтни копијалаш мүмкүн олмады",
      audioPlay: "Ајәни динлә",
      audioPause: "Динләмәни дајандыр",
      audioError: "Ајәнин сәсини јүкләмәк мүмкүн олмады",
      reciter: "Гари",
      reciters: RECITERS.map((reciter) => reciter.name[1])
    },
    russian: {
      pageTitle: "Священный Коран",
      description: "Священный Коран. Перевод Эльмира Кулиева",
      headerTitle: "Священный Коран",
      headerSubtitle: "Перевод Эльмира Кулиева",
      listPrefix: "КОРАН •",
      listTitle: "Суры",
      search: "Поиск по названию или номеру",
      menu: "Список сур",
      closeMenu: "Закрыть меню",
      fontDecrease: "Уменьшить размер шрифта",
      fontIncrease: "Увеличить размер шрифта",
      theme: "Сменить тему",
      scriptSelector: "Язык перевода",
      scriptNames: ["Азербайджанский (латиница)", "Азербайджанский (кириллица)", "Русский"],
      arabic: "Арабский",
      ayahJump: "К аяту:",
      ayahJumpButton: "Перейти к аяту",
      continue: "Продолжить чтение",
      progressAyah: "аят",
      loading: "Загрузка суры...",
      loadError: "Не удалось загрузить суру. Проверьте подключение к интернету и попробуйте снова.",
      dataError: "Не удалось загрузить данные",
      ayahs: "Аяты",
      bookmarksButton: "Избранные аяты",
      bookmarksEyebrow: "Сохранённое",
      bookmarksTitle: "Закладки",
      closeBookmarks: "Закрыть",
      bookmarkAdd: "Добавить закладку",
      bookmarkRemove: "Удалить закладку",
      bookmarkEmpty: "Закладок пока нет.",
      share: "Поделиться",
      copied: "Текст аята скопирован",
      copyError: "Не удалось скопировать текст",
      audioPlay: "Слушать аят",
      audioPause: "Остановить чтение",
      audioError: "Не удалось загрузить аудио аята",
      reciter: "Чтец",
      reciters: RECITERS.map((reciter) => reciter.name[2])
    }
  };

  Object.keys(i18n.latin).forEach((key) => {
    const value = i18n.latin[key];
    i18n.cyrillic[key] = Array.isArray(value) ? value.map(transliterate) : transliterate(value);
  });
  i18n.cyrillic.share = "Пајлаш";
  i18n.cyrillic.scriptNames = ["Азәрбајҹанҹа (Латын)", "Азәрбајҹанҹа (Кирил)", "Русҹа"];
  i18n.cyrillic.copied = "Ајә мәтни копијаланды";
  i18n.cyrillic.reciter = "Гари";
  i18n.cyrillic.reciters = RECITERS.map((reciter) => reciter.name[1]);

  const surahNames = [
    ["əl-Fatihə", "Kitabı açan", "Аль-Фатиха", "Открывающая Коран"],
    ["əl-Bəqərə", "İnək", "Аль-Бакара", "Корова"],
    ["Ali-İmran", "İmran ailəsi", "Али Имран", "Семейство Имрана"],
    ["ən-Nisa", "Qadınlar", "Ан-Ниса", "Женщины"],
    ["əl-Maidə", "Süfrə", "Аль-Маида", "Трапеза"],
    ["əl-Ənam", "Davar", "Аль-Анам", "Скот"],
    ["əl-Əraf", "Sədd", "Аль-Араф", "Ограды"],
    ["əl-Ənfal", "Qənimətlər", "Аль-Анфаль", "Трофеи"],
    ["ət-Tövbə", "Tövbə", "Ат-Тауба", "Покаяние"],
    ["Yunus", "Yunus peyğəmbər", "Юнус", "Пророк Юнус"],
    ["Hud", "Hud peyğəmbər", "Худ", "Пророк Худ"],
    ["Yusuf", "Yusuf peyğəmbər", "Юсуф", "Пророк Юсуф"],
    ["ər-Rəd", "Göy gurultusu", "Ар-Раад", "Гром"],
    ["İbrahim", "İbrahim peyğəmbər", "Ибрахим", "Пророк Ибрахим"],
    ["əl-Hicr", "Hicr", "Аль-Хиджр", "Хиджр"],
    ["ən-Nəhl", "Bal arısı", "Ан-Нахль", "Пчёлы"],
    ["əl-İsra", "Gecə səfəri", "Аль-Исра", "Ночной перенос"],
    ["əl-Kəhf", "Mağara", "Аль-Кахф", "Пещера"],
    ["Məryəm", "Məryəm", "Марьям", "Марьям"],
    ["Ta-Ha", "Ta-Ha", "Та Ха", "Та Ха"],
    ["əl-Ənbiya", "Peyğəmbərlər", "Аль-Анбия", "Пророки"],
    ["əl-Həcc", "Həcc", "Аль-Хаджж", "Паломничество"],
    ["əl-Muminun", "Möminlər", "Аль-Муминун", "Верующие"],
    ["ən-Nur", "Nur", "Ан-Нур", "Свет"],
    ["əl-Furqan", "Fərqləndirən", "Аль-Фуркан", "Различение"],
    ["əş-Şuəra", "Şairlər", "Аш-Шуара", "Поэты"],
    ["ən-Nəml", "Qarışqalar", "Ан-Намль", "Муравьи"],
    ["əl-Qəsəs", "Əhvalat", "Аль-Касас", "Рассказ"],
    ["əl-Ənkəbut", "Hörümçək", "Аль-Анкабут", "Паук"],
    ["ər-Rum", "Rumlular", "Ар-Рум", "Римляне"],
    ["Loğman", "Loğman", "Лукман", "Лукман"],
    ["əs-Səcdə", "Səcdə", "Ас-Саджда", "Земной поклон"],
    ["əl-Əhzab", "Dəstələr", "Аль-Ахзаб", "Союзники"],
    ["Səba", "Səba", "Саба", "Саба"],
    ["Fatir", "Yaradan", "Фатыр", "Творец"],
    ["Ya-Sin", "Ya-Sin", "Йа Син", "Йа Син"],
    ["əs-Saffat", "Sıra ilə duranlar", "Ас-Саффат", "Выстроившиеся в ряды"],
    ["Sad", "Sad", "Сад", "Сад"],
    ["əz-Zumər", "Zümrələr", "Аз-Зумар", "Толпы"],
    ["Ğafir", "Bağışlayan", "Гафир", "Прощающий"],
    ["Fussilət", "Ətraflı izah edilmiş", "Фуссилат", "Разъяснены"],
    ["əş-Şura", "Məsləhətləşmə", "Аш-Шура", "Совещание"],
    ["əz-Zuxruf", "Qızıl bəzəklər", "Аз-Зухруф", "Украшения"],
    ["əd-Duxan", "Tüstü", "Ад-Духан", "Дым"],
    ["əl-Casiyə", "Diz çökmüş", "Аль-Джасия", "Коленопреклонённые"],
    ["əl-Əhqaf", "Qum təpələri", "Аль-Ахкаф", "Барханы"],
    ["Muhəmməd", "Muhəmməd peyğəmbər", "Мухаммад", "Пророк Мухаммад"],
    ["əl-Fəth", "Qələbə", "Аль-Фатх", "Победа"],
    ["əl-Hucurat", "Otaqlar", "Аль-Худжурат", "Комнаты"],
    ["Qaf", "Qaf", "Каф", "Каф"],
    ["əz-Zariyat", "Sovuran küləklər", "Аз-Зарият", "Рассеивающие"],
    ["ət-Tur", "Tur dağı", "Ат-Тур", "Гора"],
    ["ən-Nəcm", "Ulduz", "Ан-Наджм", "Звезда"],
    ["əl-Qəmər", "Ay", "Аль-Камар", "Месяц"],
    ["ər-Rəhman", "Mərhəmətli", "Ар-Рахман", "Милостивый"],
    ["əl-Vaqiə", "Qiyamət", "Аль-Вакиа", "Событие"],
    ["əl-Hədid", "Dəmir", "Аль-Хадид", "Железо"],
    ["əl-Mucadilə", "Mübahisə edən qadın", "Аль-Муджадиля", "Препирающаяся"],
    ["əl-Həşr", "Toplanma", "Аль-Хашр", "Сбор"],
    ["əl-Mumtəhənə", "İmtahana çəkilən", "Аль-Мумтахана", "Испытуемая"],
    ["əs-Saff", "Sıra", "Ас-Сафф", "Ряд"],
    ["əl-Cumuə", "Cümə", "Аль-Джума", "Пятница"],
    ["əl-Munafiqun", "Münafiqlər", "Аль-Мунафикун", "Лицемеры"],
    ["ət-Təğabun", "Qarşılıqlı aldanış", "Ат-Тагабун", "Взаимное обделение"],
    ["ət-Talaq", "Boşanma", "Ат-Талак", "Развод"],
    ["ət-Təhrim", "Qadağan etmə", "Ат-Тахрим", "Запрещение"],
    ["əl-Mulk", "Mülk", "Аль-Мульк", "Власть"],
    ["əl-Qələm", "Qələm", "Аль-Калям", "Письменная трость"],
    ["əl-Haqqə", "Haqq olan", "Аль-Хакка", "Неизбежное"],
    ["əl-Məaric", "Dərəcələr", "Аль-Мааридж", "Ступени"],
    ["Nuh", "Nuh peyğəmbər", "Нух", "Пророк Нух"],
    ["əl-Cinn", "Cinlər", "Аль-Джинн", "Джинны"],
    ["əl-Muzzəmmil", "Örtünüb bürünən", "Аль-Муззаммиль", "Закутавшийся"],
    ["əl-Muddəssir", "Bürünüb örtünən", "Аль-Муддассир", "Завернувшийся"],
    ["əl-Qiyamə", "Qiyamət", "Аль-Кияма", "Воскресение"],
    ["əl-İnsan", "İnsan", "Аль-Инсан", "Человек"],
    ["əl-Mursəlat", "Göndərilənlər", "Аль-Мурсалят", "Посылаемые"],
    ["ən-Nəbə", "Xəbər", "Ан-Наба", "Весть"],
    ["ən-Naziat", "Qoparıb çıxaranlar", "Ан-Назиат", "Вырывающие"],
    ["Əbəsə", "Qaşqabağını tökdü", "Абаса", "Нахмурился"],
    ["ət-Təkvir", "Bükülmə", "Ат-Таквир", "Скручивание"],
    ["əl-İnfitar", "Yarılma", "Аль-Инфитар", "Раскалывание"],
    ["əl-Mutaffifin", "Çəkidə aldadanlar", "Аль-Мутаффифин", "Обвешивающие"],
    ["əl-İnşiqaq", "Yarılma", "Аль-Иншикак", "Разверзнется"],
    ["əl-Buruc", "Bürclər", "Аль-Бурудж", "Созвездия"],
    ["ət-Tariq", "Gecə gələn", "Ат-Тарик", "Ночной путник"],
    ["əl-Əla", "Ən uca", "Аль-Аля", "Всевышний"],
    ["əl-Ğaşiyə", "Bürüyən", "Аль-Гашия", "Покрывающее"],
    ["əl-Fəcr", "Dan yeri", "Аль-Фаджр", "Заря"],
    ["əl-Bələd", "Şəhər", "Аль-Балад", "Город"],
    ["əş-Şəms", "Günəş", "Аш-Шамс", "Солнце"],
    ["əl-Leyl", "Gecə", "Аль-Лейль", "Ночь"],
    ["əd-Duha", "Səhər", "Ад-Духа", "Утро"],
    ["əş-Şərh", "Açılma", "Аш-Шарх", "Раскрытие"],
    ["ət-Tin", "Əncir", "Ат-Тин", "Смоковница"],
    ["əl-Ələq", "Laxtalanmış qan", "Аль-Аляк", "Сгусток крови"],
    ["əl-Qədr", "Qədr gecəsi", "Аль-Кадр", "Предопределение"],
    ["əl-Bəyyinə", "Aydın dəlil", "Аль-Баййина", "Ясное знамение"],
    ["əz-Zəlzələ", "Zəlzələ", "Аз-Зальзаля", "Сотрясение"],
    ["əl-Adiyat", "Çaparaq gedənlər", "Аль-Адият", "Скачущие"],
    ["əl-Qariə", "Qiyamət qoparan", "Аль-Кариа", "Великое бедствие"],
    ["ət-Təkasur", "Çoxluqla öyünmə", "Ат-Такасур", "Приумножение"],
    ["əl-Əsr", "Axşam çağı", "Аль-Аср", "Предвечернее время"],
    ["əl-Huməzə", "Dalda qeybət edən", "Аль-Хумаза", "Хулитель"],
    ["əl-Fil", "Fil", "Аль-Филь", "Слон"],
    ["Qureyş", "Qureyş", "Курайш", "Курайшиты"],
    ["əl-Maun", "Kiçik yardım", "Аль-Маун", "Подаяние"],
    ["əl-Kövsər", "Kövsər", "Аль-Каусар", "Изобилие"],
    ["əl-Kafirun", "Kafirlər", "Аль-Кафирун", "Неверующие"],
    ["ən-Nəsr", "Kömək", "Ан-Наср", "Помощь"],
    ["əl-Məsəd", "Xurma lifləri", "Аль-Масад", "Пальмовые волокна"],
    ["əl-İxlas", "İxlas", "Аль-Ихляс", "Искренность"],
    ["əl-Fələq", "Dan yeri", "Аль-Фаляк", "Рассвет"],
    ["ən-Nas", "İnsanlar", "Ан-Нас", "Люди"]
  ];

  function getSurahName(number) {
    const [azName, azMeaning, ruName, ruMeaning] = surahNames[number - 1] || [];
    if (state.script === "russian") return { name: ruName, meaning: ruMeaning };
    const name = state.script === "cyrillic" ? transliterate(azName) : azName;
    const meaning = state.script === "cyrillic" ? transliterate(azMeaning) : azMeaning;
    return { name, meaning };
  }

  function applyLanguage() {
    const text = i18n[state.script];
    document.documentElement.lang = state.script === "russian" ? "ru" : "az";
    document.title = text.pageTitle;
    document.querySelector('meta[name="description"]').content = text.description;
    elements.brandTitle.textContent = text.headerTitle;
    elements.brandSubtitle.textContent = text.headerSubtitle;
    elements.surahListEyebrow.textContent = text.listPrefix;
    elements.surahListTitle.textContent = text.listTitle;
    elements.surahSearch.placeholder = text.search;
    elements.surahSearch.setAttribute("aria-label", text.search);
    elements.surahList.setAttribute("aria-label", text.listTitle);
    elements.menuButton.setAttribute("aria-label", text.menu);
    elements.menuButton.title = text.menu;
    elements.closeMenu.setAttribute("aria-label", text.closeMenu);
    elements.closeMenu.title = text.closeMenu;
    elements.backdrop.setAttribute("aria-label", text.closeMenu);
    elements.fontDecrease.setAttribute("aria-label", text.fontDecrease);
    elements.fontDecrease.title = text.fontDecrease;
    elements.fontIncrease.setAttribute("aria-label", text.fontIncrease);
    elements.fontIncrease.title = text.fontIncrease;
    elements.themeButton.setAttribute("aria-label", text.theme);
    elements.themeButton.title = text.theme;
    elements.scriptSelector.setAttribute("aria-label", text.scriptSelector);
    elements.arabicToggleText.textContent = text.arabic;
    elements.arabicToggle.setAttribute("aria-label", text.arabic);
    elements.arabicToggle.title = text.arabic;
    elements.ayahJumpLabel.textContent = text.ayahJump;
    elements.ayahJumpButton.setAttribute("aria-label", text.ayahJumpButton);
    elements.ayahNumber.placeholder = state.script === "russian" ? "№" : "№";
    elements.continueText.textContent = text.continue;
    elements.continueButton.title = text.continue;
    elements.statusText.textContent = text.loading;
    elements.ayahList.setAttribute("aria-label", text.ayahs);
    elements.bookmarksButton.setAttribute("aria-label", text.bookmarksButton);
    elements.bookmarksButton.title = text.bookmarksButton;
    elements.bookmarksEyebrow.textContent = text.bookmarksEyebrow;
    elements.bookmarksTitle.textContent = text.bookmarksTitle;
    elements.reciterLabel.textContent = text.reciter;
    elements.reciterSelect.setAttribute("aria-label", text.reciter);
    elements.reciterSelect.title = text.reciter;
    elements.reciterSelect.innerHTML = RECITERS.map((reciter, index) =>
      `<option value="${reciter.id}">${escapeHTML(text.reciters[index])}</option>`
    ).join("");
    elements.reciterSelect.value = state.reciter;
    elements.closeBookmarks.setAttribute("aria-label", text.closeBookmarks);
    elements.closeBookmarks.title = text.closeBookmarks;
    document.querySelectorAll("[data-script]").forEach((button, index) => {
      button.textContent = text.scriptNames[index];
      button.setAttribute("aria-label", text.scriptNames[index]);
      button.title = text.scriptNames[index];
      button.setAttribute("aria-pressed", String(button.dataset.script === state.script));
      button.classList.toggle("active", button.dataset.script === state.script);
    });
    updateSurahHeading();
    updateReadingLabel();
  }

  function updateSurahHeading() {
    const surah = getSurahName(state.surahNumber);
    elements.surahTitle.textContent = surah.name || "";
    elements.surahMeaning.textContent = surah.meaning || "";
  }

  function updateReadingLabel() {
    const reading = readJSON(READING_KEY, null);
    if (!reading?.surah) return;
    const surah = getSurahName(reading.surah);
    elements.continueLabel.textContent = `${surah.name} • ${i18n[state.script].progressAyah} ${reading.ayah}`;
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
    elements.statusText.textContent = i18n[state.script].loading;
    elements.status.querySelector(".spinner").hidden = false;
    elements.status.hidden = false;
  }

  async function getSurahMeta() {
    const cached = readJSON(META_KEY, null);
    if (isValidSurahMeta(cached)) return cached;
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
        !chapter.englishName || !chapter.englishNameTranslation || !chapter.name) ||
          !isValidSurahMeta(chapters)) {
        throw new Error("CDN surə siyahısının formatı dəstəklənmir");
      }
      writeJSON(META_KEY, chapters);
      return chapters;
    } catch {
      const data = await fetchJSON(`${API_BASE}/surah`);
      if (data?.status !== "OK" || !Array.isArray(data.data)) throw new Error("Surə siyahısı yüklənmədi");
      if (!isValidSurahMeta(data.data)) throw new Error("Surə siyahısının formatı dəstəklənmir");
      writeJSON(META_KEY, data.data);
      return data.data;
    }
  }

  function isValidSurahMeta(chapters) {
    return Array.isArray(chapters) && chapters.length === 114 &&
      chapters.every((chapter, index) =>
        chapter.number === index + 1 &&
        Number.isInteger(chapter.numberOfAyahs) &&
        chapter.numberOfAyahs > 0 &&
        typeof chapter.name === "string" &&
        chapter.name.length > 0) &&
      chapters.reduce((total, chapter) => total + chapter.numberOfAyahs, 0) === 6236;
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
        translationVerses.length !== arabicVerses.length ||
        translationVerses.length !== state.surahs[number - 1]?.numberOfAyahs) {
      throw new Error("CDN mənbəyindən surə məlumatı alınmadı");
    }

    const translationAyahs = [];
    const arabicAyahs = [];
    for (let index = 0; index < translationVerses.length; index += 1) {
      const translationVerse = translationVerses[index];
      const arabicVerse = arabicVerses[index];
      const numberInSurah = Number(translationVerse.verse);
      if (numberInSurah !== index + 1 || numberInSurah !== Number(arabicVerse.verse) ||
          typeof translationVerse.text !== "string" || !translationVerse.text.trim() ||
          typeof arabicVerse.text !== "string" || !arabicVerse.text.trim()) {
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

  function getAyahs(data, surahNumber) {
    if (!Array.isArray(data?.data)) return null;
    const arabic = data.data.find((edition) => edition.identifier === "quran-uthmani");
    const translation = data.data.find((edition) => edition.identifier === "az.mammadaliyev");
    const expectedCount = state.surahs[surahNumber - 1]?.numberOfAyahs;
    if (!Array.isArray(arabic?.ayahs) || !Array.isArray(translation?.ayahs) ||
        arabic.ayahs.length !== expectedCount ||
        translation.ayahs.length !== expectedCount) return null;

    const ayahs = [];
    for (let index = 0; index < expectedCount; index += 1) {
      const arabicAyah = arabic.ayahs[index];
      const translatedAyah = translation.ayahs[index];
      if (arabicAyah.numberInSurah !== index + 1 ||
          translatedAyah.numberInSurah !== index + 1 ||
          typeof arabicAyah.text !== "string" || !arabicAyah.text.trim() ||
          typeof translatedAyah.text !== "string" || !translatedAyah.text.trim()) return null;
      ayahs.push({
        numberInSurah: index + 1,
        translation: translatedAyah.text,
        translationAz: translatedAyah.text,
        arabic: arabicAyah.text
      });
    }
    return ayahs;
  }

  function renderSurahList(filter = "") {
    const needle = filter.trim().toLocaleLowerCase();
    if (!needle) {
      elements.surahList.innerHTML = state.surahs.map(renderSurahItem).join("");
      return;
    }
    const filtered = state.surahs.filter((surah) => {
      const [azName, azMeaning, ruName, ruMeaning] = surahNames[surah.number - 1];
      const searchTerms = [
        surah.number,
        azName,
        azMeaning,
        transliterate(azName),
        transliterate(azMeaning),
        ruName,
        ruMeaning,
        surah.name
      ];
      return searchTerms.some((term) => String(term).toLocaleLowerCase().includes(needle));
    });

    elements.surahList.innerHTML = filtered.map(renderSurahItem).join("");
  }

  function renderSurahItem(surah) {
    const name = getSurahName(surah.number);
    return `
      <button class="surah-item ${surah.number === state.surahNumber ? "active" : ""}" type="button" data-surah="${surah.number}">
        <span class="surah-index">${surah.number}</span>
        <span class="surah-item-name">
          <strong>${escapeHTML(name.name)}</strong>
          <small>${escapeHTML(name.meaning)}</small>
        </span>
        <span class="surah-item-arabic" dir="rtl">${escapeHTML(surah.name)}</span>
      </button>
    `;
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
      const isPlaying = activeAudio?.surah === state.surahNumber &&
        activeAudio?.ayah === ayah.numberInSurah && !audio.paused;
      return `
        <section class="ayah-card" id="ayah-${ayah.numberInSurah}" data-ayah="${ayah.numberInSurah}">
          ${elements.arabicToggle.getAttribute("aria-pressed") === "true"
            ? `<p class="arabic-text" dir="rtl">${renderArabicWords(ayah.arabic)}</p>`
            : ""}
          <p class="translation">${escapeHTML(
            state.script === "russian"
              ? ayah.translationRu
              : state.script === "cyrillic"
                ? transliterate(ayah.translationAz)
                : ayah.translationAz
          )}</p>
          <div class="ayah-meta">${state.surahNumber} : ${ayah.numberInSurah}</div>
          <div class="ayah-actions">
            <button class="ayah-action audio-button ${isPlaying ? "playing" : ""}" type="button" data-audio="${ayah.numberInSurah}" aria-label="${isPlaying ? i18n[state.script].audioPause : i18n[state.script].audioPlay}" title="${isPlaying ? i18n[state.script].audioPause : i18n[state.script].audioPlay}">
              ${isPlaying
                ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM15 5h3v14h-3z"/></svg>'
                : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'}
            </button>
            <button class="ayah-action share-button" type="button" data-share="${ayah.numberInSurah}" aria-label="${i18n[state.script].share}" title="${i18n[state.script].share}">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4"/></svg>
            </button>
            <button class="ayah-action bookmark ${saved ? "saved" : ""}" type="button" data-bookmark="${escapeHTML(key)}" aria-label="${saved ? i18n[state.script].bookmarkRemove : i18n[state.script].bookmarkAdd}" title="${saved ? i18n[state.script].bookmarkRemove : i18n[state.script].bookmarkAdd}">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg>
            </button>
          </div>
        </section>
      `;
    }).join("");
    syncAudioUI();
  }

  function escapeHTML(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function renderArabicWords(text) {
    let index = 0;
    return escapeHTML(text).replace(/\S+/gu, (word) =>
      `<span class="arabic-word" data-word-index="${index++}">${word}</span>`
    );
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    window.clearTimeout(toastHideTimer);
    elements.toast.textContent = message;
    elements.toast.hidden = false;
    requestAnimationFrame(() => elements.toast.classList.add("visible"));
    toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove("visible");
      toastHideTimer = window.setTimeout(() => { elements.toast.hidden = true; }, 220);
    }, 2400);
  }

  function getAyahTranslation(ayah) {
    if (state.script === "russian") return ayah.translationRu;
    return state.script === "cyrillic"
      ? transliterate(ayah.translationAz)
      : ayah.translationAz;
  }

  async function shareAyah(numberInSurah) {
    const ayah = state.surah?.ayahs?.find((item) => item.numberInSurah === numberInSurah);
    if (!ayah) return;
    const surahName = getSurahName(state.surahNumber).name;
    const formattedText = `${ayah.arabic.trim()}\n\n${getAyahTranslation(ayah).trim()}\n(${surahName}, ${state.surahNumber}:${numberInSurah})`;
    if (navigator.share && navigator.maxTouchPoints > 0) {
      try {
        await navigator.share({ text: formattedText });
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Ayah could not be shared", error);
          showToast(i18n[state.script].copyError);
        }
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(formattedText);
      showToast(i18n[state.script].copied);
    } catch (error) {
      console.error("Ayah could not be copied", error);
      showToast(i18n[state.script].copyError);
    }
  }

  function getGlobalAyahNumber(surahNumber, ayahNumber) {
    return AYAH_COUNTS.slice(0, surahNumber - 1).reduce((sum, count) => sum + count, 0) + ayahNumber;
  }

  function getFallbackAudioURL(surahNumber, ayahNumber) {
    const reciter = RECITERS.find((item) => item.id === state.reciter);
    const pad3 = (number) => String(number).padStart(3, "0");
    return `https://everyayah.com/data/${reciter.audioDirectory}/${pad3(surahNumber)}${pad3(ayahNumber)}.mp3`;
  }

  function syncAudioUI() {
    document.querySelectorAll(".ayah-card").forEach((card) => {
      const isPlaying = activeAudio?.surah === state.surahNumber &&
        activeAudio?.ayah === Number(card.dataset.ayah) && !audio.paused;
      card.classList.toggle("audio-playing", isPlaying);
      card.querySelectorAll(".arabic-word.active").forEach((word) => word.classList.remove("active"));
      const button = card.querySelector("[data-audio]");
      if (button) {
        button.classList.toggle("playing", isPlaying);
        button.setAttribute("aria-label", isPlaying ? i18n[state.script].audioPause : i18n[state.script].audioPlay);
        button.title = isPlaying ? i18n[state.script].audioPause : i18n[state.script].audioPlay;
        button.innerHTML = isPlaying
          ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM15 5h3v14h-3z"/></svg>'
          : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
      }
      if (isPlaying) {
        const words = card.querySelectorAll(".arabic-word");
        if (!words.length) return;
        let activeIndex;
        if (audioSegments?.length) {
          const time = audio.currentTime * 1000;
          activeIndex = audioSegments.findIndex((segment) => time >= segment.start && time < segment.end);
          if (activeIndex < 0) {
            activeIndex = time < audioSegments[0].start ? 0 : audioSegments.length - 1;
          }
        } else if (Number.isFinite(audio.duration) && audio.duration > 0) {
          activeIndex = Math.min(words.length - 1, Math.floor(audio.currentTime / audio.duration * words.length));
        } else {
          activeIndex = 0;
        }
        words[Math.min(activeIndex, words.length - 1)].classList.add("active");
      }
    });
  }

  function stopAudio() {
    audioGeneration += 1;
    audio.onplay = null;
    audio.onpause = null;
    audio.ontimeupdate = null;
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    activeAudio = null;
    audioSegments = null;
    syncAudioUI();
  }

  function failAudio(error) {
    console.error("Ayah audio could not be played", error);
    showToast(i18n[state.script].audioError);
    stopAudio();
  }

  function playAudioSource(url, token, isFallback) {
    if (token !== audioGeneration) return;
    audio.dataset.fallback = String(isFallback);
    audio.src = url;
    audio.load();
    audio.play().catch((error) => {
      if (token !== audioGeneration) return;
      if (!isFallback) {
        if (audio.dataset.fallback !== "true") {
          playAudioSource(getFallbackAudioURL(activeAudio.surah, activeAudio.ayah), token, true);
        }
      } else {
        failAudio(error);
      }
    });
  }

  async function loadAudioSegments(surahNumber, ayahNumber, token) {
    if (state.reciter !== "ar.alafasy") return;
    const controller = new AbortController();
    let timeoutId;
    const timeout = new Promise((resolve) => {
      timeoutId = window.setTimeout(() => {
        controller.abort();
        resolve(null);
      }, 2000);
    });
    const request = fetch(
      `https://api.quran.com/api/v4/recitations/7/by_ayah/${surahNumber}:${ayahNumber}`,
      { signal: controller.signal }
    ).then(async (response) => {
      if (!response.ok) return null;
      const data = await response.json();
      const segments = data?.audio_files?.[0]?.segments;
      if (!Array.isArray(segments)) return null;
      return segments.map((segment) => ({
        start: Number(Array.isArray(segment) ? segment[1] : segment.start),
        end: Number(Array.isArray(segment) ? segment[2] : segment.end)
      })).filter((segment) => Number.isFinite(segment.start) && Number.isFinite(segment.end) && segment.end > segment.start);
    }).catch(() => null);
    const segments = await Promise.race([request, timeout]);
    window.clearTimeout(timeoutId);
    if (token === audioGeneration) {
      audioSegments = segments;
      syncAudioUI();
    }
  }

  function toggleAyahAudio(numberInSurah) {
    if (activeAudio?.surah === state.surahNumber && activeAudio.ayah === numberInSurah) {
      if (audio.paused) {
        const token = audioGeneration;
        audio.play().catch((error) => {
          if (token === audioGeneration) failAudio(error);
        });
      } else {
        audio.pause();
      }
      return;
    }
    const ayah = state.surah?.ayahs?.find((item) => item.numberInSurah === numberInSurah);
    if (!ayah) return;
    stopAudio();
    const token = ++audioGeneration;
    activeAudio = { surah: state.surahNumber, ayah: numberInSurah };
    audio.onplay = syncAudioUI;
    audio.onpause = syncAudioUI;
    audio.ontimeupdate = syncAudioUI;
    audio.onended = () => {
      if (token === audioGeneration) stopAudio();
    };
    audio.onerror = () => {
      if (token !== audioGeneration) return;
      if (audio.dataset.fallback === "true") {
        failAudio(audio.error || new Error("Fallback audio failed"));
      } else {
        audio.dataset.fallback = "true";
        playAudioSource(getFallbackAudioURL(state.surahNumber, numberInSurah), token, true);
      }
    };
    audio.dataset.fallback = "false";
    playAudioSource(
      `https://cdn.islamic.network/quran/audio/128/${state.reciter}/${getGlobalAyahNumber(state.surahNumber, numberInSurah)}.mp3`,
      token,
      false
    );
    loadAudioSegments(state.surahNumber, numberInSurah, token);
  }

  function updateReading(numberInSurah) {
    const reading = { surah: state.surahNumber, ayah: numberInSurah };
    writeJSON(READING_KEY, reading);
    const surah = getSurahName(state.surahNumber);
    elements.continueLabel.textContent = `${surah.name} • ${i18n[state.script].progressAyah} ${numberInSurah}`;
    elements.continueButton.hidden = false;
  }

  async function loadSurah(number, preferredAyah = null) {
    number = Number(number);
    if (!Number.isInteger(number) || number < 1 || number > 114) return;
    stopAudio();
    const generation = ++loadGeneration;
    closePanel();
    state.surahNumber = number;
    state.surah = state.surahs.find((item) => item.number === number) ?? null;
    elements.status.hidden = true;
    elements.ayahList.innerHTML = "";
    elements.surahNumber.textContent = number;
    updateSurahHeading();
    elements.surahArabicName.textContent = state.surah?.name || "";
    elements.ayahNumber.max = state.surah?.numberOfAyahs || "";
    renderSurahList(elements.surahSearch.value);

    try {
      let cached = await getCachedSurah(number);
      if (generation !== loadGeneration) return;
      let ayahs = getAyahs(cached, number);
      if (!ayahs) {
        showLoadingStatus();
        cached = await fetchFallbackSurah(number);
        if (generation !== loadGeneration) return;
        ayahs = getAyahs(cached, number);
        if (ayahs) await cacheSurah(number, cached);
      }
      if (!ayahs) throw new Error("Surə məlumatı yüklənmədi");
      if (state.script === "russian") {
        const russianAyahs = await getRussianAyahs(number, ayahs.length);
        if (generation !== loadGeneration) return;
        ayahs = ayahs.map((ayah, index) => ({
          ...ayah,
          translationRu: russianAyahs[index].text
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
      elements.statusText.textContent = i18n[state.script].loadError;
      elements.status.querySelector(".spinner").hidden = true;
      elements.status.hidden = false;
    }
  }

  async function getRussianAyahs(number, expectedCount, showLoading = true) {
    const cached = await getCachedRussianSurah(number);
    let russianAyahs = null;
    try {
      russianAyahs = normalizeRussianSurah(cached, expectedCount).data[0].ayahs;
    } catch {
      russianAyahs = null;
    }
    if (russianAyahs) return russianAyahs;

    if (showLoading) showLoadingStatus();
    const russianData = await fetchRussianSurah(number, expectedCount);
    await cacheRussianSurah(number, russianData);
    return russianData.data[0].ayahs;
  }

  function captureVisibleAyah() {
    let firstVisible = null;
    for (const card of document.querySelectorAll(".ayah-card")) {
      const rect = card.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        firstVisible ??= { number: Number(card.dataset.ayah), top: rect.top };
        if (rect.top >= 0) return { number: Number(card.dataset.ayah), top: rect.top };
      }
    }
    return firstVisible;
  }

  function restoreVisibleAyah(position) {
    if (!position) return;
    const card = document.querySelector(`[data-ayah="${position.number}"]`);
    if (!card) return;
    const top = card.getBoundingClientRect().top;
    window.scrollTo({ top: window.scrollY + top - position.top, behavior: "instant" });
  }

  async function changeScript(script) {
    const position = captureVisibleAyah();
    const generation = ++scriptChangeGeneration;
    state.script = script;
    const settings = readJSON(SETTINGS_KEY, {});
    settings.script = state.script;
    writeJSON(SETTINGS_KEY, settings);
    applyLanguage();
    renderSurahList(elements.surahSearch.value);
    if (elements.bookmarksDialog.open) renderBookmarks();

    if (!state.surah?.ayahs) return;
    try {
      let ayahs = state.surah.ayahs;
      if (script === "russian" && ayahs.some((ayah) => !ayah.translationRu)) {
        const russianAyahs = await getRussianAyahs(state.surahNumber, ayahs.length, false);
        if (generation !== scriptChangeGeneration) return;
        ayahs = ayahs.map((ayah, index) => ({
          ...ayah,
          translationRu: russianAyahs[index].text
        }));
        state.surah = { ...state.surah, ayahs };
      }
      if (generation !== scriptChangeGeneration) return;
      renderAyahs(ayahs);
      elements.status.hidden = true;
      restoreVisibleAyah(position);
    } catch (error) {
      if (generation !== scriptChangeGeneration) return;
      console.error("Translation could not be loaded", error);
      elements.statusText.textContent = i18n[state.script].loadError;
      elements.status.querySelector(".spinner").hidden = true;
      elements.status.hidden = false;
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
      const ayah = state.surah?.ayahs?.find((item) => item.numberInSurah === ayahNumber);
      state.bookmarks.push({
        key,
        surah: surahNumber,
        ayah: ayahNumber,
        translationAz: ayah?.translationAz || ayah?.translation || "",
        translationRu: ayah?.translationRu || ""
      });
    }
    writeJSON(BOOKMARKS_KEY, state.bookmarks);
    if (state.surah?.ayahs) renderAyahs(state.surah.ayahs);
  }

  function renderBookmarks() {
    if (!state.bookmarks.length) {
      elements.bookmarkList.innerHTML = `<div class="bookmark-empty">${escapeHTML(i18n[state.script].bookmarkEmpty)}</div>`;
      return;
    }
    elements.bookmarkList.innerHTML = state.bookmarks
      .slice()
      .sort((a, b) => a.surah - b.surah || a.ayah - b.ayah)
      .map((item) => {
        const surah = getSurahName(item.surah);
        const translation = state.script === "russian"
          ? item.translationRu
          : state.script === "cyrillic"
            ? item.translationAz ? transliterate(item.translationAz) : ""
            : item.translationAz || "";
        return `
          <button class="bookmark-item" type="button" data-open-bookmark="${item.surah}:${item.ayah}">
            <strong>${escapeHTML(surah.name)} • ${i18n[state.script].progressAyah} ${item.ayah}</strong>
            <span>${escapeHTML(translation)}</span>
          </button>
        `;
      }).join("");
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
        changeScript(button.dataset.script);
      });
    });

    elements.arabicToggle.addEventListener("click", toggleArabic);
    elements.reciterSelect.addEventListener("change", () => {
      stopAudio();
      state.reciter = RECITERS.some((reciter) => reciter.id === elements.reciterSelect.value)
        ? elements.reciterSelect.value
        : "ar.alafasy";
      const settings = readJSON(SETTINGS_KEY, {});
      settings.reciter = state.reciter;
      writeJSON(SETTINGS_KEY, settings);
    });

    elements.ayahJump.addEventListener("submit", (event) => {
      event.preventDefault();
      const number = Number(elements.ayahNumber.value);
      if (number >= 1) jumpToAyah(number);
    });

    elements.ayahList.addEventListener("click", (event) => {
      const audioButton = event.target.closest("[data-audio]");
      if (audioButton) {
        toggleAyahAudio(Number(audioButton.dataset.audio));
        return;
      }
      const shareButton = event.target.closest("[data-share]");
      if (shareButton) {
        shareAyah(Number(shareButton.dataset.share));
        return;
      }
      const bookmark = event.target.closest("[data-bookmark]");
      if (bookmark) toggleBookmark(bookmark.dataset.bookmark);
    });

    elements.ayahList.addEventListener("click", (event) => {
      const card = event.target.closest(".ayah-card");
      if (!card) return;
      if (activeAudio && Number(card.dataset.ayah) !== activeAudio.ayah) stopAudio();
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
    state.reciter = RECITERS.some((reciter) => reciter.id === settings.reciter)
      ? settings.reciter
      : "ar.alafasy";
    setFontSize(state.fontSize);

    const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    setTheme(settings.theme || preferredTheme);
    elements.arabicToggle.setAttribute("aria-pressed", String(state.showArabic));
    applyLanguage();

    bindEvents();

    try {
      state.surahs = await getSurahMeta();
      elements.status.hidden = true;
      renderSurahList();
      const reading = readJSON(READING_KEY, null);
      updateReadingLabel();
      if (reading?.surah) elements.continueButton.hidden = false;
      await loadSurah(reading?.surah || 1, reading?.ayah || null);
    } catch (error) {
      elements.statusText.textContent = i18n[state.script].dataError;
      elements.status.querySelector(".spinner").hidden = true;
      elements.status.hidden = false;
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  init();
})();
