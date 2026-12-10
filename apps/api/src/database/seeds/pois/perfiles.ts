import type { PerfilMunicipio } from './tipos';

/**
 * Perfiles locales para generar el catálogo de Fase 1.
 *
 * Los `lugares` buscan nombres reconocibles de cada municipio; los arreglos
 * (`barrios`, `sabores`, `oficios`, `paisajes`, `nombres`, `calles`) alimentan
 * los ~100 registros por municipio. El resultado es verosímil y estable, pero
 * no sustituye la verificación en campo (`verificado_en_campo = false`).
 */
export const PERFILES_MUNICIPIOS: readonly PerfilMunicipio[] = [
  {
    clave: 'aguascalientes',
    nombre: 'Aguascalientes',
    barrios: [
      'Centro Histórico',
      'Barrio de San Marcos',
      'Barrio de la Salud',
      'Barrio del Encino',
      'Barrio de Guadalupe',
      'Colonia del Valle',
      'Colonia Moderna',
      'Jardines de Aguascalientes',
      'Villa Teresa',
      'Bosques del Prado',
    ],
    sabores: [
      'Birria',
      'Gorditas',
      'Flautas',
      'Enchiladas',
      'Pozole',
      'Barbacoa',
      'Tacos',
      'Dulces de leche',
      'Guayaba',
      'Tejocote',
    ],
    oficios: [
      'Barro',
      'Textiles',
      'Plata',
      'Madera',
      'Cantera',
      'Cerámica',
      'Lana',
      'Piel',
      'Dulces típicos',
      'Bordados',
    ],
    paisajes: [
      'Cerro del Muerto',
      'Presa San Blas',
      'Río San Pedro',
      'Parque Tres Centurias',
      'Camino a Valladolid',
      'Cañada de los Arquitos',
      'Sierra Fría',
      'Valle de Aguascalientes',
      'Presa El Niágara',
      'Ruta del Vino',
    ],
    nombres: [
      'Doña Lola',
      'Don Chuy',
      'Doña Mary',
      'Don Pancho',
      'Doña Rosa',
      'Don Lupe',
      'Doña Tere',
      'Don Memo',
      'Doña Chela',
      'Don Rafa',
    ],
    calles: [
      'Calle Francisco I. Madero',
      'Avenida Benito Juárez',
      'Calle Miguel Hidalgo',
      'Calle José María Morelos',
      'Calle Ignacio Allende',
      'Avenida López Mateos',
      'Calle Ignacio Zaragoza',
      'Calle Venustiano Carranza',
      'Avenida de los Maestros',
      'Calle Primo Verdad',
    ],
    lugares: [
      {
        nombre: 'Catedral de Aguascalientes',
        categoriaSlug: 'atractivo',
        descripcion:
          'Templo barroco del siglo XVIII frente a la Plaza de la Patria, corazón del centro histórico.',
      },
      {
        nombre: 'Jardín de San Marcos',
        categoriaSlug: 'atractivo',
        descripcion:
          'Jardín tradicional junto al templo de San Marcos, punto de encuentro de la Feria Nacional.',
      },
      {
        nombre: 'Teatro Morelos',
        categoriaSlug: 'atractivo',
        descripcion:
          'Recinto histórico de artes escénicas inaugurado en 1885, con agenda cultural durante todo el año.',
      },
      {
        nombre: 'Palacio de Gobierno de Aguascalientes',
        categoriaSlug: 'atractivo',
        descripcion:
          'Edificio sede del gobierno estatal con murales y arquitectura del centro histórico.',
      },
      {
        nombre: 'Museo de Aguascalientes',
        categoriaSlug: 'atractivo',
        descripcion:
          'Museo de arte con obra de Saturnino Herrán y exposiciones temporales en una casona histórica.',
      },
      {
        nombre: 'Museo Nacional de la Muerte',
        categoriaSlug: 'atractivo',
        descripcion:
          'Museo dedicado a las tradiciones funerarias y al arte popular en torno a la muerte.',
      },
      {
        nombre: 'Museo Ferrocarrilero',
        categoriaSlug: 'atractivo',
        descripcion:
          'Antigua estación de ferrocarril convertida en museo con locomotoras y piezas históricas.',
      },
      {
        nombre: 'Templo de San Antonio',
        categoriaSlug: 'atractivo',
        descripcion:
          'Templo de portada barroca y torre neoclásica, uno de los edificios más fotografiados del centro.',
      },
      {
        nombre: 'Templo de la Merced',
        categoriaSlug: 'atractivo',
        descripcion:
          'Templo histórico con fachada de cantera y un atrio tranquilo en pleno centro.',
      },
      {
        nombre: 'Jardín del Encino',
        categoriaSlug: 'atractivo',
        descripcion:
          'Plaza arbolada del barrio del Encino, cerca del templo y del mercado tradicional.',
      },
      {
        nombre: 'Parque Tres Centurias',
        categoriaSlug: 'aventura',
        descripcion:
          'Parque urbano con áreas verdes, juegos y espacios culturales en los antiguos talleres del ferrocarril.',
        costoPromedio: 0,
        duracionVisitaMin: 120,
      },
      {
        nombre: 'Parque Rodolfo Landeros Gallegos',
        categoriaSlug: 'aventura',
        descripcion:
          'Parque recreativo con lago, zoológico y áreas para caminar en familia.',
        costoPromedio: 50,
        duracionVisitaMin: 150,
      },
      {
        nombre: 'Cerro del Muerto',
        categoriaSlug: 'aventura',
        descripcion:
          'Mirador natural y sendero clásico de Aguascalientes para caminar o subir en bicicleta.',
        costoPromedio: 0,
        duracionVisitaMin: 180,
      },
      {
        nombre: 'Balneario Valladolid',
        categoriaSlug: 'aventura',
        descripcion:
          'Balneario de aguas termales con albercas y áreas de descanso al poniente de la ciudad.',
        costoPromedio: 180,
        duracionVisitaMin: 180,
      },
      {
        nombre: 'Mercado Terán',
        categoriaSlug: 'artesania',
        descripcion:
          'Mercado tradicional con puestos de comida, dulces y artesanías del centro.',
      },
      {
        nombre: 'Mercado de la Merced',
        categoriaSlug: 'artesania',
        descripcion:
          'Mercado de barrio con productos frescos, antojitos y artículos de uso diario.',
      },
      {
        nombre: 'Andador Francisco I. Madero',
        categoriaSlug: 'atractivo',
        descripcion:
          'Paseo peatonal del centro con comercios, cafés y edificios históricos.',
      },
      {
        nombre: 'Plaza de Toros San Marcos',
        categoriaSlug: 'atractivo',
        descripcion:
          'Plaza histórica ligada a la Feria de San Marcos, con recorridos y eventos temporales.',
      },
    ],
  },
  {
    clave: 'calvillo',
    nombre: 'Calvillo',
    barrios: [
      'Centro',
      'Barrio de Guadalupe',
      'Barrio del Salitre',
      'Barrio de la Estación',
      'Lomas de Calvillo',
      'Colonia Solidaridad',
      'Ejido Calvillo',
      'La Labor',
      'Malpaso',
      'Media Luna',
    ],
    sabores: [
      'Guayaba',
      'Dulces de guayaba',
      'Mezcal',
      'Uvas',
      'Miel',
      'Queso',
      'Birria',
      'Gorditas',
      'Tamales',
      'Pan de elote',
    ],
    oficios: [
      'Barro',
      'Textiles',
      'Madera',
      'Cantera',
      'Dulces típicos',
      'Mezcal',
      'Lana',
      'Piel',
      'Cerámica',
      'Bordados',
    ],
    paisajes: [
      'Presa de Malpaso',
      'Presa Media Luna',
      'Cerro del Cristo',
      'Río Calvillo',
      'Viñedos de Calvillo',
      'Sierra de Calvillo',
      'Cañón de Malpaso',
      'Valle de la Guayaba',
      'Camino a La Labor',
      'Mirador de la Presa',
    ],
    nombres: [
      'Doña Lola',
      'Don Chuy',
      'Doña Mary',
      'Don Pancho',
      'Doña Rosa',
      'Don Lupe',
      'Doña Tere',
      'Don Memo',
      'Doña Chela',
      'Don Rafa',
    ],
    calles: [
      'Calle Hidalgo',
      'Calle Juárez',
      'Calle Morelos',
      'Calle Allende',
      'Calle Zaragoza',
      'Avenida López Mateos',
      'Calle La Estación',
      'Calle del Salitre',
      'Calle Guadalupe',
      'Camino a Malpaso',
    ],
    lugares: [
      {
        nombre: 'Parroquia de Nuestra Señora de Guadalupe',
        categoriaSlug: 'atractivo',
        descripcion:
          'Parroquia principal de Calvillo, con fachada de cantera y fiestas patronales en diciembre.',
      },
      {
        nombre: 'Jardín Principal de Calvillo',
        categoriaSlug: 'atractivo',
        descripcion:
          'Plaza central con kiosco, árboles y puestos de dulces de guayaba.',
      },
      {
        nombre: 'Palacio Municipal de Calvillo',
        categoriaSlug: 'atractivo',
        descripcion:
          'Edificio de gobierno frente al jardín principal, con arquitectura tradicional.',
      },
      {
        nombre: 'Museo de la Guayaba',
        categoriaSlug: 'atractivo',
        descripcion:
          'Museo dedicado a la guayaba, su cultivo y los dulces tradicionales de Calvillo.',
      },
      {
        nombre: 'Casa de la Cultura de Calvillo',
        categoriaSlug: 'atractivo',
        descripcion:
          'Espacio cultural con talleres, exposiciones y actividades para la comunidad.',
      },
      {
        nombre: 'Templo del Señor del Salitre',
        categoriaSlug: 'atractivo',
        descripcion:
          'Templo de devoción popular en la zona del Salitre, con peregrinaciones locales.',
      },
      {
        nombre: 'Presa de Malpaso',
        categoriaSlug: 'aventura',
        descripcion:
          'Presa rodeada de cerros, ideal para caminar, pescar o admirar el paisaje.',
        costoPromedio: 0,
        duracionVisitaMin: 120,
      },
      {
        nombre: 'Presa Media Luna',
        categoriaSlug: 'aventura',
        descripcion:
          'Cuerpo de agua tranquilo en la sierra, con miradores y áreas de picnic.',
        costoPromedio: 0,
        duracionVisitaMin: 120,
      },
      {
        nombre: 'Mirador del Cristo Rey',
        categoriaSlug: 'atractivo',
        descripcion:
          'Mirador con vista al valle de Calvillo y al conjunto del Cristo Rey.',
      },
      {
        nombre: 'Cerro del Cristo',
        categoriaSlug: 'aventura',
        descripcion:
          'Sendero de ascenso corto con vista panorámica del pueblo y los viñedos.',
        costoPromedio: 0,
        duracionVisitaMin: 90,
      },
      {
        nombre: 'Viñedos de Calvillo',
        categoriaSlug: 'aventura',
        descripcion:
          'Recorrido por viñedos y bodegas de la región, con degustación de vinos locales.',
        costoPromedio: 350,
        duracionVisitaMin: 150,
      },
      {
        nombre: 'Ruta del Mezcal de Calvillo',
        categoriaSlug: 'aventura',
        descripcion:
          'Recorrido guiado por destilerías artesanales para conocer el proceso del mezcal.',
        costoPromedio: 300,
        duracionVisitaMin: 120,
      },
      {
        nombre: 'Balneario El Salitre',
        categoriaSlug: 'aventura',
        descripcion:
          'Balneario de aguas termales con albercas y áreas verdes.',
        costoPromedio: 150,
        duracionVisitaMin: 180,
      },
      {
        nombre: 'Dulcería La Guayaba',
        categoriaSlug: 'artesania',
        descripcion:
          'Dulcería tradicional con guayaba, ate, rollos y conservas elaboradas en Calvillo.',
      },
      {
        nombre: 'Mercado de Dulces de Calvillo',
        categoriaSlug: 'artesania',
        descripcion:
          'Puestos de dulces típicos, conservas y productos locales junto al centro.',
      },
      {
        nombre: 'Taller de Barro de Calvillo',
        categoriaSlug: 'artesania',
        descripcion:
          'Taller artesanal de barro y cerámica con piezas utilitarias y decorativas.',
      },
    ],
  },
  {
    clave: 'real-de-asientos',
    nombre: 'Real de Asientos',
    barrios: [
      'Centro',
      'Barrio de Guadalupe',
      'Barrio de Belén',
      'Barrio de la Cruz',
      'Barrio del Panteón',
      'Colonia La Esperanza',
      'Ejido de Asientos',
      'El Tepozán',
      'La Loma',
      'Ojo de Agua',
    ],
    sabores: [
      'Gorditas',
      'Birria',
      'Queso',
      'Dulces de leche',
      'Pan de maíz',
      'Enchiladas',
      'Flautas',
      'Tacos',
      'Miel',
      'Tejocote',
    ],
    oficios: [
      'Cantera',
      'Barro',
      'Textiles',
      'Plata',
      'Madera',
      'Cerámica',
      'Lana',
      'Piel',
      'Dulces típicos',
      'Bordados',
    ],
    paisajes: [
      'Mina de Asientos',
      'Sierra de Asientos',
      'Presa de Asientos',
      'Túneles de Asientos',
      'Cerro de la Cruz',
      'Panteón de Guadalupe',
      'Camino a la Mina',
      'Río Asientos',
      'Mirador de la Sierra',
      'Cañada de Belén',
    ],
    nombres: [
      'Doña Lola',
      'Don Chuy',
      'Doña Mary',
      'Don Pancho',
      'Doña Rosa',
      'Don Lupe',
      'Doña Tere',
      'Don Memo',
      'Doña Chela',
      'Don Rafa',
    ],
    calles: [
      'Calle Hidalgo',
      'Calle Juárez',
      'Calle Morelos',
      'Calle Allende',
      'Calle Zaragoza',
      'Calle Belén',
      'Calle Guadalupe',
      'Calle de la Mina',
      'Calle del Panteón',
      'Camino a la Presa',
    ],
    lugares: [
      {
        nombre: 'Parroquia de Nuestra Señora de Belén',
        categoriaSlug: 'atractivo',
        descripcion:
          'Parroquia principal de Real de Asientos, con retablos y arte sacro colonial.',
      },
      {
        nombre: 'Templo de Nuestra Señora de Guadalupe',
        categoriaSlug: 'atractivo',
        descripcion:
          'Templo de barrio con fiesta patronal y arquitectura de cantera.',
      },
      {
        nombre: 'Jardín Principal de Real de Asientos',
        categoriaSlug: 'atractivo',
        descripcion:
          'Plaza central del pueblo minero, con jardín, kiosco y comercios tradicionales.',
      },
      {
        nombre: 'Palacio Municipal de Real de Asientos',
        categoriaSlug: 'atractivo',
        descripcion:
          'Edificio de gobierno de fachada sencilla frente al jardín principal.',
      },
      {
        nombre: 'Museo de la Mina',
        categoriaSlug: 'atractivo',
        descripcion:
          'Museo que explica la historia minera de Asientos y la vida de los mineros.',
      },
      {
        nombre: 'Mina de Real de Asientos',
        categoriaSlug: 'aventura',
        descripcion:
          'Visita guiada a una mina histórica con galerías y herramientas originales.',
        costoPromedio: 120,
        duracionVisitaMin: 90,
      },
      {
        nombre: 'Panteón de Guadalupe',
        categoriaSlug: 'atractivo',
        descripcion:
          'Panteón histórico con mausoleos y leyendas del pueblo minero.',
      },
      {
        nombre: 'Casa de la Cultura de Real de Asientos',
        categoriaSlug: 'atractivo',
        descripcion:
          'Espacio con talleres, exposiciones y actividades culturales del municipio.',
      },
      {
        nombre: 'Acueducto de Real de Asientos',
        categoriaSlug: 'atractivo',
        descripcion:
          'Antiguo acueducto de piedra que abasteció al pueblo durante la época colonial.',
      },
      {
        nombre: 'Túneles de Real de Asientos',
        categoriaSlug: 'aventura',
        descripcion:
          'Recorrido por pasajes subterráneos ligados a la actividad minera.',
        costoPromedio: 80,
        duracionVisitaMin: 60,
      },
      {
        nombre: 'Cristo Rey de Real de Asientos',
        categoriaSlug: 'atractivo',
        descripcion:
          'Mirador con la imagen del Cristo Rey y vista al valle y al pueblo.',
      },
      {
        nombre: 'Mirador de Real de Asientos',
        categoriaSlug: 'atractivo',
        descripcion:
          'Punto panorámico para fotografiar los tejados y la sierra de Asientos.',
      },
      {
        nombre: 'Presa de Real de Asientos',
        categoriaSlug: 'aventura',
        descripcion:
          'Presa tranquila para caminar, pescar o pasar la tarde al aire libre.',
        costoPromedio: 0,
        duracionVisitaMin: 120,
      },
      {
        nombre: 'Mercado de Artesanías de Asientos',
        categoriaSlug: 'artesania',
        descripcion:
          'Puestos de cantera, textiles y recuerdos elaborados por artesanos locales.',
      },
      {
        nombre: 'Taller de Cantera de Asientos',
        categoriaSlug: 'artesania',
        descripcion:
          'Taller donde se trabaja la cantera y se explican las técnicas tradicionales.',
      },
      {
        nombre: 'Fonda de Asientos',
        categoriaSlug: 'restaurante',
        descripcion:
          'Fonda tradicional con menú del día, gorditas y cocina casera de Asientos.',
      },
    ],
  },
  {
    clave: 'san-jose-de-gracia',
    nombre: 'San José de Gracia',
    barrios: [
      'Centro',
      'Barrio de la Presa',
      'Barrio de Guadalupe',
      'Barrio de la Cruz',
      'Colonia El Mirador',
      'Ejido San José',
      'La Boquilla',
      'El Tecolote',
      'Las Cuevas',
      'La Hacienda',
    ],
    sabores: [
      'Birria',
      'Gorditas',
      'Tamales',
      'Pozole',
      'Enchiladas',
      'Trucha',
      'Queso',
      'Dulces típicos',
      'Pan de maíz',
      'Elotes',
    ],
    oficios: [
      'Textiles',
      'Barro',
      'Madera',
      'Cantera',
      'Lana',
      'Cerámica',
      'Piel',
      'Dulces típicos',
      'Bordados',
      'Plata',
    ],
    paisajes: [
      'Presa Plutarco Elías Calles',
      'Cerro de la Cruz',
      'Sendero de la Presa',
      'Río San José',
      'Sierra de San José',
      'Mirador de la Presa',
      'Cañón del Tecolote',
      'Valle de la Presa',
      'Camino a la Boquilla',
      'Islas de la Presa',
    ],
    nombres: [
      'Doña Lola',
      'Don Chuy',
      'Doña Mary',
      'Don Pancho',
      'Doña Rosa',
      'Don Lupe',
      'Doña Tere',
      'Don Memo',
      'Doña Chela',
      'Don Rafa',
    ],
    calles: [
      'Calle Hidalgo',
      'Calle Juárez',
      'Calle Morelos',
      'Calle Allende',
      'Calle Zaragoza',
      'Calle de la Presa',
      'Calle Guadalupe',
      'Calle del Mirador',
      'Avenida Las Cuevas',
      'Camino a La Boquilla',
    ],
    lugares: [
      {
        nombre: 'Parroquia de San José de Gracia',
        categoriaSlug: 'atractivo',
        descripcion:
          'Parroquia principal del pueblo, con fiesta patronal y arquitectura tradicional.',
      },
      {
        nombre: 'Jardín Principal de San José de Gracia',
        categoriaSlug: 'atractivo',
        descripcion:
          'Plaza central con kiosco, jardines y vista a la sierra.',
      },
      {
        nombre: 'Palacio Municipal de San José de Gracia',
        categoriaSlug: 'atractivo',
        descripcion:
          'Edificio de gobierno frente al jardín principal.',
      },
      {
        nombre: 'Santuario de Cristo Rey',
        categoriaSlug: 'atractivo',
        descripcion:
          'Santuario con la imagen monumental de Cristo Rey, punto de peregrinación regional.',
      },
      {
        nombre: 'Presa Plutarco Elías Calles',
        categoriaSlug: 'aventura',
        descripcion:
          'Presa conocida como El Capulín, con miradores, lanchas y paseos junto al agua.',
        costoPromedio: 0,
        duracionVisitaMin: 180,
      },
      {
        nombre: 'Mirador de la Presa',
        categoriaSlug: 'atractivo',
        descripcion:
          'Mirador con vista amplia a la presa y a las islas que la rodean.',
      },
      {
        nombre: 'Museo de la Presa',
        categoriaSlug: 'atractivo',
        descripcion:
          'Pequeño museo con fotografías e historia de la construcción de la presa.',
      },
      {
        nombre: 'Casa de la Cultura de San José de Gracia',
        categoriaSlug: 'atractivo',
        descripcion:
          'Espacio cultural con talleres y actividades para visitantes y locales.',
      },
      {
        nombre: 'Templo del Señor de la Misericordia',
        categoriaSlug: 'atractivo',
        descripcion:
          'Templo de barrio con devoción local y celebraciones religiosas.',
      },
      {
        nombre: 'Cerro de la Cruz',
        categoriaSlug: 'aventura',
        descripcion:
          'Sendero corto de ascenso con vista al pueblo y a la presa.',
        costoPromedio: 0,
        duracionVisitaMin: 90,
      },
      {
        nombre: 'Sendero de la Presa',
        categoriaSlug: 'aventura',
        descripcion:
          'Camino para caminar o andar en bicicleta junto a la orilla de la presa.',
        costoPromedio: 0,
        duracionVisitaMin: 120,
      },
      {
        nombre: 'Balneario La Presa',
        categoriaSlug: 'aventura',
        descripcion:
          'Balneario familiar con albercas y áreas de descanso cerca de la presa.',
        costoPromedio: 120,
        duracionVisitaMin: 180,
      },
      {
        nombre: 'Mercado de Artesanías de San José',
        categoriaSlug: 'artesania',
        descripcion:
          'Puestos de textiles, barro y recuerdos elaborados en la región.',
      },
      {
        nombre: 'Taller de Textiles de San José',
        categoriaSlug: 'artesania',
        descripcion:
          'Taller de telares y bordados con demostraciones para visitantes.',
      },
      {
        nombre: 'Posada La Presa',
        categoriaSlug: 'hospedaje',
        descripcion:
          'Posada rural con habitaciones sencillas y vista a la presa.',
        costoPromedio: 850,
        duracionVisitaMin: 60,
      },
      {
        nombre: 'Fonda de la Presa',
        categoriaSlug: 'restaurante',
        descripcion:
          'Fonda con cocina casera, trucha y platillos típicos de la región.',
      },
    ],
  },
  {
    clave: 'pabellon-de-hidalgo',
    nombre: 'Pabellón de Hidalgo',
    barrios: [
      'Centro',
      'Barrio de San Pedro',
      'Barrio de la Cruz',
      'Barrio de Guadalupe',
      'Colonia El Pueblito',
      'Ejido Pabellón',
      'La Hacienda',
      'El Mirador',
      'Las Ánimas',
      'La Presa',
    ],
    sabores: [
      'Birria',
      'Gorditas',
      'Tamales',
      'Pozole',
      'Barbacoa',
      'Queso',
      'Dulces típicos',
      'Pan de maíz',
      'Tacos',
      'Elotes',
    ],
    oficios: [
      'Cantera',
      'Barro',
      'Textiles',
      'Madera',
      'Lana',
      'Cerámica',
      'Piel',
      'Dulces típicos',
      'Bordados',
      'Plata',
    ],
    paisajes: [
      'Presa de Pabellón',
      'Cerro de la Cruz',
      'Ex Hacienda de Pabellón',
      'Río Pabellón',
      'Sierra de Rincón de Romos',
      'Camino a la Presa',
      'Mirador de Pabellón',
      'Valle de Pabellón',
      'Cañada de las Ánimas',
      'Sendero de la Hacienda',
    ],
    nombres: [
      'Doña Lola',
      'Don Chuy',
      'Doña Mary',
      'Don Pancho',
      'Doña Rosa',
      'Don Lupe',
      'Doña Tere',
      'Don Memo',
      'Doña Chela',
      'Don Rafa',
    ],
    calles: [
      'Calle Hidalgo',
      'Calle Juárez',
      'Calle Morelos',
      'Calle Allende',
      'Calle Zaragoza',
      'Calle San Pedro',
      'Calle de la Hacienda',
      'Calle Guadalupe',
      'Avenida de la Presa',
      'Camino a las Ánimas',
    ],
    lugares: [
      {
        nombre: 'Parroquia de Pabellón de Hidalgo',
        categoriaSlug: 'atractivo',
        descripcion:
          'Parroquia principal del pueblo, con fiesta patronal y arquitectura de cantera.',
      },
      {
        nombre: 'Plaza de Armas de Pabellón',
        categoriaSlug: 'atractivo',
        descripcion:
          'Plaza central con kiosco y jardines, punto de reunión del pueblo.',
      },
      {
        nombre: 'Palacio Municipal de Pabellón',
        categoriaSlug: 'atractivo',
        descripcion:
          'Edificio de gobierno frente a la plaza principal.',
      },
      {
        nombre: 'Museo de la Independencia',
        categoriaSlug: 'atractivo',
        descripcion:
          'Museo sobre la captura de Miguel Hidalgo y la historia del pueblo.',
      },
      {
        nombre: 'Casa de la Cultura de Pabellón',
        categoriaSlug: 'atractivo',
        descripcion:
          'Espacio cultural con talleres y exposiciones locales.',
      },
      {
        nombre: 'Monumento a Miguel Hidalgo',
        categoriaSlug: 'atractivo',
        descripcion:
          'Monumento conmemorativo en el centro del pueblo, ligado a la Independencia.',
      },
      {
        nombre: 'Ex Hacienda de Pabellón',
        categoriaSlug: 'atractivo',
        descripcion:
          'Antigua hacienda con casco, capilla y patios que recuerdan la vida rural.',
      },
      {
        nombre: 'Templo de San Pedro Apóstol',
        categoriaSlug: 'atractivo',
        descripcion:
          'Templo de barrio con fiesta patronal y arquitectura sencilla.',
      },
      {
        nombre: 'Presa de Pabellón',
        categoriaSlug: 'aventura',
        descripcion:
          'Presa para caminar, pescar o descansar junto al agua.',
        costoPromedio: 0,
        duracionVisitaMin: 120,
      },
      {
        nombre: 'Mirador de Pabellón',
        categoriaSlug: 'atractivo',
        descripcion:
          'Punto panorámico con vista al valle y a la sierra.',
      },
      {
        nombre: 'Cerro de la Cruz de Pabellón',
        categoriaSlug: 'aventura',
        descripcion:
          'Sendero corto de ascenso con vista al pueblo y a la presa.',
        costoPromedio: 0,
        duracionVisitaMin: 90,
      },
      {
        nombre: 'Sendero de la Ex Hacienda',
        categoriaSlug: 'aventura',
        descripcion:
          'Camino para caminar entre campos y antiguos muros de la hacienda.',
        costoPromedio: 0,
        duracionVisitaMin: 90,
      },
      {
        nombre: 'Mercado de Artesanías de Pabellón',
        categoriaSlug: 'artesania',
        descripcion:
          'Puestos de cantera, textiles y recuerdos del municipio.',
      },
      {
        nombre: 'Taller de Cantera de Pabellón',
        categoriaSlug: 'artesania',
        descripcion:
          'Taller de cantera con piezas talladas y demostraciones del oficio.',
      },
      {
        nombre: 'Posada del Peregrino',
        categoriaSlug: 'hospedaje',
        descripcion:
          'Posada sencilla cerca del centro, ideal para visitas de un día.',
        costoPromedio: 700,
        duracionVisitaMin: 60,
      },
      {
        nombre: 'Fonda de Pabellón',
        categoriaSlug: 'restaurante',
        descripcion:
          'Fonda tradicional con menú del día y platillos caseros.',
      },
    ],
  },
];
