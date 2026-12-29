/** Služby očima majitele firmy. `name` je odborný název, ten vidí jen správce. `check` jsou body kontroly webu, které služba řeší. */
export interface Service { name: string; want: string; solves: string; price: number; unit: "jednou" | "od" | "mesic" | "hodina"; check?: string[] }

export const SERVICES: Service[] = [
  { name: "GEO Visible balíček", want: "Chci, aby umělá inteligence věděla, co prodávám", solves: "Lidé se dnes ptají ChatGPT třeba na to, kde koupit dobrý chleba. Upravíme váš web tak, aby o vás AI měla správné údaje. V ceně máte 3 měsíce vlastního specialistu, hodinu měsíčně, a nastavení Google Analytics.", price: 10000, unit: "jednou", check: ["pristup", "obsah", "kontakt", "data", "otazky", "rozcestnik"] },
  { name: "Google Analytics", want: "Chci vědět, na co se lidé na mém webu dívají", solves: "Uvidíte, kolik lidí přišlo, co si prohlíželi a kolik jich kliklo na telefon. V GEO Visible balíčku to máte v ceně, pak tohle nezapínejte.", price: 2500, unit: "jednou" },
  { name: "Měsíční report", want: "Chci každý měsíc krátký přehled v běžné řeči", solves: "Kolik lidí přišlo, kolik jich volalo a co zlepšit. Ke GEO Visible balíčku ho máte 6 měsíců zdarma.", price: 199, unit: "mesic" },
  { name: "SEO webu", want: "Chci, aby mě lidé snáz našli na Googlu", solves: "Když někdo ve vašem okolí hledá to, co děláte, má narazit i na vás.", price: 7500, unit: "od", check: ["popis"] },
  { name: "Profil firmy na sítích", want: "Chci mít v pořádku Facebook, Instagram nebo LinkedIn", solves: "Založíme nebo opravíme profil: fotky, kontakty, otevírací doba. Cena je za jeden.", price: 1500, unit: "jednou" },
  { name: "Texty a grafika", want: "Chci lepší texty a obrázky", solves: "Kdo přijde na web, má hned pochopit, co prodáváte a jak si to koupit.", price: 500, unit: "hodina" },
  { name: "Jednoduchý web", want: "Nemám web, nebo je starý", solves: "Postavíme jednoduchý web, který se dobře čte na mobilu a ze kterého vám zákazník rovnou zavolá.", price: 14900, unit: "od" },
];

/** Druhá otázka na startu. Předvybere služby, které s odpovědí souvisejí. */
export const GOALS: { label: string; pick: string[] }[] = [
  { label: "Málo lidí o nás ví", pick: ["GEO Visible balíček"] },
  { label: "Nevím, jestli web něco přináší", pick: ["Google Analytics"] },
  { label: "Web je starý nebo zanedbaný", pick: ["Jednoduchý web"] },
  { label: "Jen mě zajímá, jak jsme na tom", pick: [] },
];

export const PLAIN_TASK: Record<string, string> = {
  "Podrobný audit": "Zjistíme, co o vás AI dnes ví", "Technické opravy": "Opravíme, co AI brání web přečíst", "Strukturovaná data": "Doplníme údaje o firmě, kterým AI rozumí",
  "Texty pro AI": "Napíšeme odpovědi na otázky zákazníků", "Kontrolní audit": "Ukážeme vám rozdíl před a po", "Založení měření": "Nastavíme počítání návštěv", "Měření kliknutí": "Změříme, kolik lidí volá nebo píše", "Konzultace s klientem": "Hodinu měsíčně máte svého specialistu, 3 měsíce", "Vedení zakázky": "Váš poradce hlídá, aby vše sedělo", "Technická kontrola": "Zkontrolujeme rychlost a mobil",
};
