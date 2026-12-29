// Archivio esercizi, modelli di scheda e testi della guida.
// Tipi: B bilanciere, M manubri (peso di un manubrio), C cavi, A macchina, L corpo libero, K cardio.
// Riga: id | nome | tipo | muscoli principali | muscoli secondari | schema | esecuzione (frasi separate da ;) | errore tipico | opzioni
// Opzioni: s = si misura in secondi, x1 = un solo manubrio in totale, lato = ripetizioni per lato, inc=N aumento di peso in kg
const MUSCOLI = ['Petto','Dorso','Spalle','Bicipiti','Tricipiti','Quadricipiti','Femorali','Glutei','Polpacci','Addome'];
// Compaiono nel volume solo quando ci sono serie fatte.
const MUSCOLI_EXTRA = ['Lombari','Adduttori'];
const TIPI = {B:'Bilanciere',M:'Manubri',C:'Cavi',A:'Macchina',L:'Corpo libero',K:'Cardio'};
const SCHEMI = {
  spintaO:'Spinta orizzontale', spintaV:'Spinta verticale', tiroO:'Tirata orizzontale', tiroV:'Tirata verticale',
  squat:'Accosciata', anca:'Cerniera d’anca', affondo:'Gamba singola', petto:'Isolamento petto', latSpalle:'Alzate laterali',
  postSpalle:'Spalle posteriori', bici:'Flessione gomito', trici:'Estensione gomito', quad:'Estensione ginocchio',
  fem:'Flessione ginocchio', glutei:'Isolamento glutei', polp:'Polpacci', core:'Addome', cardio:'Cardio'};

