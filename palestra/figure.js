// Figurini degli esercizi: partenza e arrivo, 200×160 ciascuno.
// g attrezzo (grigio), r parte che si muove, c cavo, o rulli [x,y]; h testa, t busto, l braccia e gambe.
const FIG=(()=>{
  const sedia='M46 108H92M44 104L38 52M66 108V150M40 150H96', gambeS='M66 98L102 98L102 146H112', col='M172 150V10M150 150H190',
    piedi='M80 82L80 115L80 146H92', fr='M92 108L76 114L74 146M108 108L124 114L126 146', sedF='M80 122H120M100 122V150M76 150H124';
  const lato=(x)=>({h:[60,36],t:'M64 58L66 94',...x}), fronte=(x)=>({h:[100,48],t:'M94 74H106V104H94Z',...x});
  const spec=(e1,m1)=>{const f=([x,y])=>`${x} ${y}`,s=([x,y])=>`${200-x} ${y}`;return`M88 72L${f(e1)}L${f(m1)}M112 72L${s(e1)}L${s(m1)}`};
  return{
  pressa:{g:'M20 150H184M170 58L160 134M165 100L184 150',a:{h:[58,66],t:'M70 86L92 114',l:'M94 116L120 84L156 100M70 86L82 106L98 104',r:'M54 80L82 128H108'},b:{h:[39,64],t:'M51 84L73 112',l:'M75 114L116 104L156 100M51 84L63 104L79 102',r:'M35 78L63 126H89'}},
  'chest-press':{g:sedia+'M30 150V14H96',a:lato({l:gambeS+'M64 60L54 82L80 76',r:'M92 14L80 70V84'}),b:lato({l:gambeS+'M64 60L90 64L114 64',r:'M92 14L116 56V72'})},
  'chest-decl':{g:sedia+'M96 150H112',a:lato({l:gambeS+'M64 60L48 82L78 80',r:'M84 148L74 118L82 74'}),b:lato({l:gambeS+'M64 60L90 72L116 82',r:'M84 148L90 118L118 78'})},
  pulley:{g:'M34 122H112M60 122V150M40 150H176M170 150V30M138 100L152 132',a:{h:[96,52],t:'M86 72L64 108',l:'M62 112L104 102L142 116M86 72L106 88L130 92',c:'M130 92H170',r:'M130 84V100'},b:{h:[62,48],t:'M62 70L62 108',l:'M62 112L104 102L142 116M62 70L48 92L76 94',c:'M76 94H170',r:'M76 86V102'}},
  'high-row':{g:'M46 108H92M66 108V150M20 150H96M86 62V96M28 150V24',a:lato({l:gambeS+'M64 60L90 48L112 30',r:'M28 34L92 10L116 32'}),b:lato({l:gambeS+'M64 60L48 82L78 78',r:'M28 14L78 18L92 78'})},
  'leg-curl':{g:sedia+'M94 84H108',a:lato({l:'M66 98L104 98L146 98M64 60L68 82L84 94',r:'M104 98L138 110',o:[140,110]}),b:lato({l:'M66 98L104 98L94 138M64 60L68 82L84 94',r:'M104 98L84 130',o:[82,131]})},
  'alzate-mac':{g:sedF+'M100 10V32M70 10H130',a:fronte({l:fr+spec([78,96],[84,116]),r:'M68 84V106M132 84V106'}),b:fronte({l:fr+spec([60,70],[38,72]),r:'M42 60H66M158 60H134'})},
  'curl-cavo':{g:col,a:{h:[80,22],t:'M80 44V80',l:piedi+'M80 44L80 68L94 90',c:'M94 90L172 140',r:'M88 94L100 86'},b:{h:[80,22],t:'M80 44V80',l:piedi+'M80 44L80 68L100 52',c:'M100 52L172 140',r:'M94 46L106 58'}},
  pushdown:{g:col+'M172 10H154',a:{h:[84,22],t:'M82 44L80 80',l:piedi+'M82 44L80 70L104 58',c:'M104 58L154 12',r:'M98 50L110 66'},b:{h:[84,22],t:'M82 44L80 80',l:piedi+'M82 44L80 70L96 92',c:'M96 92L154 12',r:'M90 98L102 86'}},
  'french-cavo':{g:'M28 150V10M10 150H50',a:{h:[98,32],t:'M94 54L92 88',l:'M92 90L112 116L108 146H118M92 90L78 118L64 146H74M94 54L112 30L88 14',c:'M88 14L28 60',r:'M82 8L92 20'},b:{h:[98,32],t:'M94 54L92 88',l:'M92 90L112 116L108 146H118M92 90L78 118L64 146H74M94 54L112 30L136 14',c:'M136 14L28 60',r:'M130 8L142 20'}},
  'crunch-cavo':{g:col+'M172 10H154',a:{h:[96,62],t:'M90 84L82 114',l:'M82 118L96 146H64M90 84L112 86L108 64',c:'M108 64L154 12',r:'M102 58L114 70'},b:{h:[128,104],t:'M112 98L84 112',l:'M82 118L96 146H64M112 98L124 126L138 108',c:'M138 108L154 12',r:'M132 102L144 114'}},
  plank:{g:'M16 152H184',a:{h:[158,96],t:'M138 106L96 120',l:'M94 121L62 132L30 144V148M138 106L138 146H160'}},
  tapis:{g:'M24 152H184M166 150L156 62H140',a:{h:[96,20],t:'M94 42L90 80',l:'M90 82L112 106L116 140H126M90 82L84 112L58 132L64 140M94 42L108 64L128 56M94 42L76 62L70 84',r:'M30 146H160'}},
  'leg-curl-sdr':{g:'M28 114H122M50 114V150M104 114V150M36 150H136',a:{h:[28,94],t:'M48 100H88',l:'M90 102L122 104L164 112M48 100L46 122L58 134',r:'M122 104L156 98',o:[157,98]},b:{h:[28,94],t:'M48 100H88',l:'M90 102L122 104L130 62M48 100L46 122L58 134',r:'M122 104L118 68',o:[117,66]}},
  'shoulder-press':{g:sedF+'M26 150V20M174 150V20M14 150H38M162 150H186',a:fronte({l:fr+spec([66,90],[64,64]),r:'M26 64H74M174 64H126'}),b:fronte({l:fr+spec([70,48],[74,22]),r:'M26 22H84M174 22H116'})},
  lat:{g:sedF+'M60 8H140M84 100H116',a:fronte({l:fr+spec([70,54],[60,30]),c:'M100 8V28',r:'M44 36L56 28H144L156 36'}),b:fronte({l:fr+spec([68,94],[64,70]),c:'M100 8V66',r:'M44 76L56 68H144L156 76'})},
  'lat-leve':{g:sedF+'M76 8H124M84 100H116',a:fronte({l:fr+spec([70,54],[60,30]),r:'M84 8L62 26L44 34M116 8L138 26L156 34'}),b:fronte({l:fr+spec([68,94],[64,70]),r:'M84 8L66 66L46 74M116 8L134 66L154 74'})},
  pectoral:{g:sedF+'M50 10H150M100 10V30',a:fronte({l:fr+spec([62,78],[36,74]),r:'M50 10L36 34V88M150 10L164 34V88'}),b:fronte({l:fr+spec([70,92],[94,86]),r:'M94 70V102M106 70V102'})},
  'chest-flight':{g:sedF+'M40 150V96M160 150V96M30 150H50M150 150H170',a:fronte({l:fr+spec([64,92],[38,80]),r:'M40 96L36 90V68M160 96L164 90V68'}),b:fronte({l:fr+spec([74,48],[90,24]),r:'M40 96L54 30L92 14V32M160 96L146 30L108 14V32'})},
  'calf-piedi':{g:'M26 150V10M10 150H50M84 144H122V150',a:{h:[80,30],t:'M80 52V86',l:'M80 88L80 116L79 144L94 138M80 52L94 68L98 46',r:'M26 42H100'},b:{h:[80,18],t:'M80 40V74',l:'M80 76L80 104L82 130L96 138M80 40L94 56L98 34',r:'M26 30H100'}},
  'hip-thrust-mac':{g:'M20 150H170M34 108H66M50 108V150',a:{h:[36,82],t:'M54 96L84 122',l:'M88 124L122 100L128 144H140M54 96L66 114L82 108',r:'M76 104L104 110'},b:{h:[32,88],t:'M54 98L90 98',l:'M92 98L128 100L128 144H140M54 98L68 112L84 90',r:'M76 84H106'}},
  'leg-ext':{g:sedia,a:lato({l:'M66 98L104 98L104 142H114M64 60L68 82L84 94',r:'M104 98L114 128',o:[116,130]}),b:lato({l:'M66 98L104 98L148 92L150 82M64 60L68 82L84 94',r:'M104 98L138 80',o:[138,80]})},
  'reverse-fly':{g:'M46 108H92M66 108V150M40 150H96M84 50V94M84 94L92 108M130 150V20',a:lato({l:gambeS+'M64 60L92 60L118 60',r:'M130 20L118 48V72'}),b:lato({l:gambeS+'M64 60L42 62L18 60',r:'M18 48V72'})},
  'pullover-mac':{g:sedia,a:lato({l:gambeS+'M64 58L82 36L64 14',r:'M76 60L94 34L70 10L58 12'}),b:lato({l:gambeS+'M64 58L82 82L108 88',r:'M60 74L82 96L110 98V84'})},
  'curl-mac':{g:sedia+'M76 92L108 84M94 90V108',a:lato({l:gambeS+'M64 60L94 78L122 84',r:'M98 90L126 92V74'}),b:lato({l:gambeS+'M64 60L94 78L104 50',r:'M100 84L112 54L98 46'})},
  'tric-mac':{g:'M50 150V14H64M30 150H120M50 78H66',a:{h:[80,22],t:'M80 44V80',l:piedi+'M80 44L80 70L102 52',r:'M84 74L110 54L102 42'},b:{h:[80,22],t:'M80 44V80',l:piedi+'M80 44L80 70L98 92',r:'M84 66L106 90L96 100'}},
  abduct:{g:'M76 112H124M76 150H124M100 112V150',a:fronte({l:'M94 108L92 118L92 146M106 108L108 118L108 146'+spec([76,92],[80,110]),r:'M80 114V136M120 114V136'}),b:fronte({l:'M94 108L66 116L54 146M106 108L134 116L146 146'+spec([76,92],[80,110]),r:'M50 112L42 134M150 112L158 134'})},
  adduct:{g:'M76 112H124M76 150H124M100 112V150',a:fronte({l:'M94 108L66 116L54 146M106 108L134 116L146 146'+spec([76,92],[80,110]),r:'M78 122L70 142M122 122L130 142'}),b:fronte({l:'M94 108L88 118L88 146M106 108L112 118L112 146'+spec([76,92],[80,110]),r:'M100 118V142'})},
  'leg-curl-piedi':{g:'M56 134H96M76 134V150M50 150H150M130 150V92M116 92H142',a:{h:[116,42],t:'M104 60L78 92',l:'M76 96L78 128L44 136M104 60L112 84L134 84',r:'M78 128L50 124',o:[48,124]},b:{h:[116,42],t:'M104 60L78 92',l:'M76 96L78 128L42 104M104 60L112 84L134 84',r:'M78 128L56 100',o:[54,98]}}
}})();
function figPosa(f,p,dx){const P=(d,k)=>d?`<path class="${k}" d="${d}"/>`:'';
  return`<g transform="translate(${dx})">${P(f.g,'fg')}${P(p.c,'fc')}${P(p.l,'fl')}${P(p.t,'ft')}<circle class="fh" cx="${p.h[0]}" cy="${p.h[1]}" r="11"/>${P(p.r,'fr')}${p.o?`<circle class="fo" cx="${p.o[0]}" cy="${p.o[1]}" r="8"/>`:''}</g>`}
// Miniatura per gli elenchi, nella posa più riconoscibile; '' se il figurino non c'è.
const DA_PARTENZA=new Set(['pressa','pulley','lat','lat-leve','high-row','pectoral','shoulder-press','crunch-cavo','adduct']);
function miniatura(id){const f=Object.hasOwn(FIG,id)&&FIG[id];return f?`<svg class="fig mini" viewBox="0 0 200 160" aria-hidden="true">${figPosa(f,DA_PARTENZA.has(id)||!f.b?f.a:f.b,0)}</svg>`:''}
function figurino(id,nome){const f=Object.hasOwn(FIG,id)&&FIG[id];if(!f)return'';
  return`<svg class="fig" viewBox="0 0 ${f.b?420:200} 160" role="img" aria-label="${nome}: ${f.b?'posizione di partenza e di arrivo':'posizione'}">${figPosa(f,f.a,0)}${f.b?`<path class="fa" d="M203 80H217M212 75L217 80L212 85"/>${figPosa(f,f.b,220)}`:''}</svg>`}
