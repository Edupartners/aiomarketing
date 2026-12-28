/** Služby očima majitele firmy. `name` je odborný název, ten vidí jen správce. */
export interface Service { name: string; want: string; solves: string; price: number; unit: "jednou" | "od" | "mesic" | "hodina"; check?: string[] }

export const SERVICES: Service[] = [
  { name: "GEO Visible balíček", want: "Chci, aby umělá inteligence věděla, co prodávám", solves: "Lidé se dnes ptají ChatGPT, kde koupit dobrý chleba. Upravíme váš web tak, aby o vás AI měla správné údaje: co děláte, kde jste a kdy máte otevřeno.", price: 10000, unit: "jednou", check: ["Údaje o firmě", "Strukturovaná data", "Texty a odpovědi", "Dostupnost webu pro AI"] },
  { name: "Google Analytics", want: "Chci vědět, na co se lidé na mém webu dívají", solves: "Uvidíte, kolik lidí přišlo, co si prohlíželi a kolik jich kliklo na telefon. Přestanete hádat, co zákazníky zajímá.", price: 2500, unit: "jednou" },
  { name: "Měsíční péče a report", want: "Chci se o web nestarat", solves: "Každý měsíc dostanete krátký přehled v běžné řeči a my do 30 minut upravíme, co je potřeba. Třeba otevírací dobu nebo ceny.", price: 399, unit: "mesic" },
  { name: "SEO webu", want: "Chci, aby mě lidé snáz našli na Googlu", solves: "Když někdo ve vašem okolí hledá to, co děláte, má narazit i na vás. Upravíme web podle slov, která lidé opravdu píšou.", price: 7500, unit: "od" },
  { name: "Profil firmy na sítích", want: "Chci mít v pořádku Facebook, Instagram nebo LinkedIn", solves: "Založíme nebo opravíme profil: fotky, kontakty, otevírací doba a první příspěvek. Cena je za jeden profil.", price: 1500, unit: "jednou", check: ["Zmínky mimo web"] },
  { name: "Texty a grafika", want: "Chci lepší texty a obrázky", solves: "Kdo přijde na web, má hned pochopit, co prodáváte a jak si to koupit. Napíšeme texty, připravíme banner nebo leták.", price: 500, unit: "hodina" },
  { name: "Jednoduchý web", want: "Nemám web, nebo je starý", solves: "Postavíme vám jednoduchý web, který se dobře čte na mobilu a ze kterého vám zákazník rovnou zavolá.", price: 14900, unit: "od" },
];

/** Názvy bodů auditu a úkolů tak, aby jim rozuměl každý. */
export const PLAIN: Record<string, string> = {
  "Dostupnost webu pro AI": "Dostane se umělá inteligence na váš web?",
  "Údaje o firmě": "Ví, kdo jste, kde jste a kdy máte otevřeno?",
  "Strukturovaná data": "Rozumí tomu, co prodáváte?",
  "Texty a odpovědi": "Odpovídá web na to, na co se zákazníci ptají?",
  "Zmínky mimo web": "Najde o vás něco i jinde než na webu?",
};
export const PLAIN_TASK: Record<string, string> = {
  "Podrobný audit": "Zjistíme, co o vás AI dnes ví",
  "Technické opravy": "Opravíme, co AI brání web přečíst",
  "Strukturovaná data": "Doplníme údaje o firmě, kterým AI rozumí",
  "Texty pro AI": "Napíšeme odpovědi na otázky zákazníků",
  "Kontrolní audit": "Ukážeme vám rozdíl před a po",
  "Vedení zakázky": "Váš poradce hlídá, aby vše sedělo",
};