const ESERCIZI = `
panca|Panca piana con bilanciere|B|Petto|Tricipiti,Spalle|spintaO|Occhi sotto il bilanciere, piedi ben piantati a terra;Scapole strette e abbassate per tutta la serie;Scendi fino a sfiorare la parte bassa del petto, gomiti a circa 45–70° dal busto;Spingi verso l’alto e leggermente verso il viso|Far rimbalzare il bilanciere sul petto o staccare i glutei dalla panca
panca-incl|Panca inclinata con bilanciere|B|Petto|Spalle,Tricipiti|spintaO|Schienale a 15–30°;Scapole strette e petto alto;Scendi verso la parte alta del petto;Spingi in verticale senza perdere l’appoggio delle scapole|Inclinare troppo lo schienale: oltre i 45° lavorano soprattutto le spalle
panca-man|Panca piana con manubri|M|Petto|Tricipiti,Spalle|spintaO|Porta i manubri in posizione aiutandoti con le cosce;Scapole strette, polsi dritti sopra i gomiti;Scendi finché senti allungare il petto;Risali avvicinando i manubri senza farli sbattere|Scendere veloce e perdere il controllo in basso
panca-incl-man|Panca inclinata con manubri|M|Petto|Spalle,Tricipiti|spintaO|Schienale a 15–30°;Gomiti leggermente chiusi verso il busto;Scendi con controllo fino a sentire l’allungamento;Spingi senza inarcare troppo la schiena|Aprire i gomiti a 90° rispetto al busto
chest-press|Chest press|A|Petto|Tricipiti,Spalle|spintaO|Regola il sedile: maniglie all’altezza di metà petto;Schiena e scapole aderenti allo schienale;Spingi senza bloccare di colpo i gomiti;Torna lento fino all’allungamento|Sedile troppo basso, con le spalle che salgono verso le orecchie
piegamenti|Piegamenti sulle braccia|L|Petto|Tricipiti,Spalle,Addome|spintaO|Mani poco più larghe delle spalle;Corpo in linea dalla testa ai talloni;Scendi fino a pochi centimetri da terra;Se è troppo duro, appoggia le mani su un rialzo|Lasciare cadere il bacino
dip|Dip alle parallele|L|Petto,Tricipiti|Spalle|spintaO|Busto leggermente inclinato in avanti;Spalle basse, lontane dalle orecchie;Scendi finché le braccia sono circa parallele al suolo;Risali senza slancio|Scendere oltre quanto la spalla riesce a controllare
croci-cavi|Croci ai cavi|C|Petto||petto|Un passo avanti, busto stabile;Gomiti appena piegati e fermi;Chiudi le mani davanti al petto come in un abbraccio;Riapri lento fino all’allungamento|Trasformare il gesto in una spinta piegando i gomiti
pectoral|Pectoral machine|A|Petto||petto|Sedile regolato con le braccia all’altezza del petto;Schiena aderente;Chiudi con controllo e fermati un attimo;Riapri lento|Usare troppo peso e staccare la schiena
croci-man|Croci con manubri|M|Petto||petto|Sdraiato, manubri sopra il petto;Gomiti leggermente piegati;Apri fino a sentire l’allungamento;Richiudi con la stessa curva del gomito|Scendere troppo in basso con pesi pesanti
military|Lento avanti con bilanciere|B|Spalle|Tricipiti,Addome|spintaV|Presa poco più larga delle spalle;Glutei e addome contratti;Spingi in verticale spostando appena indietro la testa;In alto il bilanciere è sopra la metà del piede|Inarcare la schiena per completare la ripetizione
lento-man|Lento con manubri seduto|M|Spalle|Tricipiti|spintaV|Schienale quasi verticale;Manubri all’altezza delle orecchie, gomiti un po’ avanti;Spingi verso l’alto senza far toccare i manubri;Scendi con controllo|Fermarsi a metà discesa per usare più peso
shoulder-press|Shoulder press|A|Spalle|Tricipiti|spintaV|Sedile regolato con le maniglie all’altezza delle spalle;Schiena aderente;Spingi in alto senza bloccare di colpo;Torna lento|Partire con le maniglie troppo in basso e le spalle sollevate
alzate-lat|Alzate laterali con manubri|M|Spalle||latSpalle|Busto fermo, gomiti appena piegati;Solleva di lato e poco in avanti;Fermati all’altezza delle spalle;Scendi in due o tre secondi|Darsi slancio con il busto|inc=1
alzate-cavo|Alzate laterali al cavo|C|Spalle||latSpalle|Cavo basso, impugnato con la mano più lontana;Solleva di lato fino all’altezza della spalla;Tieni la spalla bassa;Torna lento|Ruotare il busto per aiutarsi|lato,inc=1.25
alzate-mac|Alzate laterali alla macchina|A|Spalle||latSpalle|Perno della macchina allineato alla spalla;Spingi con i gomiti, non con le mani;Fermati all’altezza delle spalle;Torna lento|Sollevare le spalle verso le orecchie|inc=2.5
facepull|Face pull|C|Spalle|Dorso|postSpalle|Cavo all’altezza del viso, con la corda;Tira verso la fronte aprendo le mani;Gomiti alti;Fermati un secondo a fine corsa|Caricare troppo e tirare con la schiena
reverse-fly|Alzate posteriori alla macchina|A|Spalle|Dorso|postSpalle|Petto contro lo schienale;Braccia all’altezza delle spalle;Apri verso dietro con i gomiti morbidi;Torna lento|Stringere le scapole subito e togliere lavoro alla spalla|inc=2.5
alzate-post|Alzate posteriori con manubri|M|Spalle|Dorso|postSpalle|Busto quasi parallelo al suolo, schiena neutra;Apri le braccia di lato;Gomiti appena piegati;Scendi con controllo|Rimbalzare con il busto|inc=1
trazioni|Trazioni alla sbarra|L|Dorso|Bicipiti|tiroV|Presa poco più larga delle spalle;Parti abbassando le scapole;Porta il petto verso la sbarra;Scendi fino a braccia quasi distese|Mezze ripetizioni e slancio con le gambe
lat|Lat machine|C|Dorso|Bicipiti|tiroV|Cosce bloccate sotto i cuscinetti;Petto alto, busto appena inclinato;Porta la barra alla parte alta del petto;Risali lento fino a braccia distese|Tirare la barra dietro la nuca o dondolare il busto
lat-stretta|Lat machine presa neutra|C|Dorso|Bicipiti|tiroV|Triangolo o maniglie parallele;Tira i gomiti verso i fianchi;Petto alto;Risali lento|Curvarsi in avanti a fine tirata
pullover-cavo|Pull-down a braccia tese|C|Dorso|Tricipiti|tiroV|In piedi, busto un po’ inclinato;Braccia quasi tese;Porta la barra verso le cosce;Risali fino all’allungamento dei dorsali|Piegare i gomiti e spingere con i tricipiti
rematore|Rematore con bilanciere|B|Dorso|Bicipiti,Femorali|tiroO|Busto inclinato, schiena neutra;Tira verso l’ombelico;Gomiti vicino al corpo;Scendi con controllo|Rialzare il busto a ogni ripetizione
rematore-man|Rematore con manubrio|M|Dorso|Bicipiti|tiroO|Una mano e un ginocchio in appoggio sulla panca;Schiena piatta;Tira il gomito verso il fianco;Lascia allungare il dorsale in basso|Ruotare il busto per sollevare di più|lato
pulley|Pulley basso|C|Dorso|Bicipiti|tiroO|Ginocchia morbide, busto dritto;Tira verso l’ombelico;Stringi le scapole un attimo;Torna fino a braccia distese|Oscillare avanti e indietro con la schiena
row-mac|Rematore alla macchina|A|Dorso|Bicipiti|tiroO|Petto contro il cuscino;Tira i gomiti indietro;Spalle basse;Torna lento fino all’allungamento|Staccare il petto dal cuscino
squat|Squat con bilanciere|B|Quadricipiti,Glutei|Addome|squat|Bilanciere sui trapezi, piedi larghi circa come le spalle;Inspira e irrigidisci l’addome prima di scendere;Ginocchia nella direzione delle punte;Scendi quanto riesci mantenendo la schiena neutra|Ginocchia che cedono verso l’interno o talloni che si staccano|inc=5
squat-front|Front squat|B|Quadricipiti|Glutei,Addome|squat|Bilanciere sulle spalle, gomiti alti;Busto più verticale possibile;Scendi tra le anche;Risali spingendo su tutto il piede|Lasciare cadere i gomiti
goblet|Goblet squat|M|Quadricipiti,Glutei|Addome|squat|Manubrio verticale contro il petto;Gomiti tra le ginocchia in basso;Busto alto;Risali su tutto il piede|Curvare la schiena in basso|x1
pressa|Leg press|A|Quadricipiti,Glutei||squat|Schiena e bacino ben aderenti;Piedi al centro della pedana;Scendi finché il bacino resta fermo;Spingi senza bloccare le ginocchia|Scendere tanto da staccare il bacino dallo schienale|inc=5
hack|Hack squat|A|Quadricipiti|Glutei|squat|Schiena aderente al cuscino;Piedi larghi come le spalle;Scendi lento e profondo;Spingi su tutto il piede|Spingere solo con le punte|inc=5
affondi|Affondi con manubri|M|Quadricipiti,Glutei|Femorali|affondo|Passo lungo, busto alto;Il ginocchio dietro scende verso terra;Spingi sul piede davanti;Alterna o completa un lato per volta|Passo troppo corto e perdita di equilibrio|lato
bulgaro|Squat bulgaro|M|Quadricipiti,Glutei|Femorali|affondo|Piede dietro su una panca bassa;Peso sulla gamba davanti;Scendi in verticale;Risali senza slancio della gamba dietro|Stare troppo vicino alla panca|lato
stepup|Step-up su panca|M|Quadricipiti,Glutei||affondo|Tutto il piede sulla panca;Sali spingendo con la gamba in alto;Fermati in equilibrio;Scendi lento|Darsi la spinta con il piede a terra|lato
stacco|Stacco da terra|B|Femorali,Glutei|Dorso,Quadricipiti|anca|Bilanciere sopra la metà del piede;Schiena neutra, dorsali contratti;Spingi il pavimento via con le gambe;In alto stringi i glutei senza inarcarti|Strappare il bilanciere da terra con la schiena curva|inc=5
rumeno|Stacco rumeno|B|Femorali,Glutei|Dorso|anca|Parti in piedi, ginocchia appena piegate;Spingi indietro il bacino;Il bilanciere scorre vicino alle gambe;Fermati quando i femorali sono in allungamento|Scendere piegando la schiena invece delle anche|inc=5
rumeno-man|Stacco rumeno con manubri|M|Femorali,Glutei|Dorso|anca|Manubri davanti alle cosce;Bacino indietro, schiena neutra;Scendi sotto il ginocchio;Risali stringendo i glutei|Trasformarlo in uno squat
hip-thrust|Hip thrust|B|Glutei|Femorali|glutei|Scapole sul bordo della panca;Bilanciere sulle anche con una protezione;Sali fino ad allineare busto e cosce;Mento verso il petto e un secondo di pausa|Inarcare la schiena in alto invece di estendere le anche|inc=5
hip-thrust-mac|Hip thrust alla macchina|A|Glutei|Femorali|glutei|Schiena in appoggio, cintura sulle anche;Tibie verticali in alto;Fermati un secondo in chiusura;Scendi con controllo|Piedi troppo lontani o troppo vicini|inc=5
abduct|Abductor machine|A|Glutei||glutei|Schiena aderente;Apri le gambe spingendo con le ginocchia;Pausa breve in apertura;Chiudi lento|Usare lo slancio
kickback|Slanci al cavo|C|Glutei||glutei|Cavigliera e cavo basso;Busto fermo;Porta la gamba indietro senza inarcarti;Torna lento|Oscillare con la schiena|lato
iperest|Iperestensioni|L|Femorali,Glutei|Dorso|anca|Cuscino sotto le creste iliache;Scendi piegandoti alle anche;Risali fino alla linea del corpo;Per caricare, disco al petto|Salire oltre la linea del corpo
leg-ext|Leg extension|A|Quadricipiti||quad|Ginocchio allineato al perno;Schiena aderente;Estendi e fermati un attimo;Scendi in due o tre secondi|Calciare il peso con slancio|inc=2.5
leg-curl|Leg curl seduto|A|Femorali||fem|Ginocchio allineato al perno;Cosce bloccate;Porta i talloni sotto il sedile;Torna lento fino all’allungamento|Sollevare le cosce dal sedile|inc=2.5
leg-curl-sdr|Leg curl sdraiato|A|Femorali|Polpacci|fem|Ginocchia appena fuori dal cuscino;Bacino schiacciato;Porta i talloni verso i glutei;Scendi lento|Sollevare il bacino|inc=2.5
nordic|Nordic curl|L|Femorali||fem|Caviglie bloccate, ginocchia su un cuscino;Corpo in linea;Scendi il più lento possibile;Aiutati con le mani per risalire|Piegarsi alle anche
calf-piedi|Calf in piedi|A|Polpacci||polp|Avampiede sul rialzo;Scendi fino all’allungamento e fermati un secondo;Sali più in alto possibile;Ginocchia quasi tese|Rimbalzare in basso|inc=5
calf-seduto|Calf seduto|A|Polpacci||polp|Cuscino appena sopra le ginocchia;Allungamento completo;Sali e fermati;Scendi lento|Ripetizioni corte e veloci
calf-pressa|Calf alla pressa|A|Polpacci||polp|Avampiede sul bordo basso della pedana;Ginocchia quasi tese;Allungamento completo;Spingi fino in punta|Piegare e distendere le ginocchia|inc=5
curl-bil|Curl con bilanciere|B|Bicipiti||bici|Gomiti fermi ai fianchi;Sali senza muovere il busto;Stringi in alto;Scendi in due o tre secondi|Dondolare con la schiena
curl-man|Curl con manubri|M|Bicipiti||bici|Parti con i palmi verso il corpo;Ruota salendo;Gomiti fermi;Scendi fino a braccio disteso|Portare i gomiti in avanti|inc=1
curl-incl|Curl su panca inclinata|M|Bicipiti||bici|Schienale a circa 45–60°;Braccia che pendono dietro il busto;Sali senza muovere la spalla;Scendi fino all’allungamento|Usare troppo peso e accorciare il movimento|inc=1
curl-cavo|Curl al cavo|C|Bicipiti||bici|Cavo basso, un passo indietro;Gomiti fermi;Sali e stringi;Torna lento|Allontanare i gomiti dai fianchi
hammer|Curl a martello|M|Bicipiti||bici|Palmi che si guardano;Gomiti fermi;Sali fino in alto;Scendi con controllo|Darsi slancio|inc=1
curl-panca|Curl alla panca Scott|A|Bicipiti||bici|Ascelle appoggiate al cuscino;Braccia ben aderenti;Scendi fino quasi a braccio teso;Risali senza sollevare i gomiti|Scendere di colpo|inc=2.5
pushdown|Pushdown al cavo|C|Tricipiti||trici|Gomiti fermi ai fianchi;Spingi fino a braccia tese;Con la corda, apri le mani in basso;Torna fino a metà avambraccio|Usare il peso del corpo per spingere
french-cavo|Estensioni sopra la testa al cavo|C|Tricipiti||trici|Di spalle al cavo, corda dietro la nuca;Gomiti puntati in avanti;Estendi completamente;Torna fino all’allungamento|Inarcare la schiena
french-press|French press|B|Tricipiti||trici|Sdraiato, bilanciere EZ se c’è;Gomiti fermi e stretti;Scendi verso la fronte o poco dietro;Risali senza aprire i gomiti|Aprire i gomiti verso l’esterno
panca-stretta|Panca presa stretta|B|Tricipiti,Petto|Spalle|trici|Mani larghe quanto le spalle;Gomiti vicino al busto;Scendi alla parte bassa del petto;Spingi fino a braccia tese|Presa troppo stretta, che affatica i polsi
plank|Plank|L|Addome||core|Gomiti sotto le spalle;Glutei e addome contratti;Corpo in linea;Respira senza rilassarti|Lasciare cadere o alzare il bacino|s
plank-lat|Plank laterale|L|Addome||core|Gomito sotto la spalla;Fianco alto;Corpo in linea;Stesso tempo per lato|Ruotare il busto in avanti|s,lato
crunch-cavo|Crunch al cavo|C|Addome||core|In ginocchio, corda ai lati della testa;Anche ferme;Avvicina le costole al bacino;Torna lento|Piegarsi alle anche invece che con l’addome
crunch-mac|Crunch alla macchina|A|Addome||core|Schiena aderente;Arrotola il busto;Espira in chiusura;Torna lento|Tirare con le braccia
leg-raise|Sollevamento gambe alla sbarra|L|Addome||core|Appeso, spalle attive;Solleva le ginocchia arrotolando il bacino;Scendi senza dondolare;Gambe tese per renderlo più duro|Oscillare
pallof|Pallof press|C|Addome||core|Di fianco al cavo, all’altezza del petto;Distendi le braccia in avanti;Resisti alla rotazione;Torna lento|Lasciarsi ruotare dal cavo|lato
abwheel|Ruota per addominali|L|Addome|Dorso|core|In ginocchio, addome contratto;Avanza quanto riesci senza inarcarti;Torna tirando con l’addome;Aumenta l’ampiezza col tempo|Lasciare cedere la zona lombare
chest-incl|Chest press inclinata|A|Petto|Spalle,Tricipiti|spintaO|Sedile regolato con le maniglie all’altezza della parte alta del petto;Scapole strette contro lo schienale;Spingi in alto e in avanti;Torna lento fino all’allungamento|Sollevare le spalle verso le orecchie
chest-decl|Chest press declinata|A|Petto|Tricipiti|spintaO|Schiena aderente, spalle basse;Spingi verso il basso e in avanti;Non bloccare di colpo i gomiti;Torna lento|Chiudere le spalle in avanti a fine spinta
chest-orizz|Distensioni orizzontali a leve|A|Petto|Tricipiti,Spalle|spintaO|Sdraiato, maniglie all’altezza di metà petto;Scapole strette e piedi a terra;Spingi con le due braccia insieme;Scendi con controllo|Staccare le scapole dalla panca
chest-flight|Croci alla macchina a leve|A|Petto||petto|Regola sedile e leve sull’altezza del petto;Gomiti appena piegati e fermi;Chiudi con controllo;Riapri lento fino all’allungamento|Aprire oltre quanto la spalla controlla
dips-press|Dips press|A|Tricipiti,Petto|Spalle|trici|Schiena aderente, spalle basse;Gomiti vicino al busto;Spingi verso il basso fino a braccia quasi tese;Risali lento|Lasciare salire le spalle
lat-leve|Lat machine a leve|A|Dorso|Bicipiti|tiroV|Cosce bloccate sotto i cuscinetti;Petto alto;Tira i gomiti verso i fianchi;Risali fino a braccia distese|Dondolare con il busto
high-row|High row|A|Dorso|Bicipiti|tiroV|Petto contro il cuscino, se c’è;Parti con le braccia distese in alto;Tira i gomiti in basso e indietro;Torna lento|Tirare con le braccia senza muovere le scapole
low-row|Low row a leve|A|Dorso|Bicipiti|tiroO|Petto aderente al cuscino;Tira i gomiti verso i fianchi;Fermati un attimo;Torna fino all’allungamento|Inarcare la schiena per finire la tirata
tbar|T-bar row|A|Dorso|Bicipiti,Lombari|tiroO|Schiena neutra, petto sul cuscino se c’è;Tira verso la parte alta dell’addome;Stringi le scapole;Scendi con controllo|Alzare il busto a ogni ripetizione
pullover-mac|Pullover machine|A|Dorso|Petto,Tricipiti|tiroV|Perno della macchina allineato alla spalla;Schiena aderente;Spingi con i gomiti verso il basso;Risali lento fino all’allungamento|Staccare la schiena in alto
lower-back|Lower back|A|Lombari|Glutei|anca|Bacino ben bloccato;Parti con il busto leggermente flesso;Estendi lentamente fino alla linea del corpo;Torna con controllo|Spingere di slancio oltre la posizione neutra|inc=2.5
pendulum|Pendulum squat|A|Quadricipiti|Glutei|squat|Schiena e spalle contro i cuscini;Piedi larghi come le spalle;Scendi lento seguendo l’arco della macchina;Spingi su tutto il piede|Rimbalzare in basso|inc=5
power-squat|Power squat|A|Quadricipiti,Glutei|Femorali|squat|Spalle sotto i cuscini, schiena aderente;Addome contratto;Scendi finché il bacino resta neutro;Risali senza bloccare le ginocchia|Partire con troppo peso prima di conoscere la traiettoria|inc=5
belt-squat|Belt squat|A|Quadricipiti,Glutei||squat|Cintura sul bacino, ben agganciata;Piedi larghi come le spalle;Scendi tra le anche con il busto alto;Risali su tutto il piede|Tirarsi su con le braccia|inc=5
leg-curl-piedi|Leg curl in piedi o in ginocchio|A|Femorali||fem|Ginocchio allineato al perno;Bacino fermo contro il cuscino;Porta il tallone verso il gluteo;Scendi lento|Inarcare la schiena|lato,inc=2.5
abduct-piedi|Abduzioni in piedi alla macchina|A|Glutei||glutei|Busto fermo, mani sulle maniglie;Spingi la gamba di lato;Fermati un attimo;Torna lento|Inclinare il busto per aiutarsi|lato,inc=2.5
adduct|Adductor machine|A|Adduttori||glutei|Parti da un’apertura comoda;Schiena aderente;Chiudi le gambe con controllo;Riapri lento|Impostare subito un’apertura eccessiva|inc=5
gluteus|Gluteus machine|A|Glutei|Femorali|glutei|Busto in appoggio e fermo;Spingi il piede indietro;Stringi il gluteo a fine corsa;Torna lento|Inarcare la schiena|lato,inc=5
curl-mac|Curling machine|A|Bicipiti||bici|Gomiti allineati al perno;Braccia appoggiate al cuscino;Sali senza sollevare i gomiti;Scendi lento|Lasciare cadere il peso in discesa|inc=2.5
tric-mac|Triceps machine|A|Tricipiti||trici|Gomiti allineati al perno;Schiena aderente;Estendi fino a braccia tese;Torna lento|Sollevare i gomiti dal cuscino|inc=2.5
tapis|Camminata o corsa sul tapis roulant|K||Quadricipiti,Polpacci|cardio|Parti piano per cinque minuti;Ritmo in cui riesci ancora a parlare;Chiudi rallentando|Aggrapparsi alle maniglie
bici|Cyclette|K||Quadricipiti|cardio|Sella all’altezza dell’anca;Ginocchio appena piegato in basso;Pedalata fluida|Sella troppo bassa
vogatore|Vogatore|K||Dorso,Quadricipiti|cardio|Spingi prima con le gambe;Poi il busto, infine le braccia;Al ritorno, ordine inverso|Tirare subito con le braccia
ellittica|Ellittica|K||Quadricipiti,Glutei|cardio|Busto dritto;Spingi anche con le braccia;Ritmo costante|Appoggiarsi alle maniglie
`.trim().split('\n').map(r=>{
  const [id,nome,tipo,p,s,schema,come,errore,o='']=r.split('|'), op=o.split(',');
  const inc=op.find(x=>x.startsWith('inc='));
  return {id,nome,tipo,prim:p?p.split(','):[],sec:s?s.split(','):[],schema,come:come.split(';'),errore,
    sec_:op.includes('s'),x1:op.includes('x1'),lato:op.includes('lato'),
    inc:inc?+inc.slice(4):({B:2.5,M:2,C:2.5,A:5,L:2.5,K:0})[tipo]};
});

