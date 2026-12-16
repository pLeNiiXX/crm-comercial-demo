/* ============================================================================
 * CRM SIBOL · MODO DEMO
 * ----------------------------------------------------------------------------
 * Servidor falso que vive dentro del navegador. Intercepta TODAS las llamadas
 * que la CRM hace a Supabase y a las funciones de Netlify y contesta con datos
 * INVENTADOS. No sale ni un byte hacia los servidores reales.
 *
 *  · Los datos se generan al vuelo con una semilla fija (siempre los mismos) y
 *    con fechas RELATIVAS a hoy, así la demo nunca "envejece".
 *  · Lo que se cree o edite durante la demo se guarda en este navegador
 *    (localStorage 'demo_db_v1'). El botón "Reiniciar demo" lo borra.
 *  · Cualquier contraseña vale. "Administrador" entra como admin.
 * ========================================================================== */
(function(){
'use strict';

var DEMO_STORE = 'demo_db_v1';
var DAY = 86400000;

// ── Aleatorio con semilla (mismos datos en cada carga) ───────────────────────
function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; var t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
var R = mulberry32(161226);
function ri(a,b){ return a + Math.floor(R()*(b-a+1)); }
function rf(a,b){ return a + R()*(b-a); }
function pick(a){ return a[Math.floor(R()*a.length)]; }
function chance(p){ return R() < p; }
function wpick(pairs){ var t=0,i; for(i=0;i<pairs.length;i++) t+=pairs[i][1]; var x=R()*t; for(i=0;i<pairs.length;i++){ x-=pairs[i][1]; if(x<=0) return pairs[i][0]; } return pairs[pairs.length-1][0]; }
function shuffle(a){ a=a.slice(); for(var i=a.length-1;i>0;i--){ var j=Math.floor(R()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function uid(){ var s=''; for(var i=0;i<13;i++) s+= 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(R()*36)]; return s; }
function r2(x){ return Math.round(x*100)/100; }

// ── Fechas (todo relativo a HOY) ─────────────────────────────────────────────
var NOW = new Date(); NOW.setHours(12,0,0,0);
function ymd(d){ var m=d.getMonth()+1, dd=d.getDate(); return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(dd<10?'0':'')+dd; }
function addDays(d,n){ return new Date(d.getTime()+n*DAY); }
function daysAgo(n){ return addDays(NOW,-n); }
function iso(d){ return new Date(d.getTime() + ri(8,18)*3600000 - 12*3600000 + ri(0,59)*60000).toISOString(); }
function weekday(d){ var w=d.getDay(); if(w===6) return addDays(d,-1); if(w===0) return addDays(d,1); return d; }
function mkey(y,m){ return y+'-'+(m<10?'0':'')+m; }
// Meses con ventas: de enero de hace 3 años al último mes CERRADO
var CUR_Y = NOW.getFullYear(), CUR_M = NOW.getMonth()+1;
var LAST = (CUR_M===1) ? {y:CUR_Y-1,m:12} : {y:CUR_Y,m:CUR_M-1};
var FIRST_Y = LAST.y - 3;
var MONTHS = []; (function(){ for(var y=FIRST_Y;y<=LAST.y;y++) for(var m=1;m<=12;m++){ if(y===LAST.y && m>LAST.m) break; MONTHS.push({y:y,m:m,k:mkey(y,m)}); } })();
var YEARS = []; for(var _y=FIRST_Y;_y<=LAST.y;_y++) YEARS.push(String(_y));
function lastDayOf(y,m){ return new Date(y, m, 0).getDate(); }
var LAST_DATE = ymd(new Date(LAST.y, LAST.m-1, lastDayOf(LAST.y,LAST.m), 12));

// ── Equipo ficticio ─────────────────────────────────────────────────────────
var PROV = {
  'Bizkaia':[['Bilbao',43.263,-2.935,'480'],['Barakaldo',43.297,-2.989,'489'],['Durango',43.171,-2.630,'482'],['Getxo',43.356,-3.011,'489'],['Basauri',43.237,-2.886,'481']],
  'Gipuzkoa':[['Donostia',43.318,-1.981,'200'],['Irun',43.338,-1.789,'203'],['Eibar',43.184,-2.471,'206'],['Beasain',43.050,-2.200,'202']],
  'Álava':[['Vitoria-Gasteiz',42.846,-2.672,'010'],['Llodio',43.143,-2.962,'014']],
  'Cantabria':[['Santander',43.462,-3.809,'390'],['Torrelavega',43.349,-4.047,'393']],
  'Navarra':[['Pamplona',42.812,-1.645,'310'],['Tudela',42.061,-1.604,'315']],
  'Madrid':[['Madrid',40.416,-3.703,'280'],['Getafe',40.305,-3.732,'289'],['Alcalá de Henares',40.482,-3.364,'288'],['Coslada',40.426,-3.561,'288'],['Fuenlabrada',40.284,-3.794,'289']],
  'Toledo':[['Toledo',39.862,-4.027,'450'],['Illescas',40.122,-3.848,'452']],
  'Guadalajara':[['Guadalajara',40.633,-3.166,'190'],['Azuqueca de Henares',40.565,-3.267,'192']],
  'Valladolid':[['Valladolid',41.652,-4.724,'470']],
  'Burgos':[['Burgos',42.343,-3.697,'090'],['Miranda de Ebro',42.686,-2.947,'092']],
  'Barcelona':[['Barcelona',41.385,2.173,'080'],['Sabadell',41.548,2.107,'082'],['Terrassa',41.563,2.009,'082'],['Martorell',41.474,1.930,'087'],['Granollers',41.608,2.287,'084']],
  'Tarragona':[['Tarragona',41.118,1.245,'430'],['Reus',41.155,1.107,'432']],
  'Girona':[['Girona',41.979,2.821,'170']],
  'Lleida':[['Lleida',41.617,0.620,'250']],
  'Zaragoza':[['Zaragoza',41.649,-0.889,'500'],['Calatayud',41.353,-1.643,'503']],
  'Asturias':[['Oviedo',43.361,-5.849,'330'],['Gijón',43.532,-5.661,'332'],['Avilés',43.556,-5.924,'334']],
  'A Coruña':[['A Coruña',43.362,-8.411,'150'],['Ferrol',43.483,-8.236,'154'],['Santiago de Compostela',42.878,-8.544,'157']],
  'Pontevedra':[['Vigo',42.240,-8.720,'362'],['Pontevedra',42.431,-8.644,'360']],
  'León':[['León',42.598,-5.567,'240'],['Ponferrada',42.546,-6.596,'244']],
  'Lugo':[['Lugo',43.009,-7.556,'270']],
  'Valencia':[['Valencia',39.470,-0.376,'460'],['Paterna',39.502,-0.441,'469'],['Sagunto',39.680,-0.278,'465']],
  'Alicante':[['Alicante',38.345,-0.481,'030'],['Elche',38.267,-0.698,'032']],
  'Castellón':[['Castellón de la Plana',39.986,-0.051,'120'],['Vila-real',39.937,-0.101,'125']],
  'Sevilla':[['Sevilla',37.389,-5.984,'410'],['Dos Hermanas',37.283,-5.921,'417']],
  'Cádiz':[['Algeciras',36.140,-5.456,'112'],['Jerez de la Frontera',36.686,-6.136,'114']],
  'Huelva':[['Huelva',37.261,-6.944,'210']],
  'Málaga':[['Málaga',36.721,-4.421,'290']],
  'Granada':[['Granada',37.177,-3.598,'180']],
  'Almería':[['Almería',36.834,-2.463,'040']],
  'Murcia':[['Murcia',37.992,-1.130,'300'],['Cartagena',37.605,-0.986,'302']],
  'Albacete':[['Albacete',38.994,-1.858,'020']],
  'La Rioja':[['Logroño',42.465,-2.445,'260']],
  'Badajoz':[['Badajoz',38.879,-6.970,'060'],['Mérida',38.916,-6.344,'068']],
  'Córdoba':[['Córdoba',37.888,-4.779,'140']],
  'Jaén':[['Jaén',37.779,-3.784,'230']],
  'Illes Balears':[['Palma',39.570,2.650,'070']],
  'Las Palmas':[['Las Palmas de Gran Canaria',28.124,-15.430,'350']],
  'Santa Cruz de Tenerife':[['Santa Cruz de Tenerife',28.464,-16.251,'380']]
};
var COMERCIALES = {           // comercial interno → provincias
  'Aitor':          ['Bizkaia','Bizkaia','Gipuzkoa','Álava','Cantabria','Navarra'],
  'Marta Iglesias': ['Madrid','Madrid','Toledo','Guadalajara','Valladolid','Burgos'],
  'Pablo Santos':   ['Barcelona','Barcelona','Tarragona','Girona','Lleida','Zaragoza'],
  'Rubén':          ['Asturias','A Coruña','Pontevedra','León','Lugo'],
  'Nerea Urrutia':  null      // canal ópticas, toda España
};
var COMISIONISTAS = {         // comisionista → [comercial interno que lo lleva, provincias]
  'Hugo Navarro':  ['Marta Iglesias',['Valencia','Alicante','Castellón']],
  'Sergio Vidal':  ['Marta Iglesias',['Sevilla','Cádiz','Huelva']],
  'Iker Lasa':     ['Marta Iglesias',['Málaga','Granada','Almería']],
  'Daniel Prieto': ['Marta Iglesias',['Murcia','Albacete']],
  'Marcos Gil':    ['Aitor',['La Rioja']],
  'Álvaro Rey':    ['Rubén',['Badajoz']],
  'Lucía Herrero': ['Marta Iglesias',['Córdoba','Jaén']],
  'Carla Méndez':  ['Pablo Santos',['Illes Balears']],
  'Irene Soto':    ['Marta Iglesias',['Las Palmas','Santa Cruz de Tenerife']]
};
var INTERNOS = Object.keys(COMERCIALES);
var ALL_PROV = Object.keys(PROV);

// ── Nombres de empresa inventados ───────────────────────────────────────────
var RAICES = ['Arrieta','Ezkurra','Olabe','Murelaga','Peñalver','Castrejón','Valdeolmos','Barbadillo','Riaño','Montesol','Torrecilla','Navalón','Ribagorza','Iturbe','Garmendi','Llobera','Brañas','Cebreiro','Salcedo','Albarrán','Lezama','Urkiola','Monteagudo','Valverde','Cardeñosa','Fontanar','Altamira','Robledal','Ondarra','Zubieta','Larraga','Peñarrubia','Sotomayor','Villalar','Campomar','Alcorce','Berrioz','Mendaro','Elorriaga','Gorbea','Aranzadi','Txindoki','Sierramar','Cantalar','Pinilla','Ebrosa','Tajomar','Duerosur','Miralrío','Alzola','Belandia','Ugalde','Galdós','Rañeces','Ortigal','Montejurra','Vallehermoso','Torrealba','Ibarbide','Aiztondo','Lantaron','Somorrostro','Pedrosa','Navarrete','Quintanar','Arenales','Tormes','Carrascal','Vilanova','Morella','Benicarló','Ripoll','Solsona','Tremp','Cambados','Ribadeo','Navia','Cangas','Laredo','Sopelana','Bermeo','Zierbena','Lekeitio','Ondárroa','Azpeitia','Legazpi','Tolosa','Oñati','Bergara','Agurain','Estella','Olite','Sangüesa','Tafalla','Alfaro','Haro','Nájera','Arnedo'];
var SUF = ['','','','',' Hermanos',' e Hijos',' Ibérica',' del Norte',' Levante',' Industrial',' Group',' Atlántica',' 2000',' Sur'];
var LEGAL = [' S.L.',' S.L.',' S.L.',' S.A.',' S.L.U.',' S.Coop.'];
var PREF = {
  'Distribuidor': ['Suministros Industriales','Suministros','Ferretería Industrial','Distribuciones','Protección Laboral','Vestuario Laboral','Seguridad Integral','Comercial','Suministros Técnicos','EPIS'],
  'Industrial': ['Talleres','Metalúrgica','Mecanizados','Fundiciones','Calderería','Estampaciones','Industrias','Transformados','Química','Plásticos','Aislamientos','Montajes','Galvanizados','Papelera','Pinturas'],
  'Construcción': ['Construcciones','Excavaciones','Hormigones','Obras y Servicios','Estructuras','Reformas','Demoliciones'],
  'Usuario': ['Frigoríficos','Conservas','Transportes','Limpiezas','Mantenimientos','Servicios Ambientales','Bodegas','Cárnicas','Astilleros','Aserradero'],
  'Optica': ['Óptica','Óptica','Ópticas','Centro Óptico','Visión']
};
var NOMBRES = ['Ane','Jon','Miren','Iñigo','Leire','Asier','Carmen','Javier','Lucía','David','Marta','Sergio','Elena','Pedro','Ana','Raúl','Laura','Fernando','Nuria','Alberto','Isabel','Mikel','Patricia','Rafael','Cristina','Jorge','Beatriz','Óscar','Silvia','Manuel','Rosa','Ignacio','Teresa','Gorka','Amaia','Unai','Olatz','Xavier','Montse','Jordi'];
var APELLIDOS = ['Etxeberria','García','Fernández','López','Martínez','Sánchez','Pérez','Gómez','Ruiz','Hernández','Jiménez','Díaz','Moreno','Álvarez','Romero','Alonso','Gutiérrez','Navarro','Torres','Domínguez','Gil','Vázquez','Serrano','Ramos','Blanco','Ortega','Delgado','Castro','Ortiz','Rubio','Marín','Sanz','Iriarte','Agirre','Zabala','Olaizola','Puig','Ferrer','Vidal','Rivas'];
var CARGOS = ['Resp. compras','Técnico PRL','Gerente','Jefe de almacén','Resp. mantenimiento','Administración','Jefe de taller','Encargado'];

function slug(s){ return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/s\.l\.u?\.?|s\.a\.|s\.coop\./g,'').replace(/[^a-z0-9]+/g,'').slice(0,18); }

// ── Generación (perezosa: la 1.ª vez que la CRM pide algo) ───────────────────
var DB = null, SAP = null;

function catalogo(){
  var cat = window.__DEMO_CATALOG || [];
  return (cat||[]).filter(function(p){ var pr=parseFloat(p.price); return p.ref && p.name && pr>0; })
    .map(function(p){ return { ref:p.ref, name:p.name, price:parseFloat(p.price), cat:p.cat||'', fam:p.family||p.cat||'' }; });
}

function generar(){
  R = mulberry32(161226);
  var CAT = catalogo();
  var consumibles = CAT.filter(function(p){ return p.price < 120 && !/Gafas de Diseño|MANTENIMIENTO/i.test(p.fam); });
  var equipos     = CAT.filter(function(p){ return p.price >= 120 && p.price < 3000; });
  var opticos     = CAT.filter(function(p){ return /Gafas de Diseño|Gafas/i.test(p.fam); });
  if(!consumibles.length) consumibles = CAT; if(!equipos.length) equipos = CAT; if(!opticos.length) opticos = CAT;

  var clients = [], usados = Object.create(null), n = 0;
  function nuevoNombre(sector){
    for(var t=0;t<50;t++){
      var nm = pick(PREF[sector]) + ' ' + pick(RAICES) + (sector==='Optica' ? '' : pick(SUF)) + pick(LEGAL);
      if(!usados[nm]){ usados[nm]=1; return nm; }
    }
    return 'Empresa Demo ' + (++n) + ' S.L.';
  }
  function lugar(provs){ var pv = pick(provs), c = pick(PROV[pv]); return { provincia:pv, ciudad:c[0], lat5:+(c[1]+rf(-.05,.05)).toFixed(5), lng:+(c[2]+rf(-.06,.06)).toFixed(5), cp:c[3]+ri(0,99).toString().padStart(2,'0') }; }

  var idx = 0;
  function alta(comercial, comisionista, provs, sector){
    idx++;
    var id = 'C' + String(idx).padStart(5,'0');
    var empresa = nuevoNombre(sector);
    var L = lugar(provs);
    var nom = pick(NOMBRES), ape = pick(APELLIDOS);
    var dom = slug(empresa) + '-demo.es';
    var estado = wpick([['activo',44],['potencial',46],['contactado',10]]);
    var c = {
      id:id, codCliente: estado==='activo' ? id : '', empresa:empresa,
      contacto: nom+' '+ape+' ('+pick(CARGOS)+')', email: slug(nom)+'.'+slug(ape)+'@'+dom,
      tel: (chance(.5)?'6':'9') + String(ri(10000000,99999999)),
      direccion: pick(['Polígono Industrial ','Calle ','Avenida ','Pol. Ind. ','Camino ']) + pick(RAICES) + ', ' + ri(1,120),
      cp:L.cp, ciudad:L.ciudad, provincia:L.provincia, pais:'España',
      sector: sector==='Optica' ? 'Optica' : sector, comercial:comercial, comisionista:comisionista||null, comerciales_extra:[],
      potencial:'bajo', estadoRelacion:estado, tipo: sector==='Distribuidor' ? 'dist' : (sector==='Optica'?'':'final'),
      nif: pick(['B','B','B','A','F']) + String(ri(10000000,99999999)), descuento: sector==='Distribuidor' ? pick([0,5,10,15,20,25]) : pick([0,0,5,10]),
      lat:L.lat5, lng:L.lng, notas:'', createdAt: ymd(daysAgo(ri(200,1300))), origen:null,
      updatedAt: iso(daysAgo(ri(1,180))), updatedBy: comercial,
      distribuidor:null, distribuidorId:null, matrizId:null, delegacionSap:null
    };
    clients.push(c);
    return c;
  }
  var SECT_INT = [['Distribuidor',45],['Industrial',25],['Construcción',10],['Usuario',20]];
  INTERNOS.forEach(function(com){
    var provs = COMERCIALES[com];
    var nCli = com==='Nerea Urrutia' ? 70 : ri(75,95);
    for(var i=0;i<nCli;i++){
      if(com==='Nerea Urrutia') alta(com, null, ALL_PROV, 'Optica');
      else alta(com, null, provs, wpick(SECT_INT));
    }
  });
  Object.keys(COMISIONISTAS).forEach(function(cm){
    var def = COMISIONISTAS[cm], nCli = ri(12,26);
    for(var i=0;i<nCli;i++) alta(def[0], cm, def[1], wpick(SECT_INT));
  });

  // ── Ventas (formato de los ficheros de SAP) ──
  var consum = { meta:{}, clientes:{}, name_index:{} };
  var skusF = { meta:{ generado_de: LAST_DATE, clientes:0 }, skus:{}, dirs:{} };
  var monthly = {}; MONTHS.forEach(function(M){ monthly[M.k] = { mes:M.k, generado: ymd(NOW)+' 08:00', clientes:{} }; });
  var totalImp = 0, totalLin = 0, skuSet = Object.create(null);

  clients.forEach(function(c){
    if(c.estadoRelacion !== 'activo') return;
    var tam = wpick([['grande',9],['medio',31],['peq',60]]);
    var anual = tam==='grande' ? rf(25000,140000) : tam==='medio' ? rf(4000,24000) : rf(400,3800);
    if(c.sector==='Optica') anual = anual*0.25;
    var patron = wpick([['estable',40],['crece',22],['cae',20],['perdido',9],['nuevo',9]]);
    var freq = tam==='grande' ? ri(10,22) : tam==='medio' ? ri(5,12) : ri(2,6);
    var startIdx = patron==='nuevo' ? ri(MONTHS.length-20, MONTHS.length-6) : ri(0,6);
    var stopIdx = patron==='perdido' ? MONTHS.length - ri(7,15) : MONTHS.length;
    if(patron==='cae' && chance(.5)) stopIdx = MONTHS.length - ri(2,5);
    // productos habituales
    var pool = c.sector==='Optica' ? opticos : (chance(.25) ? consumibles.concat(equipos.slice(0,40)) : consumibles);
    var prods = shuffle(pool).slice(0, c.sector==='Optica' ? ri(3,8) : ri(4,14));
    var pesos = prods.map(function(){ return Math.pow(R(), 2) + .05; });
    var reg = { nombre:c.empresa.toUpperCase(), comercial:(c.comisionista||c.comercial).toUpperCase(), zona:c.provincia.toUpperCase(),
      importe_total:0, lineas:0, skus:0, primera:'', ultima:'', dias_sin_compra:0, en_riesgo:0, n_alert:0, n_churn:0, n_overdue:0, by_year:{}, monthly:[] };
    YEARS.forEach(function(y){ reg.by_year[y]=0; });
    var sk = prods.map(function(p){ return { ref:p.ref, name:p.name, fam:(p.cat||'').toUpperCase(), price:p.price, qty:0, imp:0, lin:0, qa:0, dates:[], imp_by_year:{}, qty_by_year:{} }; });
    sk.forEach(function(s){ YEARS.forEach(function(y){ s.imp_by_year[y]=0; s.qty_by_year[y]=0; }); });
    var pedidos = 0;
    MONTHS.forEach(function(M, mi){
      if(mi < startIdx || mi >= stopIdx) return;
      var t = mi/MONTHS.length;
      var factor = patron==='crece' ? .55+.9*t : patron==='cae' ? 1.35-.85*t : 1;
      var estac = 1 + .25*Math.sin((M.m-3)/12*2*Math.PI);
      if(!chance(Math.min(.97, freq/12 * (M.m===8 ? .5 : 1)))) return;
      var v = anual/freq * factor * estac * rf(.55,1.5);
      v = Math.max(25, Math.round(v));
      var nl = Math.min(sk.length, ri(1,3)), elegidos = [];
      for(var k=0;k<nl;k++){ var s = wpick(sk.map(function(x,i){ return [i,pesos[i]]; })); if(elegidos.indexOf(s)<0) elegidos.push(s); }
      var day = ri(1, lastDayOf(M.y,M.m)), fecha = ymd(new Date(M.y, M.m-1, day, 12));
      var prodsMes = [], resto = v;
      elegidos.forEach(function(si, j){
        var s = sk[si], imp = j===elegidos.length-1 ? resto : Math.round(resto*rf(.35,.7)); resto -= imp;
        var qty = Math.max(1, Math.round(imp / s.price));
        s.qty += qty; s.imp += imp; s.lin += 1; s.dates.push(fecha);
        s.imp_by_year[String(M.y)] += imp; s.qty_by_year[String(M.y)] += qty;
        if(mi >= MONTHS.length-12) s.qa += qty;
        prodsMes.push([s.name, imp, qty]);
      });
      reg.monthly.push({ m:M.k, v:v, q:prodsMes.reduce(function(a,p){ return a+p[2]; },0) });
      reg.by_year[String(M.y)] += v; reg.importe_total += v; reg.lineas += elegidos.length; pedidos++;
      if(!reg.primera || fecha < reg.primera) reg.primera = fecha;
      if(!reg.ultima || fecha > reg.ultima) reg.ultima = fecha;
      monthly[M.k].clientes[c.id] = { v:v, prods:prodsMes.sort(function(a,b){ return b[1]-a[1]; }) };
    });
    if(!reg.ultima){ c.estadoRelacion = 'potencial'; c.codCliente=''; return; }
    reg.dias_sin_compra = Math.round((NOW - new Date(reg.ultima+'T12:00:00'))/DAY);
    var skOut = [];
    sk.forEach(function(s){
      if(!s.lin) return;
      s.dates.sort(); var ult = s.dates[s.dates.length-1];
      var cad = s.lin>1 ? Math.round((new Date(ult) - new Date(s.dates[0]))/DAY/(s.lin-1)) : 0;
      var hace = Math.round((NOW - new Date(ult+'T12:00:00'))/DAY);
      var st = s.lin<=1 ? 'oneoff' : hace < cad*.8 ? 'ok' : hace < cad*1.2 ? 'soon' : hace < cad*2.5 ? 'overdue' : 'churn';
      if(st==='overdue'){ reg.n_overdue++; reg.n_alert++; reg.en_riesgo += Math.round(s.imp/Math.max(1,YEARS.length)); }
      if(st==='churn'){ reg.n_churn++; reg.n_alert++; reg.en_riesgo += Math.round(s.imp/Math.max(1,YEARS.length)); }
      if(st==='soon') reg.n_alert++;
      skuSet[s.ref] = 1;
      skOut.push({ ref:s.ref, name:s.name, fam:s.fam, qty:s.qty, imp:Math.round(s.imp), lin:s.lin, qa:s.qa, cad:cad, hace:hace, ult:ult, st:st, imp_by_year:s.imp_by_year, qty_by_year:s.qty_by_year });
    });
    skOut.sort(function(a,b){ return b.imp-a.imp; });
    reg.skus = skOut.length;
    consum.clientes[c.id] = reg;
    consum.name_index[normalizar(c.empresa)] = c.id;
    skusF.skus[c.id] = skOut;
    var byD = {}; YEARS.forEach(function(y){ byD[y]=reg.by_year[y]; });
    skusF.dirs[c.id] = [{ d:'Dirección principal', raw:['ENVIOF'], imp:reg.importe_total, by:byD, ult:reg.ultima, ped:pedidos, top: skOut.slice(0,5).map(function(s){ return [s.name, s.imp]; }) }];
    totalImp += reg.importe_total; totalLin += reg.lineas;
    // Campos de la ficha que vienen del Excel
    c.factTotalExcel = reg.importe_total;
    c.margenPctExcel = r2(rf(24,41));
    c.margenTotalExcel = Math.round(reg.importe_total * c.margenPctExcel/100);
    c.ultimaCompra = reg.ultima; c.primeraCompra = reg.primera; c.diasSinCompra = reg.dias_sin_compra;
    c.nSkus = reg.skus; c.nLineas = reg.lineas; c.enRiesgoExcel = reg.en_riesgo; c.nAlertSkus = reg.n_alert;
    c.potencial = tam==='grande' ? 'alto' : tam==='medio' ? 'medio' : 'bajo';
    c._patron = patron;
  });
  clients.forEach(function(c){ if(c.estadoRelacion!=='activo' && chance(.15)) c.potencial = 'medio'; });
  consum.meta = { ultima_fecha:LAST_DATE, total_clientes:Object.keys(consum.clientes).length, total_lineas:totalLin, total_skus:Object.keys(skuSet).length,
    importe_total:totalImp, rango_fechas:{ inicio:MONTHS[0].k+'-01', fin:LAST_DATE }, generated_at: ymd(NOW)+' 08:00', version:'v3-yearly-breakdown', skus_en:'consumption-skus.json' };
  skusF.meta.clientes = consum.meta.total_clientes;

  // ── Visitas, ofertas, tareas, agenda ──
  var byCom = {}; INTERNOS.forEach(function(k){ byCom[k] = clients.filter(function(c){ return c.comercial===k; }); });
  var RESULT = [['Interesado — pendiente oferta',34],['Visita rutinaria',28],['En proceso de decisión',13],['Oferta presentada',10],['Pedido confirmado',10],['No interesado actualmente',5]];
  var TIPO = [['Visita presencial',80],['Llamada telefónica',15],['Email',5]];
  var TEMAS = ['mascarillas FFP2 y FFP3','filtros para semimáscara','gafas de seguridad','tapones a medida','cascos con pantalla','equipos de escape','equipos motorizados','protección auditiva','renovación de stock de EPI','formación en ajuste de mascarillas','gafas graduadas de seguridad','reposición de filtros'];
  function comentario(res, c){
    var t = pick(TEMAS);
    var M = {
      'Interesado — pendiente oferta': ['Reunión con '+c.contacto.split(' (')[0]+'. Quieren precio de '+t+' para el próximo trimestre. Preparar oferta.', 'Les interesa cambiar de proveedor en '+t+'. Piden oferta con volumen anual.', 'Buena acogida. Han probado muestras de '+t+' y quieren cotización.'],
      'Visita rutinaria': ['Visita de seguimiento. Todo correcto con el último pedido. Comentan que les va bien la entrega en 48 h.', 'Repaso de consumos y stock en almacén. Sin incidencias.', 'Pasamos a saludar y dejar catálogo nuevo de '+t+'.'],
      'En proceso de decisión': ['Están comparando con otra marca en '+t+'. Deciden a final de mes.', 'Pendiente de aprobación del técnico de PRL para '+t+'.'],
      'Oferta presentada': ['Presentada oferta de '+t+'. Revisan con dirección esta semana.', 'Entregada la oferta en mano y explicadas las condiciones.'],
      'Pedido confirmado': ['Confirman pedido de '+t+'. Entrega la semana que viene.', 'Cierran pedido tras la prueba de '+t+'. Muy contentos.'],
      'No interesado actualmente': ['De momento no necesitan nada, tienen stock para meses. Volver a llamar en primavera.', 'Han firmado con otro proveedor por un año.']
    };
    return pick(M[res]);
  }
  function siguiente(res){
    return ({ 'Interesado — pendiente oferta':'Enviar oferta', 'Visita rutinaria':'Visita de seguimiento en 1-2 meses', 'En proceso de decisión':'Llamar para conocer la decisión',
      'Oferta presentada':'Seguimiento de la oferta', 'Pedido confirmado':'Confirmar entrega y satisfacción', 'No interesado actualmente':'Volver a contactar en 3 meses' })[res];
  }
  var visits = [], offers = [], tareas = [], meetings = [], timeline = [];
  var docNum = 1;
  function nuevaOferta(c, com, fecha, status){
    var pool = c.sector==='Optica' ? opticos : (chance(.3) ? equipos : consumibles);
    var rows = shuffle(pool).slice(0, ri(1,4)).map(function(p){
      var disc = pick([0,0,5,10,15,20]), qty = p.price > 200 ? ri(1,6) : pick([10,20,50,100,200,500]);
      return { qty:qty, ref:p.ref, disc:disc, name:p.name, price:p.price, netUnit:r2(p.price*(1-disc/100)), unitPrice:p.price };
    });
    var amount = rows.reduce(function(a,r){ return a + r.qty*r.netUnit; }, 0);
    var o = { id:uid(), clientId:c.id, comercial:com, date:ymd(fecha), docNum:docNum++, status:status, amount:amount.toFixed(2),
      products: rows.map(function(r){ return r.ref+' · '+r.name+' — '+r.qty+' uds'+(r.disc?' (-'+r.disc+'%)':''); }).join('\n'),
      productRows:rows, validUntil:ymd(addDays(fecha,30)), notes:'', emails:null, _qty_unit_v2:true,
      feedback: status==='Aceptada' ? pick(['Aceptada tras ajustar plazo de entrega.','Aceptan precio. Pedido en curso.','OK de compras, pedido recibido.']) : status==='Rechazada' ? pick(['Precio por encima de la competencia.','Lo aplazan al año que viene.','Se quedan con su proveedor actual.']) : '',
      updatedAt: iso(addDays(fecha, status==='Enviada'?0:ri(3,20))), updatedBy:com };
    offers.push(o);
    return o;
  }
  INTERNOS.forEach(function(com){
    var cart = byCom[com]; if(!cart.length) return;
    var nVis = com==='Nerea Urrutia' ? 70 : ri(85,115);
    for(var i=0;i<nVis;i++){
      var ago = Math.floor(Math.pow(R(),1.6)*240);            // más visitas recientes
      var fecha = weekday(daysAgo(ago));
      var c = wpick(cart.map(function(x){ return [x, x.estadoRelacion==='activo'?3:x.estadoRelacion==='contactado'?2:1]; }));
      var res = wpick(RESULT);
      var v = { id:uid(), clientId:c.id, comercial:com, date:ymd(fecha), tipo:wpick(TIPO), result:res, comment:comentario(res,c), nextAction:siguiente(res),
        offerId:'', productsDiscussed:[], tareas:[], updatedAt:iso(fecha), updatedBy:com };
      if(res==='Oferta presentada' || (res==='Interesado — pendiente oferta' && ago > 12 && chance(.6))){
        var st = ago < 20 ? 'Enviada' : wpick([['Aceptada',50],['Enviada',30],['Rechazada',20]]);
        var o = nuevaOferta(c, com, addDays(fecha, res==='Oferta presentada'?0:ri(1,6)), st);
        v.offerId = o.id;
      }
      if(ago < 45 && chance(.55)){
        var due = addDays(fecha, ri(5,25));
        var tt = { id:uid(), clientId:c.id, texto: v.nextAction+' — '+c.empresa, dueDate:ymd(due), prioridad:wpick([['alta',40],['media',45],['baja',15]]),
          hecha: due < NOW && chance(.55), creadaEn:ymd(fecha), sourceVisitId:v.id, fromActionPlan:true, updatedAt:iso(fecha) };
        tareas.push(tt);
        v.tareas.push({ id:uid(), hecha:tt.hecha, texto:tt.texto, creadaEn:tt.creadaEn });
      }
      if(c.estadoRelacion==='potencial' && chance(.5)) c.estadoRelacion = 'contactado';
      visits.push(v);
    }
    // agenda: próximas 3 semanas
    for(var j=0;j<ri(5,9);j++){
      var cm = pick(cart), d = weekday(addDays(NOW, ri(0,21)));
      meetings.push({ id:uid(), clientId:cm.id, comercial:com, date:ymd(d), time:pick(['09:00','09:30','10:00','11:00','12:00','16:00','17:00']), duration:pick(['30','60','60','90']),
        type:'Visita', title:'Visita — '+cm.empresa, notes:pick(['Llevar muestras','Presentar novedades','Revisar consumos del año','Cerrar condiciones 2027','']), updatedAt:iso(daysAgo(ri(1,10))), updatedBy:com });
    }
  });
  visits.sort(function(a,b){ return a.date < b.date ? 1 : -1; });
  // Timeline (actividad reciente)
  visits.slice(0,40).forEach(function(v){
    var c = clients.find(function(x){ return x.id===v.clientId; });
    timeline.push({ id:uid(), date:v.updatedAt, icon: v.result==='Pedido confirmado' ? 'fa-trophy' : 'fa-handshake', color: v.result==='Pedido confirmado' ? '#22c55e' : '#3b82f6',
      text: v.comercial+' registró '+(v.tipo==='Llamada telefónica'?'una llamada':'una visita')+' a '+(c?c.empresa:'cliente')+' · '+v.result, user:v.comercial, updatedAt:v.updatedAt, updatedBy:v.comercial });
  });
  offers.slice(-20).forEach(function(o){
    var c = clients.find(function(x){ return x.id===o.clientId; });
    timeline.push({ id:uid(), date:o.updatedAt, icon:'fa-file-invoice-dollar', color:'#f59e0b', text:o.comercial+' creó la oferta nº '+o.docNum+' para '+(c?c.empresa:'cliente')+' ('+Number(o.amount).toLocaleString('es-ES',{maximumFractionDigits:0})+' €)', user:o.comercial, updatedAt:o.updatedAt, updatedBy:o.comercial });
  });
  timeline.sort(function(a,b){ return a.date < b.date ? 1 : -1; });

  var stockRefs = {}; CAT.forEach(function(p){ stockRefs[p.ref] = chance(.12) ? 0 : ri(0, p.price>200 ? 25 : 900); });

  DB = {
    store: {
      visits:visits, offers:offers, clienteTareas:tareas, meetings:meetings, timeline:timeline, deletions:[],
      config:{ name:'', role:'', zone:'', notifyFrom:'CRM Demo <noreply@demo.local>', notifyOffer:false, notifyVisit:false, notifyClient:false, overdueDays:'30', warningDays:'15', offerFollowup:'14', offerValidity:'30' },
      stock:{ refs:stockRefs, fecha:ymd(daysAgo(3)), fuente:'Stock de demostración', subidoEn:iso(daysAgo(3)) }
    },
    clientes: clients.map(function(c){ var o = Object.assign({}, c); delete o._patron; o.created_at = o.createdAt; delete o.createdAt; return o; }),
    stamps: {}
  };
  SAP = { consumption:consum, skus:skusF, monthly:monthly, comisiones:comisiones(clients, consum, skusF, monthly) };
}

function normalizar(name){
  return String(name||'').toUpperCase().replace(/[\.,]/g,' ')
    .replace(/\b(S\s*L\s*U?|S\s*A|S\s*L|S\s*COOP|C\s*B|SOCIEDAD LIMITADA|SOCIEDAD ANONIMA|SOCIEDAD COOPERATIVA|SCL)\b/g,'')
    .replace(/\s+/g,' ').trim();
}

// Informe de comisiones a partir de las ventas de los clientes de cada comisionista
function comisiones(clients, consum, skusF, monthly){
  var y0 = String(LAST.y-1), y1 = String(LAST.y), y_1 = String(LAST.y-2);
  var meses = MONTHS.filter(function(M){ return M.y >= LAST.y-1; }).map(function(M){ return M.k; });
  var pct = 0.058;
  var out = [], gMes = {}; meses.forEach(function(m){ gMes[m] = {venta:0,comision:0}; });
  var G = { venta2024:0, venta2025:0, com2025:0, venta2026:0, com2026:0 };
  Object.keys(COMISIONISTAS).forEach(function(nombre){
    var mis = clients.filter(function(c){ return c.comisionista===nombre && consum.clientes[c.id]; });
    var porMes = meses.map(function(m){
      var v = mis.reduce(function(a,c){ var r = monthly[m].clientes[c.id]; return a + (r ? r.v : 0); }, 0);
      gMes[m].venta += v; gMes[m].comision += v*pct; return { mes:m, venta:r2(v), comision:r2(v*pct) };
    });
    var fams = {}, refs = {}, cls = [];
    var vY = function(c,y){ return consum.clientes[c.id].by_year[y] || 0; };
    mis.forEach(function(c){
      var cf = {};
      (skusF.skus[c.id]||[]).forEach(function(s){
        var a = s.imp_by_year[y0]||0, b = s.imp_by_year[y1]||0; if(!a && !b) return;
        var fam = s.fam || 'OTROS';
        fams[fam] = fams[fam] || { fam:fam, venta:0, comision:0, venta2025:0, venta2026:0 };
        fams[fam].venta += a+b; fams[fam].venta2025 += a; fams[fam].venta2026 += b;
        refs[s.ref] = refs[s.ref] || { itemCode:s.ref, itemName:s.name, venta:0, comision:0, venta2025:0, venta2026:0 };
        refs[s.ref].venta += a+b; refs[s.ref].venta2025 += a; refs[s.ref].venta2026 += b;
        cf[fam] = cf[fam] || { fam:fam, venta:0, comision:0, venta2025:0, venta2026:0, com2025:0, com2026:0, refs:[] };
        cf[fam].venta += a+b; cf[fam].venta2025 += a; cf[fam].venta2026 += b;
        cf[fam].refs.push({ itemCode:s.ref, itemName:s.name, origen: chance(.8)?'Sibol':'Spasciani', cantidad:(s.qty_by_year[y0]||0)+(s.qty_by_year[y1]||0), venta:r2(a+b), comision:r2((a+b)*pct), venta2025:r2(a), venta2026:r2(b), com2025:r2(a*pct), com2026:r2(b*pct) });
      });
      var familias = Object.keys(cf).map(function(k){ var f = cf[k]; f.comision=r2(f.venta*pct); f.com2025=r2(f.venta2025*pct); f.com2026=r2(f.venta2026*pct); f.venta=r2(f.venta); f.venta2025=r2(f.venta2025); f.venta2026=r2(f.venta2026); return f; }).sort(function(a,b){ return b.venta-a.venta; });
      var a = vY(c,y0), b = vY(c,y1);
      if(a||b) cls.push({ codigo:c.id, nombre:c.empresa.toUpperCase(), venta:r2(a+b), comision:r2((a+b)*pct), venta2025:r2(a), venta2026:r2(b), com2025:r2(a*pct), com2026:r2(b*pct), familias:familias });
    });
    cls.sort(function(a,b){ return b.venta-a.venta; });
    var v24 = mis.reduce(function(a,c){ return a+vY(c,y_1); },0), v25 = mis.reduce(function(a,c){ return a+vY(c,y0); },0), v26 = mis.reduce(function(a,c){ return a+vY(c,y1); },0);
    var same25 = mis.reduce(function(a,c){ return a + consum.clientes[c.id].monthly.filter(function(x){ return x.m.slice(0,4)===y0 && +x.m.slice(5) <= LAST.m; }).reduce(function(s,x){ return s+x.v; },0); },0);
    var fix = function(o){ o.venta=r2(o.venta); o.comision=r2(o.venta*pct); o.venta2025=r2(o.venta2025); o.venta2026=r2(o.venta2026); return o; };
    G.venta2024 += v24; G.venta2025 += v25; G.venta2026 += v26;
    out.push({ nombre:nombre, venta:r2(v25+v26), comision:r2((v25+v26)*pct), venta2024:r2(v24), venta2025:r2(v25), com2025:r2(v25*pct), venta2026:r2(v26), com2026:r2(v26*pct),
      venta2025_enemay:r2(same25), venta2026_enemay:r2(v26), crecimiento: same25 ? Math.round((v26/same25-1)*1000)/10 : 0,
      nClientes:cls.length, nRef:Object.keys(refs).length, origen:{ Sibol:r2((v25+v26)*.8), Spasciani:r2((v25+v26)*.2) },
      topFamilias:Object.keys(fams).map(function(k){ return fix(fams[k]); }).sort(function(a,b){ return b.venta-a.venta; }).slice(0,19),
      topRefs:Object.keys(refs).map(function(k){ return fix(refs[k]); }).sort(function(a,b){ return b.venta-a.venta; }).slice(0,12),
      porMes:porMes, clientes:cls });
  });
  out.sort(function(a,b){ return b.venta-a.venta; });
  var ML = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  return { generado:'datos de demostración', meses:meses, periodoLabel:'Ene–'+ML[LAST.m-1], periodoUltimoMes:LAST.m,
    global:{ porMes:meses.map(function(m){ return { mes:m, venta:r2(gMes[m].venta), comision:r2(gMes[m].comision) }; }),
      venta2024:r2(G.venta2024), venta2025:r2(G.venta2025), com2025:r2(G.venta2025*pct), venta2026:r2(G.venta2026), com2026:r2(G.venta2026*pct), nComisionistas:out.length },
    comisionistas:out };
}

// ── Persistencia de lo que se toca durante la demo ───────────────────────────
function cargarCambios(){
  try { var s = JSON.parse(localStorage.getItem(DEMO_STORE) || 'null'); if(s && s.v === 1) return s; } catch(e){}
  return { v:1, store:{}, clientes:{}, borrados:{} };
}
var CAMBIOS = cargarCambios();
function guardarCambios(){ try { localStorage.setItem(DEMO_STORE, JSON.stringify(CAMBIOS)); } catch(e){} }
function asegurar(){
  if(DB) return;
  generar();
  Object.keys(CAMBIOS.store).forEach(function(k){ DB.store[k] = CAMBIOS.store[k]; });
  var byId = Object.create(null); DB.clientes.forEach(function(c,i){ byId[c.id] = i; });
  Object.keys(CAMBIOS.clientes).forEach(function(id){ if(id in byId) DB.clientes[byId[id]] = CAMBIOS.clientes[id]; else DB.clientes.push(CAMBIOS.clientes[id]); });
  DB.clientes = DB.clientes.filter(function(c){ return !CAMBIOS.borrados[c.id]; });
  DB.clientes.sort(function(a,b){ return a.id < b.id ? -1 : 1; });
}
window.__demoReset = function(){
  try {
    localStorage.removeItem(DEMO_STORE);
    Object.keys(localStorage).forEach(function(k){ if(/^sb_|^crm_|^sibol|^draft|^demo/i.test(k)) localStorage.removeItem(k); });
    sessionStorage.clear();
  } catch(e){}
  try { caches.delete('sibol-datos-sap'); } catch(e){}
  location.reload();
};

// Sustituye a la tabla BILLING (facturación por cliente) que la CRM real lleva incrustada
window.__demoBilling = function(){
  asegurar();
  var out = {}, yPrev = String(CUR_Y-1), yCur = String(CUR_Y);
  Object.keys(SAP.consumption.clientes).forEach(function(id){
    var by = SAP.consumption.clientes[id].by_year || {};
    out[id] = { f2025: by[yPrev] || 0, f2026q1: by[yCur] || 0 };
  });
  return out;
};
// Las migraciones de datos de la CRM real no tienen sentido aquí (y harían guardados antes del login)
try { ['migration_estado_relacion_v1','migration_commercial_names_v1','migration_offers_units_v2','migration_ivan_paulino_done']
  .forEach(function(k){ if(!localStorage.getItem(k)) localStorage.setItem(k, '1'); }); } catch(e){}

// ── Respuestas ───────────────────────────────────────────────────────────────
function json(body, status, headers){
  var h = Object.assign({ 'Content-Type':'application/json' }, headers||{});
  return Promise.resolve(new Response(body === undefined ? '' : JSON.stringify(body), { status: status||200, headers: h }));
}
function b64u(o){ return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_'); }
function token(name, role){
  var exp = Math.floor(Date.now()/1000) + 12*3600;
  return b64u({alg:'HS256',typ:'JWT'}) + '.' + b64u({ sub:'demo-'+slug(name), role:'authenticated', app_role:role, user_metadata:{ name:name }, exp:exp }) + '.demo';
}
function q(url, k){ var m = new RegExp('[?&]'+k+'=([^&]*)').exec(url); return m ? decodeURIComponent(m[1]) : null; }
function leerBody(init){ try { return init && init.body ? JSON.parse(init.body) : null; } catch(e){ return null; } }

function crmStore(url, init){
  var method = (init && init.method || 'GET').toUpperCase();
  if(method === 'POST'){
    var b = leerBody(init); var filas = Array.isArray(b) ? b : (b ? [b] : []);
    filas.forEach(function(f){ if(!f || !f.id) return; DB.store[f.id] = f.value; DB.stamps[f.id] = new Date().toISOString(); CAMBIOS.store[f.id] = f.value; });
    guardarCambios();
    return json(undefined, 201);
  }
  var id = q(url, 'id') || '';
  if(/^eq\./.test(id)){
    var k = id.slice(3);
    return json(k in DB.store ? [{ value: DB.store[k] }] : []);
  }
  if(/^in\./.test(id)){
    var ids = id.slice(4, -1).split(',');
    return json(ids.filter(function(k){ return k in DB.store; }).map(function(k){ return { id:k, updated_at: DB.stamps[k] || 'demo' }; }));
  }
  return json([]);
}
function clientesTabla(url, init){
  var method = (init && init.method || 'GET').toUpperCase();
  var id = q(url, 'id');
  if(method === 'GET'){
    var lista = DB.clientes;
    if(id && /^in\./.test(id)){ var ids = id.slice(4,-1).split(','); lista = lista.filter(function(c){ return ids.indexOf(c.id) >= 0; }); }
    else if(id && /^eq\./.test(id)){ lista = lista.filter(function(c){ return c.id === id.slice(3); }); }
    var sel = q(url, 'select');
    var lim = parseInt(q(url,'limit')||'100000',10), off = parseInt(q(url,'offset')||'0',10);
    var page = lista.slice(off, off+lim);
    if(sel === 'id') page = page.map(function(c){ return { id:c.id }; });
    return json(page, 200, { 'Content-Range': off+'-'+(off+page.length-1)+'/'+lista.length });
  }
  if(method === 'POST'){
    var filas = leerBody(init); filas = Array.isArray(filas) ? filas : (filas ? [filas] : []);
    filas.forEach(function(f){
      if(!f || !f.id) return;
      var i = DB.clientes.findIndex(function(c){ return c.id === f.id; });
      var merged = i >= 0 ? Object.assign({}, DB.clientes[i], f) : f;
      if(i >= 0) DB.clientes[i] = merged; else DB.clientes.push(merged);
      CAMBIOS.clientes[f.id] = merged; delete CAMBIOS.borrados[f.id];
    });
    guardarCambios();
    return json(undefined, 201);
  }
  if(method === 'PATCH' && id && /^eq\./.test(id)){
    var cid = id.slice(3), j = DB.clientes.findIndex(function(c){ return c.id === cid; });
    if(j < 0) return json([]);
    DB.clientes[j] = Object.assign({}, DB.clientes[j], leerBody(init) || {});
    CAMBIOS.clientes[cid] = DB.clientes[j]; guardarCambios();
    return json([DB.clientes[j]]);
  }
  if(method === 'DELETE' && id && /^eq\./.test(id)){
    var did = id.slice(3);
    DB.clientes = DB.clientes.filter(function(c){ return c.id !== did; });
    CAMBIOS.borrados[did] = 1; delete CAMBIOS.clientes[did]; guardarCambios();
    return json(undefined, 204);
  }
  return json([]);
}
var USUARIOS = ['Administrador'].concat(INTERNOS, Object.keys(COMISIONISTAS));
function funcion(nombre, url, init){
  var b = leerBody(init) || {};
  switch(nombre){
    case 'auth-login': {
      var name = String(b.name||'').trim() || 'Demo';
      var role = /^admin/i.test(name) ? 'admin' : 'comercial';
      return json({ token:token(name, role), name: role==='admin' ? 'Administrador' : name, role:role, expires_in: 12*3600 });
    }
    case 'auth-refresh': {
      var role2 = sessionStorage.getItem('sb_jwt_role') || 'comercial';
      return json({ token:token(sessionStorage.getItem('sibol_user')||'Administrador', role2), role:role2, expires_in:12*3600 });
    }
    case 'datos': {
      var f = q(url, 'f') || '';
      if(f === 'consumption.json') return json(SAP.consumption);
      if(f === 'consumption-skus.json') return json(SAP.skus);
      var m = /^monthly\/(\d{4}-\d{2})\.json$/.exec(f);
      if(m) return SAP.monthly[m[1]] ? json(SAP.monthly[m[1]]) : json({ error:'no existe' }, 404);
      return json({ error:'no existe' }, 404);
    }
    case 'comisiones-informe': return json(SAP.comisiones);
    case 'users-admin':
      if((init && init.method || 'GET').toUpperCase() === 'GET')
        return json({ users: USUARIOS.map(function(u,i){ return { id:'u'+i, name:u, role: i===0 ? 'admin' : 'comercial' }; }) });
      return json({ ok:true, demo:true });
    case 'backups':
      return json({ backups: [0,1,2,3,4].map(function(i){ var d = daysAgo(i); return { id:'demo-'+ymd(d), created_at:d.toISOString(), fecha:ymd(d), size: 1800000 + i*1234, tipo:'auto' }; }) });
    case 'ai-insight':
      return json({ text: '**Jugada recomendada (demo):** el cliente lleva varias semanas sin repetir sus referencias habituales. Llama esta semana, ofrece reponer los filtros y mascarillas que más compra con el mismo descuento del último pedido y propone una visita para enseñar la novedad de la gama.' });
    case 'send-offer': case 'send-email': case 'send-flyer':
      return json({ ok:true, demo:true, id:'demo-'+Date.now() });
    default:
      return json({ ok:true, demo:true });
  }
}

// ── El interceptor ───────────────────────────────────────────────────────────
var _fetch = window.fetch.bind(window);
window.__demoLog = [];
window.fetch = function(input, init){
  var p = _demoFetch(input, init), u = typeof input === 'string' ? input : (input && input.url) || '';
  return p.then(function(r){ window.__demoLog.push(((init&&init.method)||'GET')+' '+r.status+' '+u.slice(0,120)); if(window.__demoLog.length>300) window.__demoLog.shift(); return r; });
};
function _demoFetch(input, init){
  var url = typeof input === 'string' ? input : (input && input.url) || '';
  if(!init && input && typeof input === 'object' && input.method) init = { method: input.method };
  try {
    if(/supabase\.co\//.test(url) || /\/rest\/v1\//.test(url)){
      asegurar();
      if(/\/rest\/v1\/crm_store/.test(url)) return crmStore(url, init);
      if(/\/rest\/v1\/clientes/.test(url)) return clientesTabla(url, init);
      if(/\/rest\/v1\/(flyers|flyer_carpetas)/.test(url)) return json((init && init.method && init.method !== 'GET') ? undefined : [], (init && init.method && init.method !== 'GET') ? 201 : 200);
      if(/\/storage\/v1\//.test(url)) return json({ error:'demo' }, 404);
      return json([]);
    }
    var fm = /\/\.netlify\/functions\/([a-z0-9-]+)/.exec(url);
    if(fm){ asegurar(); return funcion(fm[1], url, init); }
    if(/\/version\.json/.test(url)) return json({ v: window.__APP_VERSION__ || 'demo' });
  } catch(e){ console.error('[DEMO] error en el servidor falso', e); return json({ error:String(e) }, 500); }
  return _fetch(input, init);
};
// Por si algo usa XMLHttpRequest hacia el backend real: se corta.
var _open = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function(m, u){
  if(/supabase\.co|netlify\.app\/\.netlify/.test(String(u))) throw new Error('[DEMO] llamada bloqueada: ' + u);
  return _open.apply(this, arguments);
};

// ── Cinta "MODO DEMO" ────────────────────────────────────────────────────────
function cinta(){
  if(document.getElementById('demo-ribbon')) return;
  var st = document.createElement('style');
  st.textContent = '#demo-ribbon{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:99999;display:flex;align-items:center;gap:10px;'
    + 'background:#111827;color:#fff;font:600 12px/1 "Hanken Grotesk",system-ui,sans-serif;padding:8px 8px 8px 14px;border-radius:999px;box-shadow:0 6px 24px rgba(0,0,0,.25);letter-spacing:.02em}'
    + '#demo-ribbon b{color:#fbbf24;font-weight:800}#demo-ribbon button{all:unset;cursor:pointer;background:rgba(255,255,255,.12);padding:6px 10px;border-radius:999px;font-weight:600}'
    + '#demo-ribbon button:hover{background:rgba(255,255,255,.22)}@media print{#demo-ribbon{display:none}}'
    + '@media (max-width:640px){#demo-ribbon{bottom:76px;font-size:11px}}';
  document.head.appendChild(st);
  var d = document.createElement('div'); d.id = 'demo-ribbon';
  d.innerHTML = '<span><b>MODO DEMO</b> · datos ficticios · cualquier contraseña vale</span><button type="button" title="Borra lo que hayas tocado y vuelve a los datos de ejemplo">Reiniciar demo</button>';
  d.querySelector('button').addEventListener('click', function(){ if(confirm('¿Volver a los datos de ejemplo? Se borra lo que hayas creado o editado en la demo.')) window.__demoReset(); });
  document.body.appendChild(d);
}
function alArrancar(){
  cinta();
  // En la demo nada falla de verdad: la CRM marca "error" un instante al encolar cada guardado
  // (antes de subirlo) y eso disparaba el aviso "No se pudo sincronizar". Aquí se omite.
  if(typeof window._updatePendingBadge === 'function') window._updatePendingBadge = function(){};
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', alArrancar); else alArrancar();
console.info('%c CRM SIBOL · MODO DEMO %c datos ficticios, sin conexión con Supabase', 'background:#fbbf24;color:#111;font-weight:700', '');
})();
