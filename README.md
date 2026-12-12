# Ekosystemet

Klurig utmaning i biologi för åk 7–9: simulera rovdjur och byten, bärförmåga, näringskedjor och energiflöde (10 %-regeln) – för dig som vill mer.

![Ekosystemet](https://www.skolappar.org/images/bb7f1a0af6fc85efacfa79115f447a13.png)

**Spela:** https://ekosystemet.skolappar.org · **På Skolappar:** [skolappar.org/app/ekosystemet](https://www.skolappar.org/app/ekosystemet) · öppen källkod (MIT)

## Om appen

Ekosystemet är en utmaning i ekologi för dig i åk 7–9 som vill mer än att rabbla fakta. I varje station finns en levande modell att experimentera med: harar och lodjur som svänger år för år, en population som växer mot sin bärförmåga, en energipyramid med 10 %-regeln och en näringsväv där du tar bort en art eller låter en ny art som mårdhunden flytta in. Du förutsäger först och testar sedan, och uppgifterna klättrar från åk 7 till klurigaste nivån, Kluring. Det finns ledtrådar i tre steg, en förklaring av varför efter varje svar och Utmaningar med flera lösningsvägar. Appen tränar populationer och resurser, näringskedjor, näringsvävar och energiflöde, människans påverkan och biologisk mångfald (Lgr22 BI.7-9.1.3 och 1.4), och att använda och granska förklaringsmodeller (BI.7-9.3.2).

## Läroplanen

Ekosystemet följer Lgr22 och tränar det här centrala innehållet:

- **Biologi, åk 7–9 – Natur och miljö:** Lokala och globala ekosystem. Sambanden mellan populationer och tillgängliga resurser. Fotosyntes, cellandning, materiens kretslopp och energins flöden. (BI.7-9.1.3)
- **Biologi, åk 7–9 – Natur och miljö:** Människans påverkan på naturen lokalt och globalt samt hur man på individ- och samhällsnivå kan främja hållbar utveckling. Betydelsen av biologisk mångfald och ekosystemtjänster. (BI.7-9.1.4)
- **Biologi, åk 7–9 – Systematiska undersökningar och granskning av information:** Sambandet mellan biologiska undersökningar och utvecklingen av begrepp och förklaringsmodeller. De biologiska förklaringsmodellernas historiska framväxt, användbarhet och föränderlighet. (BI.7-9.3.2)

## Om Skolappar

Ekosystemet är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lgr22), är gratis att använda och är öppen källkod. Ekosystemet körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

## Kör lokalt

Vanlig HTML, CSS och JavaScript utan byggsteg. Servera mappen med valfri webbserver:

```bash
python3 -m http.server 8080
```

## Upplägg

Varje station börjar med en **levande modell att utforska** och en fråga där eleven förutsäger svaret. Sedan
kommer sex uppgifter som klättrar från **Nivå 1 (åk 7)** via Nivå 2 (åk 8) och Nivå 3 (åk 9) till **Kluring**
(en försmak av gymnasiet). Rätt på första försöket ger en nivå upp, två missar en nivå ned. Ledtrådar finns i
tre steg (knuff → metod → ett löst steg), en omgång utan ledtrådar ger en extra stjärna, missade uppgifter
kommer tillbaka som repetition, och fyra rätt i rad gör stationen "klar". Efter varje svar visas *varför*, och
fel svar får en förklaring av just det misstaget. Varje station slutar med "Det här kan du nu" och en
diskussionsfråga för klassen. Alla siffror räknas fram ur samma modell som eleven spelar med.

## Stationer

1. **Rovdjur och byten** – skogsharar och lodjur i 60 år (Lotka–Volterra med bärförmåga för haren). Reglage
   för harens tillväxt, bärförmågan och lodjurens dödlighet; läs av år för år. Varför rovdjurens topp kommer
   efter bytets, jämvikt, jakt, "mer mat ger fler rovdjur – inte fler harar", jämviktsformlerna (Kluring) och
   en Utmaning med flera vägar.
2. **Bärförmåga** – logistisk tillväxt år för år, med och utan gräns. Fördubbling, S-kurvan, en tillväxt räknad
   steg för steg, en population över K, snabbast tillväxt vid K/2, maximal hållbar avkastning i fiske,
   överskjutning och kaos – och en Utmaning med två helt olika vägar.
3. **Energipyramiden** – tre näringskedjor (Östersjön, ängen, skogen) som pyramid, med reglage för energin och
   andelen som går vidare. 10 %-regeln framåt och baklänges, bygga en kedja, vart energin tar vägen, materia
   som går runt och energi som flödar, kött eller vete, blandad kost (Kluring).
4. **Näringsväven** – en förenklad svensk skog: tryck på en art för att ta bort den och se vem som förlorar
   mat, får färre fiender eller försvinner; en ny art (mårdhund) kan flytta in. Specialister och generalister,
   trofisk kaskad, nyckelart (havsutter), invasiva arter och en Utmaning: få en art att försvinna med så få
   ingrepp som möjligt.
5. **Blandad utmaning** – åtta uppgifter från alla stationer, från Nivå 2, plus frågor om modellernas gränser,
   ekosystemtjänster och biologisk mångfald.

## Integritet

Inget konto, ingen reklam. Stjärnor, nivåer och ljudval sparas bara i `localStorage`. Den enda externa filen är
Skolappars `kotten.js` (anonyma räkningar av omgångar). Ingen talsyntes; ljuden görs i webbläsaren.

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).