// Se si preferiscono le macchine, questi pesi liberi vengono sostituiti nei modelli.
const VERSO_MACCHINE = {panca:'chest-press','panca-incl':'chest-press','panca-incl-man':'chest-press','panca-man':'chest-press',
  military:'shoulder-press','lento-man':'shoulder-press',trazioni:'lat',rematore:'row-mac','rematore-man':'pulley',squat:'pressa','squat-front':'hack',
  stacco:'leg-curl-sdr',rumeno:'leg-curl-sdr','rumeno-man':'leg-curl-sdr','hip-thrust':'hip-thrust-mac',affondi:'hack',bulgaro:'hack','alzate-lat':'alzate-mac',
  'curl-bil':'curl-panca','curl-man':'curl-cavo','curl-incl':'curl-cavo',facepull:'reverse-fly','croci-cavi':'pectoral','alzate-post':'reverse-fly'};

// Ruolo: P principale, S secondario, I isolamento.
const MODELLI = {
  2:{nome:'Tutto il corpo, 2 giorni',perche:'Ogni muscolo due volte a settimana, con pochi esercizi grandi.',giorni:[
    ['Corpo intero A','squat:P panca:P pulley:P rumeno-man:S lento-man:S curl-man:I pushdown:I plank:I'],
    ['Corpo intero B','rumeno:P lat:P panca-incl-man:P pressa:S alzate-lat:I rematore-man:S calf-piedi:I crunch-cavo:I']]},
  3:{nome:'Tutto il corpo, 3 giorni',perche:'Ogni muscolo più volte a settimana, con un giorno di riposo tra le sedute.',giorni:[
    ['Corpo intero A','squat:P panca:P pulley:P leg-curl:I alzate-lat:I curl-man:I plank:I'],
    ['Corpo intero B','rumeno:P lento-man:P lat:P pressa:S croci-cavi:I pushdown:I calf-piedi:I'],
    ['Corpo intero C','hip-thrust:P panca-incl-man:P rematore-man:P leg-ext:I facepull:I curl-incl:I french-cavo:I crunch-cavo:I']]},
  4:{nome:'Parte alta e parte bassa, 4 giorni',perche:'Due sedute per la parte alta e due per la bassa: più volume, sedute sotto controllo.',giorni:[
    ['Parte alta A','panca:P rematore:P lento-man:S lat:S alzate-lat:I curl-bil:I pushdown:I'],
    ['Parte bassa A','squat:P rumeno:P leg-ext:I leg-curl:I calf-piedi:I plank:I'],
    ['Parte alta B','panca-incl-man:P trazioni:P croci-cavi:I pulley:S facepull:I curl-incl:I french-cavo:I'],
    ['Parte bassa B','pressa:P hip-thrust:P bulgaro:S leg-curl-sdr:I calf-seduto:I crunch-cavo:I']]},
  5:{nome:'Spinta, tirata, gambe più alta e bassa, 5 giorni',perche:'Tre sedute per gruppi di movimento e due di richiamo: serve recuperare bene.',giorni:[
    ['Spinta','panca:P lento-man:P croci-cavi:I alzate-lat:I pushdown:I'],
    ['Tirata','trazioni:P rematore:P facepull:I curl-bil:I hammer:I'],
    ['Gambe','squat:P rumeno:P leg-ext:I leg-curl:I calf-piedi:I'],
    ['Parte alta','panca-incl-man:P pulley:P alzate-lat:I curl-incl:I french-cavo:I'],
    ['Parte bassa','pressa:P hip-thrust:P leg-curl-sdr:I calf-seduto:I crunch-cavo:I']]},
  6:{nome:'Spinta, tirata e gambe due volte, 6 giorni',perche:'Volume alto e un solo giorno di riposo: adatta solo se ti alleni da tempo.',giorni:[
    ['Spinta A','panca:P lento-man:S croci-cavi:I alzate-lat:I pushdown:I'],
    ['Tirata A','trazioni:P rematore:S facepull:I curl-bil:I'],
    ['Gambe A','squat:P rumeno:S leg-ext:I calf-piedi:I plank:I'],
    ['Spinta B','panca-incl-man:P shoulder-press:S pectoral:I alzate-cavo:I french-cavo:I'],
    ['Tirata B','lat:P pulley:S reverse-fly:I curl-incl:I'],
    ['Gambe B','pressa:P hip-thrust:S leg-curl:I calf-seduto:I crunch-cavo:I']]}
};
// [serie, min ripetizioni, max ripetizioni, ripetizioni in riserva, recupero in secondi]
const DOSI = {
  massa:{P:[3,6,10,2,150],S:[3,8,12,2,120],I:[3,10,15,1,90]},
  forza:{P:[4,4,6,2,210],S:[3,6,8,2,150],I:[2,10,12,2,90]},
  salute:{P:[3,8,12,3,120],S:[2,10,12,3,90],I:[2,12,15,2,75]}
};
const OBIETTIVI = {massa:'Aumentare la massa muscolare',forza:'Diventare più forte',salute:'Stare bene e in forma'};

