# Ekosystemet

Ekologi för åk 7–9 – en **utmaning för dig som vill mer** (biologi). Ren HTML, CSS och JavaScript utan
byggsteg, byggd på Skolappars startmall "stationer" (`core.js` är motorn, `app.js` innehållet: modellerna,
en uppgiftsmotor med nivåer, ledtrådar i steg och repetition).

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

## Lgr22 (biologi 7–9)
- **BI.7-9.1.3** Lokala och globala ekosystem. Sambanden mellan populationer och tillgängliga resurser.
  Fotosyntes, cellandning, materiens kretslopp och energins flöden.
- **BI.7-9.1.4** Människans påverkan på naturen lokalt och globalt samt hur man på individ- och samhällsnivå kan
  främja hållbar utveckling. Betydelsen av biologisk mångfald och ekosystemtjänster.
- **BI.7-9.3.2** Sambandet mellan biologiska undersökningar och utvecklingen av begrepp och förklaringsmodeller.
  De biologiska förklaringsmodellernas historiska framväxt, användbarhet och föränderlighet.

Samma id:n står i `curriculum.json` och i appens vy "För läraren".

## Integritet
Inget konto, ingen reklam. Stjärnor, nivåer och ljudval sparas bara i `localStorage`. Den enda externa filen är
Skolappars `kotten.js` (anonyma räkningar av omgångar). Ingen talsyntes; ljuden görs i webbläsaren.
