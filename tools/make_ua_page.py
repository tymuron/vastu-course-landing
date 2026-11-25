#!/usr/bin/env python3
"""Build the Ukrainian version of the landing: ua/index.html from index.html.

Same page, in Ukrainian, for visitors from Ukraine. Enrollment for the current
cohort is closed, so all CTAs lead to the Telegram waitlist bot and there are
no payment links or monobank blocks. What differs from the Russian page:

  * every visible string is translated from tools/ua_strings.json;
  * reference prices are shown in hryvnias;
  * the FAQ adds the course language question («Якою мовою проходить курс?»)
    and answers the payment question in Ukrainian with the waitlist bot link;
  * the language switch points back to the Russian page.

Never edit ua/index.html by hand. Change index.html, then run:
    python3 tools/make_ua_page.py
If the Russian page gains or changes text, the script stops and lists every
string that has no translation yet — add them to tools/ua_strings.json.
Text that is already Ukrainian (і ї є ґ and no ы э ъ ё) is left as is.
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NB = "\u00a0"
SITE = "https://kurs.annaromeovastu.com"
WAIT = "https://t.me/annaromeo_vastu_bot?start=waitlist_vd"

# Reference prices in hryvnias.
UAH = {"base": f"42{NB}066,73{NB}₴", "pro": f"98{NB}155,70{NB}₴"}

RU_ONLY = re.compile("[ыэъёЫЭЪЁ]")
UK_ONLY = re.compile("[іїєґІЇЄҐ]")
CYR = re.compile("[А-Яа-яЁёІіЇїЄєҐґ]")

FORBIDDEN = (
    "lk.annaromeovastu.com/buy",
    "getcourse",
    "monobank",
    "Покупка Частинами",
    "chast-6",
    "Занять место",
    "Зайняти місце",
    "Старт потока",
    "Старт потоку",
    "9 ноября",
    "9 листопада",
)


def sub1(doc, pattern, repl, what, flags=0):
    new, n = re.subn(pattern, repl, doc, flags=flags)
    if n != 1:
        sys.exit(f"make_ua_page: expected exactly 1 match for {what}, found {n} — index.html changed; update this script")
    return new


def norm(text):
    return re.sub(r"\s+", " ", html.unescape(text).replace(NB, " ")).strip()


def bind(text):
    """Ukrainian typography: no line break after a 1–2 letter word or a short preposition."""
    return re.sub(r"(?<![\w’-])(\w{1,2}|від|без|про|при|під|над|між|для|або|щоб)\s(?=\S)", rf"\1{NB}", text)


FAQ_UA = (
    f'<div class="faq__i"><button class="faq__q">Якою мовою проходить курс?</button><div class="faq__a"><div>'
    f"Російською: уроки, прямі ефіри, чат і{NB}матеріали курсу — російською мовою. Ця сторінка українською, щоб вам було зручно "
    f"ознайомитися з{NB}програмою та умовами.</div></div></div>\n"
    f'      <div class="faq__i"><button class="faq__q">Як оплатити з{NB}України?</button><div class="faq__a"><div>'
    f"Набір на{NB}цей потік закритий. Способи оплати та розстрочку оголосимо разом із новим набором — залиште пошту "
    f'<a href="{WAIT}" target="_blank" rel="noopener">в{NB}боті</a>, і{NB}ми напишемо першими.'
    f"</div></div></div>"
)


def translate(doc, strings):
    text_map, script_map = strings["text"], strings["script"]
    missing = []

    def tr(raw, where):
        key = norm(raw)
        if not key or not CYR.search(key):
            return raw
        if UK_ONLY.search(key) and not RU_ONLY.search(key):
            return raw  # already Ukrainian
        uk = text_map.get(key)
        if uk is None:
            missing.append((where, key))
            return raw
        lead = re.match(r"^\s*", raw).group(0)
        trail = re.search(r"\s*$", raw).group(0)
        return lead + bind(html.escape(uk, quote=(where == "attr"))) + trail

    # scripts/styles/comments are not text; translate the listed script literals only
    protected = []

    def protect(m):
        block = m.group(0)
        if block.lower().startswith("<script"):
            for ru, uk in script_map.items():
                block = block.replace(f"'{ru}'", f"'{uk}'").replace(f"`{ru}`", f"`{uk}`").replace(f'"{ru}"', f'"{uk}"')
        protected.append(block)
        return f"\x00{len(protected) - 1}\x00"

    doc = re.sub(r"<(script|style)\b.*?</\1>|<!--.*?-->", protect, doc, flags=re.S | re.I)

    out = []
    for tok in re.split(r"(<[^>]+>)", doc):
        if tok.startswith("<"):
            tok = re.sub(r'(\s(?:alt|title|aria-label|content|placeholder|data-col)=")([^"]*)(")',
                         lambda m: m.group(1) + tr(m.group(2), "attr") + m.group(3), tok)
            out.append(tok)
        else:
            parts = re.split(r"(\x00\d+\x00)", tok)
            out.append("".join(p if p.startswith("\x00") else tr(p, "text") for p in parts))
    doc = "".join(out)
    doc = re.sub(r"\x00(\d+)\x00", lambda m: protected[int(m.group(1))], doc)

    left_scripts = [ru for ru in script_map if f"'{ru}'" in doc or f"`{ru}`" in doc]
    if missing or left_scripts:
        lines = [f"  [{w}] {k}" for w, k in dict.fromkeys(missing)] + [f"  [script] {s}" for s in left_scripts]
        sys.exit("make_ua_page: no Ukrainian for these strings — add them to tools/ua_strings.json:\n" + "\n".join(lines))
    return doc


def main():
    doc = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    strings = json.load(open(os.path.join(ROOT, "tools", "ua_strings.json"), encoding="utf-8"))

    # head
    doc = sub1(doc, r'<html lang="ru">', '<html lang="uk">', "html lang")
    doc = sub1(doc, r'(<meta property="og:url" content=")[^"]*(")', rf"\g<1>{SITE}/ua/\2", "og:url")
    doc = sub1(doc, r'(<meta property="og:type"[^>]*>)', r'\1\n<meta property="og:locale" content="uk_UA">', "og:type")

    # language switch -> back to Russian
    doc = sub1(doc, r'<li class="nav__lang"><a href="[^"]*" lang="uk" hreflang="uk" title="[^"]*">UA</a></li>',
               f'<li class="nav__lang"><a href="{SITE}/" lang="ru" hreflang="ru" title="Російська версія">RU</a></li>', "language switch")

    # verify both tariff cards exist in closed waitlist state
    for key in ("base", "pro"):
        if not re.search(rf'data-tariff="{key}"[^>]*href="{re.escape(WAIT)}"', doc):
            sys.exit(f"make_ua_page: tariff card {key} does not point to waitlist {WAIT}")

    # payment FAQ -> course language + closed payment FAQ in Ukrainian
    doc = sub1(doc, r'<div class="faq__i"><button class="faq__q">Есть ли рассрочка[^\n]*', "\x01FAQ\x01", "payment FAQ")

    # prices in hryvnias (Наставничество first: "175 000" contains "75 000")
    doc = re.sub(rf"175[ {NB}]000[ {NB}]₽", UAH["pro"], doc)
    doc = re.sub(rf"(?<!\d)75[ {NB}]000[ {NB}]₽", UAH["base"], doc)
    if "₽" in re.sub(r"<(script|style)\b.*?</\1>|<!--.*?-->", "", doc, flags=re.S):
        sys.exit("make_ua_page: a ruble price survived — update the price substitutions")

    doc = translate(doc, strings)
    doc = doc.replace("\x01FAQ\x01", FAQ_UA)

    # nothing Russian may remain in what a visitor reads
    visible = re.sub(r"<(script|style)\b.*?</\1>|<!--.*?-->|<[^>]+>", " ", doc, flags=re.S)
    visible = visible.replace("ИП Чистякова Елена Яковлевна · ИНН 614334916160 · ОГРНИП 322930100040113", "")
    ru_left = sorted(set(w for w in re.findall(r"\w*[ыэъё]\w*", html.unescape(visible), re.I)))
    if ru_left:
        sys.exit(f"make_ua_page: Russian words left on the page: {', '.join(ru_left[:30])}")

    # guard against any leftover payment/open-enrollment markers
    doc_norm = doc.replace(NB, " ")
    for bad in FORBIDDEN:
        if re.search(re.escape(bad), doc_norm, re.I):
            sys.exit(f"make_ua_page: forbidden string survived in output: {bad}")
    if doc.count(WAIT) < 9:
        sys.exit(f"make_ua_page: expected at least 9 waitlist links, found {doc.count(WAIT)}")

    # one folder down: assets/ -> ../assets/ (attributes, CSS url(), JS strings)
    doc = doc.replace('="assets/', '="../assets/')
    doc = re.sub(r"url\(\s*(['\"]?)assets/", r"url(\1../assets/", doc)
    doc = doc.replace("'assets/", "'../assets/")
    if re.search(r"""(?<![./])['"(]assets/""", doc):
        sys.exit("make_ua_page: a relative asset path was not rewritten")

    banner = "<!-- GENERATED by tools/make_ua_page.py from index.html + tools/ua_strings.json — do not edit -->\n"
    os.makedirs(os.path.join(ROOT, "ua"), exist_ok=True)
    open(os.path.join(ROOT, "ua", "index.html"), "w", encoding="utf-8").write(banner + doc)
    print(f"ua/index.html written (enrollment closed): {UAH['base']} / {UAH['pro']}, waitlist links: {doc.count(WAIT)}")


if __name__ == "__main__":
    main()