const PRINCIPI = [
 ['Quante serie a settimana','Un buon riferimento per la massa è intorno a 10 serie settimanali per gruppo muscolare. Più serie danno in media più crescita, ma ogni serie aggiunta rende un po’ meno della precedente. L’app conta 1 serie per il muscolo principale e mezza per quelli secondari.',[['ACSM 2026','https://acsm.org/resistance-training-guidelines-update-2026/'],['Pelland e colleghi, preprint','https://sportrxiv.org/index.php/server/preprint/view/460']]],
 ['Quanto spesso','Allena ogni gruppo muscolare almeno due volte a settimana. A parità di serie totali, per la massa la frequenza conta poco: serve soprattutto a distribuire bene il lavoro.',[['ACSM 2026','https://acsm.org/resistance-training-guidelines-update-2026/'],['Pelland e colleghi, preprint','https://sportrxiv.org/index.php/server/preprint/view/460']]],
 ['Quanto peso','Per la forza contano i carichi alti, attorno all’80% del massimale. Per la massa funzionano carichi molto diversi, purché la serie sia impegnativa.',[['ACSM 2026','https://acsm.org/resistance-training-guidelines-update-2026/']]],
 ['Quanto vicino al limite','La riserva è il numero di ripetizioni che avresti ancora potuto fare. Avvicinarsi al limite aiuta la massa, mentre per la forza cambia poco. Fermarsi con 1–3 ripetizioni in riserva è un buon compromesso; negli esercizi pesanti con bilanciere non serve arrivare a cedere.',[['Robinson e colleghi, 2024','https://doi.org/10.1007/s40279-024-02069-2'],['Refalo e colleghi, 2022','https://link.springer.com/article/10.1007/s40279-022-01784-y']]],
 ['Quanto recuperare','Per la massa conviene superare i 60 secondi tra le serie; oltre i 90 non si vedono grandi differenze. Negli esercizi pesanti due o tre minuti aiutano a mantenere il carico.',[['Singer e colleghi, 2024','https://www.frontiersin.org/articles/10.3389/fspor.2024.1429789/full']]],
 ['Come progredire','Aumenta prima le ripetizioni e, quando arrivi in cima all’intervallo in tutte le serie, aumenta il peso. In uno studio di 8 settimane aggiungere ripetizioni o aggiungere peso ha dato risultati simili. È la regola che l’app usa per proporti il carico.',[['Plotkin e colleghi, 2022','https://peerj.com/articles/14142']]],
 ['Riscaldamento','Bastano poche serie dello stesso esercizio con peso crescente prima del primo esercizio pesante. Gli studi non concordano su un protocollo unico; quello proposto dall’app è una regola pratica.',[['Ribeiro e colleghi, 2021','https://pmc.ncbi.nlm.nih.gov/articles/PMC8449772']]],
 ['Settimana di scarico','Non è obbligatoria: in uno studio una settimana di stop a metà programma non ha migliorato la crescita e ha ridotto un po’ i guadagni di forza. Alleggerisci quando sei davvero stanco, dormi male o le prestazioni calano per più sedute.',[['Coleman e colleghi, 2024','https://peerj.com/articles/16777']]],
 ['Proteine','Oltre circa 1,6 g per kg di peso al giorno, in media, non si vede altra crescita di massa magra. Se hai una malattia renale, parlane prima con il medico.',[['Morton e colleghi, 2018','https://pubmed.ncbi.nlm.nih.gov/28698222/']]],
 ['Quando fermarsi','Il bruciore del muscolo e l’indolenzimento nei giorni dopo sono normali. Dolore acuto, a un’articolazione, al petto, o capogiri no: interrompi e senti un medico.',[]]
];

