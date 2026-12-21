const ones = [
  "صفر",
  "واحد",
  "اثنان",
  "ثلاثة",
  "أربعة",
  "خمسة",
  "ستة",
  "سبعة",
  "ثمانية",
  "تسعة",
  "عشرة",
  "أحد عشر",
  "اثنا عشر",
  "ثلاثة عشر",
  "أربعة عشر",
  "خمسة عشر",
  "ستة عشر",
  "سبعة عشر",
  "ثمانية عشر",
  "تسعة عشر",
];
const tens = [
  "",
  "",
  "عشرون",
  "ثلاثون",
  "أربعون",
  "خمسون",
  "ستون",
  "سبعون",
  "ثمانون",
  "تسعون",
];
const hundreds = [
  "",
  "مئة",
  "مئتان",
  "ثلاثمئة",
  "أربعمئة",
  "خمسمئة",
  "ستمئة",
  "سبعمئة",
  "ثمانمئة",
  "تسعمئة",
];
const months =
  "يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر".split(
    " ",
  );
const small = [
  "",
  "الأول",
  "الثاني",
  "الثالث",
  "الرابع",
  "الخامس",
  "السادس",
  "السابع",
  "الثامن",
  "التاسع",
  "العاشر",
  "الحادي عشر",
  "الثاني عشر",
];
function num(n, oblique = false) {
  const join = (x, y) => (y ? x + " و" + num(y, oblique) : x);
  if (n < 20)
    return oblique && n === 2
      ? "اثنين"
      : oblique && n === 12
        ? "اثني عشر"
        : ones[n];
  if (n < 100) {
    const unit = n % 10,
      t = tens[Math.floor(n / 10)];
    return (
      (unit ? num(unit, oblique) + " و" : "") +
      (oblique ? t.replace(/ون$/, "ين") : t)
    );
  }
  if (n < 1000)
    return join(
      oblique
        ? hundreds[Math.floor(n / 100)].replace(/تان$/, "تين")
        : hundreds[Math.floor(n / 100)],
      n % 100,
    );
  if (n < 1000000) {
    const k = Math.floor(n / 1000);
    return join(
      k === 1
        ? "ألف"
        : k === 2
          ? oblique
            ? "ألفين"
            : "ألفان"
          : num(k, oblique) + (k < 11 ? " آلاف" : " ألف"),
      n % 1000,
    );
  }
  return String(n)
    .split("")
    .map((i) => ones[+i])
    .join(" ");
}
const date = (all, y, m, d) => {
  y = +y;
  m = +m;
  d = +d;
  const v = new Date(Date.UTC(y, m - 1, d));
  if (
    v.getUTCDate() !== d ||
    v.getUTCMonth() !== m - 1 ||
    v.getUTCFullYear() !== y
  )
    return all.replace(/\D+/g, " ");
  const ord =
    small[d] ||
    (d < 20
      ? small[d - 10] + " عشر"
      : d % 10
        ? (d % 10 === 1 ? "الحادي" : small[d % 10]) +
          " و" +
          tens[Math.floor(d / 10)]
        : "ال" + tens[d / 10]);
  return ord + " من " + months[m - 1] + " عام " + num(y, true);
};
export function spokenForm(value, lang = "ar") {
  const ar = lang === "ar";
  let str = String(value)
    .normalize("NFC")
    .replace(/[\u200e\u200f\u2066-\u2069]/g, "")
    .replace(/[٠-٩۰-۹]/g, (x) => String(x.charCodeAt(0) % 16))
    .replace(/https?:\/\/\S+|\S+@\S+\.\S+/gi, " ")
    .replace(/(\d)[,٬](?=\d{3}(?:\D|$))/g, "$1")
    .replace(/٫/g, ".");
  if (ar)
    str = str
      .replace(
        /(?<!\d)((?:19|20)\d{2})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/g,
        date,
      )
      .replace(
        /(?<!\d)(\d{1,2})[-/.](\d{1,2})[-/.]((?:19|20)\d{2})(?!\d)/g,
        (all, d, m, y) => date(all, y, m, d),
      )
      .replace(
        /(?<!\d)([01]?\d|2[0-3]):([0-5]\d)(?:\s?(AM|PM|ص|م)(?!\p{L}))?/giu,
        (_, h, m, ampm) => {
          const hour = [
            "الثانية عشرة",
            "الواحدة",
            "الثانية",
            "الثالثة",
            "الرابعة",
            "الخامسة",
            "السادسة",
            "السابعة",
            "الثامنة",
            "التاسعة",
            "العاشرة",
            "الحادية عشرة",
          ][+h % 12];
          return (
            hour +
            (+m === 0
              ? ""
              : +m === 30
                ? " والنصف"
                : +m === 15
                  ? " والربع"
                  : " و" + num(+m) + " دقيقة") +
            (ampm
              ? /م|pm/i.test(ampm)
                ? " مساءً"
                : " صباحًا"
              : +h > 12
                ? " مساءً"
                : +h === 0
                  ? " بعد منتصف الليل"
                  : "")
          );
        },
      )
      .replace(
        /(?:رقم\s*)?(?<![\d/])(\d{1,6})\s*[/\-–—]\s*((?:19|20)\d{2})(?![\d/])/g,
        (_, n, y) => "رقم " + num(+n) + " لسنة " + num(+y, true),
      )
      .replace(
        /(سنة|عام)\s+((?:19|20)\d{2})(?!\d)/g,
        (_, a, y) => a + " " + num(+y, true),
      )
      .replace(
        /(\d+)\.(\d+)/g,
        (_, a, b) =>
          num(+a) +
          " فاصلة " +
          b
            .split("")
            .map((d) => ones[+d])
            .join(" "),
      )
      .replace(/(\d+)\s*[%٪]/g, (_, x) => num(+x) + " في المئة")
      .replace(/\bQAR\b|ر\.\s?ق\.?/gi, " ريال قطري ")
      .replace(/\bLIJAN\b/gi, "لِجان")
      .replace(/\bAMEEN\b/gi, "أَمين")
      .replace(
        /(^|[^\p{L}\p{M}])(أمين السر|أمين سر|أمين|لجان|اللجان|محضر الاجتماع|محاضر الاجتماعات|النصاب|اللجنة التنفيذية|مجلس الإدارة|التنحي)(?![\p{L}\p{M}])/gu,
        (_, a, x) =>
          a +
          ({
            "أمين السر": "أَمين السِّرّ",
            "أمين سر": "أَمين سِرّ",
            أمين: "أَمين",
            لجان: "لِجان",
            اللجان: "اللِّجان",
            "محضر الاجتماع": "مَحْضَر الاجتماع",
            "محاضر الاجتماعات": "مَحاضِر الاجتماعات",
            النصاب: "النِّصاب",
            "اللجنة التنفيذية": "اللَّجنة التَّنفيذيّة",
            "مجلس الإدارة": "مَجْلِس الإدارة",
            التنحي: "التَّنَحّي",
          }[x] || x),
      )
      .replace(
        /(\d{1,2})\s+(لجان|لِجان|جلسات|مذكرات|وثائق|مهام|دقائق|ساعات)(?!\p{L})/gu,
        (all, n, noun) =>
          +n >= 3 && +n <= 10
            ? [
                "",
                "",
                "",
                "ثلاث",
                "أربع",
                "خمس",
                "ست",
                "سبع",
                "ثماني",
                "تسع",
                "عشر",
              ][+n] +
              " " +
              noun
            : all,
      )
      .replace(/\d+/g, (n) =>
        n.length > 6
          ? n
              .split("")
              .map((d) => ones[+d])
              .join(" ")
          : num(+n),
      );
  else
    str = str.replace(
      /(?:number\s*)?(?<![\d/])(\d{1,6})\s*[/\-–—]\s*((?:19|20)\d{2})(?![\d/])/gi,
      (_, n, y) => "number " + Number(n) + " of " + y,
    );
  return str
    .replace(/[\n.!?؟؛،,;:]+/g, ar ? "، " : ", ")
    .replace(/[^\p{L}\p{N}\p{M} ،,]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[،,]+$/, "");
}
