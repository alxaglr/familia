/* Diccionario propio del buscador: palabras que quieren decir lo mismo o que van juntas.
   Cada línea es un grupo: al buscar una, salen también las otras, con menos peso. Sin tildes no hace falta: da igual. */
window.CONCEPTOS = {
  grupos: [
    "emigrar emigración emigrante emigrado marcharse irse barco vapor pasaje océano atlántico embarcar puerto mendoza argentina bizkaia viaje",
    "cárcel preso prisión presidio encarcelado condena condenado penal expediente",
    "trabajo oficio profesión empleo trabajar jornalero peón molinero minero labrador zapatero empresario guardia obrero productor",
    "mina minero minería hierro mineral cantera escombrera barrenador",
    "molino molinero moler harina aceña",
    "campo labrador agricultor campesino jornalero cortijo labranza trigo siega segador ganado",
    "zapato zapatero calzado cortador piel zapatería",
    "boda casarse casar matrimonio casamiento esposo esposa marido novios",
    "muerte morir murió fallecer fallecido entierro enterrado sepultura cementerio esquela difunto defunción",
    "nacimiento nacer nació bautismo bautizo bautizar nacido partida",
    "mote apodo sobrenombre llamaban pajarillo manco",
    "película cine cinema pantalla proyector cabina estreno sala cartelera operador",
    "guerra frente batalla soldado trinchera brigada combate bando república republicano ejército",
    "herida herido tiro bala disparo",
    "militar ejército teniente capitán comandante academia cadete caballería regimiento uniforme",
    "guardia civil cuartel benemérita agente",
    "mili quintas quinta mozo reemplazo prófugo recluta servicio",
    "fuga escaparse escapar huir huida",
    "casa vivienda calle domicilio vivir dirección barrio vecino cortijo",
    "censo padrón lista electoral votar votante elector vecindario",
    "iglesia parroquia cura párroco sacramental",
    "alcalde ayuntamiento concejal cargo político",
    "periódico prensa diario noticia carta cartas artículo",
    "pantano embalse presa río agua inundado",
    "robo robar ladrones gallinas",
    "pobreza hambre miseria escasez racionamiento",
    "herencia testamento finca tierras propiedad escritura notario",
    "leer escribir escuela analfabeto alfabetizado maestro",
    "foto fotografía imagen retrato",
    "tren ferrocarril funicular estación vía",
    "enfermedad hospital médico enfermo",
    "íbero ibero arqueología lobo héroe santuario escultura",
    "hermano hermana hermanos",
    "falta faltar buscar desconocido pendiente",
    "euskadi vizcaya bizkaia vasco",
    "huelga protesta sindicato",
    "centenario cien años cumpleaños"
  ],
  /* formas en que los papeles escriben los mismos apellidos y nombres */
  iguales: [
    "airabella airavella airabela ayrabella airavela", "zarauza zaranza zaranda sarauza çarauza zarauz", "piriz pirez", "galiano galeano", "gimeno jimeno jimenez ximeno", "marcos marco", "guzman gusman",
    "trapagaran trapaga", "vizcaya bizkaia", "victoria vitoria", "santurtzi santurce", "sestao sestau", "barakaldo baracaldo", "xinzo ginzo", "lafuente fuente"
  ],
  vacias: "a al ante con de del desde el ella ellos en entre era eran es esta fue fueron ha han hay la las le les lo los mas me mi mis mucho no nos o para pero por que quien quienes se ser si sin sobre su sus tambien te tu un una unos uno y ya como cual cuales donde cuando cuanto algo hizo hacia dice dime cuentame saber sabe sabemos habia habla familia",
  ejemplos: ["padres de Ana", "quién fue molinero", "quién vivió en Huelma en 1936", "qué pasó en 1949", "cárcel", "emigrar", "El Pajarillo", "boda", "cuándo murió Manuel", "Airavella"]
};