// ---------- Attrezzi Panatta ----------
// Codici raccolti da pagine Panatta e rivenditori indicizzate dai motori di ricerca (dicembre 2026).
// Il sito ufficiale non era leggibile direttamente: vanno confermati sulla targhetta della macchina.
const LINEE = {'1FE':'Fit Evo','1SC':'SEC','1MTH':'Monolith','1FW':'Freeweight Special','1HP':'Freeweight HP','1FO':'Freeweight One'};
const lineaDi = c => LINEE[Object.keys(LINEE).find(k=>c.startsWith(k))]||'';
// Video ufficiali letti dal QR sulla targhetta di ogni macchina (id YouTube).
const VIDEO = {'1FW038':'MhSjFZG2e8I','1FW043':'5ev-wLm7q0c','1FW041':'MxZL14utlh8','1FW053':'LNWMFPhKb-8','1FW029':'WWcztQUWgA4','1MTH024':'eha_kpM498s','1MTH001':'cfEPZYxR_HQ','1MTH026':'jYCNoh35m0c','1MTH002':'vd-WjUVTeqw','1MTH003':'r2cv4X8pJn8','1MTH033':'7enGh1BcewU','1MTH051':'acNj8LwKntI','1MTH081':'kmHL6zVRzW0','1MTH082':'yoSF6L84fuQ',
  '1MTH085A':'dw6ZL8qJs3U','1MTH093':'NF34hS1khPE','1MTH114':'mnpJidc7P0g','1MTH117':'VPztWlPBGmE'};
const aDischi = c => /^1(FW|HP|FO)/.test(c);
const PANATTA = [
 ['Spazio e cavi',{
  _bil:['Bilanciere e rack',''],
  _man:['Manubri e panche',''],
  _cavi:['Stazione cavi regolabile','1MTH114 Adjustable cable station;1FE111 Cable crossover;1FE125 Adjustable cable crossover;1SC111 Adjustable cable crossover'],
  _sbarra:['Sbarra per trazioni e parallele','']}],
 ['Petto',{
  'chest-press':'1FE036 Vertical chest press;1FE033 Vertical chest press circular;1SC034 Vertical chest press convergent;1SC034A Vertical chest press convergent plus;1MTH033 Vertical chest press circular;1FW036 Super vertical chest press;1FW045 Super vertical multi press;1HP536 Super vertical chest press;1HP536B Vertical chest press',
  'chest-incl':'1FE037 Inclined chest press;1FW035 Super inclined chest press;1FO035 Inclined chest press',
  'chest-decl':'1FW041 Super declined chest press',
  'chest-orizz':'1FW037 Super horizontal bench press;1FW042 Super horizontal multi press',
  pectoral:'1FE035 Pectoral machine;1MTH117 Peck back',
  'chest-flight':'1FW038 Super upper chest flight;1FW043 Super middle chest flight;1FW044 Super lower chest flight'}],
 ['Dorso',{
  lat:'1FE001 Lat pulldown;1MTH001 Lat pulldown;1FE002 Lat pulldown circular;1FE007 Lat pulldown convergent;1FE101 Lat pulldown double stack;1SC001 Lat pulldown;1MTH002 Lat pulldown circular',
  'lat-leve':'1FO001 Lat machine convergent;1FW001 Super lat machine convergent;1FW101 Super lat pulldown circular',
  'high-row':'1FE006 High row convergent;1FW003 Super high row;1HP503 High row;1FO003 High row',
  pulley:'1FE003 Pulley row;1MTH003 Pulley row',
  'row-mac':'1FE004A Rowing machine circular;1MTH004A Rowing machine circular;1FW104 Super rowing;1HP508 Rowing machine',
  'low-row':'1FW002 Super low row;1FW102 Super power row;1HP502A Super low row;1FO102 Power row',
  tbar:'1FW007 T-bar row;1FW005 Super dorsy bar;1HP505 Dorsy bar',
  'pullover-mac':'1FE039 Pullover machine;1MTH039 Pullover machine',
  'lower-back':'1FE005 Lower back'}],
 ['Spalle',{
  'shoulder-press':'1FE025 Deltoid press;1MTH024 Deltoid press circular;1FW029 Viking press and calf;1FE024 Deltoid press circular;1SC024 Deltoid press convergent;1SC024A Deltoid press convergent plus;1FW025 Super deltoid press;1HP525 Super deltoid press;1HP525B Deltoid press;1FO025 Deltoid press',
  'alzate-mac':'1FE026 Lateral deltoids;1MTH026 Lateral deltoid;1MTH028 Standing multi flight;1FW027 Lateral deltoids;1FO027 Lateral deltoids',
  'reverse-fly':'1FE117 Peck back;1MTH117 Peck back;1FW026 Back deltoids;1FO026 Back deltoids'}],
 ['Braccia',{
  'curl-mac':'1FE051 Curling machine;1MTH051 Curling machine;1FE556 Alternate supinating biceps;1MTH055A Standing total arms;1FE056 Alternate arm curl;1FE356 Alternate arm curl 120;1FE456 Alternate arm curl -45;1FW351 Curling machine;1FW251 Alternate curling machine',
  'curl-panca':'1FE052 Alternate preacher curl machine',
  'tric-mac':'1FE053 Triceps machine;1MTH055A Standing total arms;1FE057 Alternate arm extension;1FE357 Alternate arm extension 90;1FE557 Alternate pronating triceps;1FE153 French press machine;1FW352 Triceps machine;1FW252 Alternate triceps machine;1FW053 Super french press machine',
  'dips-press':'1FE038 Dips press;1FW040 Dips press dual system;1FW140 Dips press'}],
 ['Gambe',{
  pressa:'1FE085 Horizontal leg press;1MTH085A Horizontal adjustable leg press;1FE095 Dual system horizontal leg press;1SC085 Horizontal leg press;1FW086 Super leg press 45°;1FW090 Super leg press 45° dual system;1FW085 Super leg press bridge',
  hack:'1FW087 Super hack squat;1HP587 Hack squat',
  pendulum:'1FW080 Super pendulum squat;1FO080 Pendulum squat',
  'power-squat':'1FW084 Super power squat;1FW091 Super squat machine;1HP584 Power squat',
  'belt-squat':'1FW095 Belt squat',
  'leg-ext':'1FE081 Leg extension;1SC081 Leg extension;1MTH081 Leg extension;1FW181 Leg extension;1FW281 Alternate leg extension',
  'leg-curl':'1FE083 Seated leg curling;1SC083 Seated leg curling;1FO183 Seated leg curling',
  'leg-curl-sdr':'1FE082 Leg curling;1MTH082 Leg curling;1SC082 Leg curling',
  'leg-curl-piedi':'1FE084 Standing leg curling;1FO094 Kneeling leg curling;1FW094 Kneeling leg curling;1FW082 Alternate leg curling'}],
 ['Glutei, adduttori e polpacci',{
  'hip-thrust-mac':'1FW097 Hip thrust;1FO097 Hip thrust;1FO197 Standing hip thrust',
  gluteus:'1FE088 Gluteus machine;1FE094A Master gluteus plus;1FE090 Multi hip',
  abduct:'1FE086 Abductor machine;1FE093 Adductor/abductor machine;1MTH093 Adductor/abductor machine',
  'abduct-piedi':'1FE096 Standing abductor machine;1FW099 Standing abductor',
  adduct:'1FE087 Adductor machine;1FE093 Adductor/abductor machine;1MTH093 Adductor/abductor machine',
  'calf-piedi':'1FE089 Calf machine;1FW029 Viking press and calf;1FW089 Donkey calf',
  'calf-seduto':'1FW088 Super seated calf'}],
 ['Addome',{
  'crunch-mac':'1FE067 Abdominal crunch;1FE065 Upper abdominal;1FE214 Abdominal isolator'}]
].map(([area,v])=>({area,voci:Object.entries(v).map(([id,x])=>{const[nome,l]=Array.isArray(x)?x:[ESERCIZI.find(e=>e.id===id).nome,x];
  return{id,nome,modelli:l?l.split(';').map(m=>({c:m.split(' ')[0],n:m.slice(m.indexOf(' ')+1)})):[]}})}));
