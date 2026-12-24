// [ciudad, país, código, latitud, longitud, zona horaria]
// Van de este a oeste: bajar por la lista es girar la Tierra. El orden lo pone la longitud.
type Fila = [nombre: string, pais: string, codigo: string, lat: number, lon: number, zona: string]
const FILAS: Fila[] = [
['Auckland','Nueva Zelanda','NZ',-36.85,174.76,'Pacific/Auckland'],['Sídney','Australia','AU',-33.87,151.21,'Australia/Sydney'],
['Melbourne','Australia','AU',-37.81,144.96,'Australia/Melbourne'],['Tokio','Japón','JP',35.69,139.69,'Asia/Tokyo'],
['Seúl','Corea del Sur','KR',37.57,126.98,'Asia/Seoul'],['Manila','Filipinas','PH',14.6,120.98,'Asia/Manila'],
['Hong Kong','China','HK',22.32,114.17,'Asia/Hong_Kong'],['Yakarta','Indonesia','ID',-6.2,106.85,'Asia/Jakarta'],
['Bangkok','Tailandia','TH',13.76,100.5,'Asia/Bangkok'],['Calcuta','India','IN',22.57,88.36,'Asia/Kolkata'],
['Delhi','India','IN',28.61,77.21,'Asia/Kolkata'],['Bombay','India','IN',19.08,72.88,'Asia/Kolkata'],
['Dubái','Emiratos Árabes','AE',25.2,55.27,'Asia/Dubai'],['Tiflis','Georgia','GE',41.72,44.79,'Asia/Tbilisi'],
['Nairobi','Kenia','KE',-1.29,36.82,'Africa/Nairobi'],['Beirut','Líbano','LB',33.89,35.5,'Asia/Beirut'],
['Ankara','Turquía','TR',39.93,32.86,'Europe/Istanbul'],['El Cairo','Egipto','EG',30.04,31.24,'Africa/Cairo'],
['Estambul','Turquía','TR',41.01,28.98,'Europe/Istanbul'],['Helsinki','Finlandia','FI',60.17,24.94,'Europe/Helsinki'],
['Atenas','Grecia','GR',37.98,23.73,'Europe/Athens'],['Varsovia','Polonia','PL',52.23,21.01,'Europe/Warsaw'],
['Budapest','Hungría','HU',47.5,19.04,'Europe/Budapest'],['Ciudad del Cabo','Sudáfrica','ZA',-33.92,18.42,'Africa/Johannesburg'],
['Estocolmo','Suecia','SE',59.33,18.07,'Europe/Stockholm'],['Viena','Austria','AT',48.21,16.37,'Europe/Vienna'],
['Berlín','Alemania','DE',52.52,13.4,'Europe/Berlin'],['Roma','Italia','IT',41.9,12.5,'Europe/Rome'],
['Colonia','Alemania','DE',50.94,6.96,'Europe/Berlin'],['Ámsterdam','Países Bajos','NL',52.37,4.9,'Europe/Amsterdam'],
['Lagos','Nigeria','NG',6.52,3.38,'Africa/Lagos'],['París','Francia','FR',48.86,2.35,'Europe/Paris'],
['Barcelona','España','ES',41.39,2.17,'Europe/Madrid'],['Londres','Reino Unido','GB',51.51,-.13,'Europe/London'],
['Madrid','España','ES',40.42,-3.7,'Europe/Madrid'],['Dublín','Irlanda','IE',53.35,-6.26,'Europe/Dublin'],
['Lisboa','Portugal','PT',38.72,-9.14,'Europe/Lisbon'],['Dakar','Senegal','SN',14.72,-17.47,'Africa/Dakar'],
['Reikiavik','Islandia','IS',64.15,-21.94,'Atlantic/Reykjavik'],['Recife','Brasil','BR',-8.05,-34.9,'America/Recife'],
['Río de Janeiro','Brasil','BR',-22.91,-43.2,'America/Sao_Paulo'],['San Pablo','Brasil','BR',-23.55,-46.63,'America/Sao_Paulo'],
['Montevideo','Uruguay','UY',-34.9,-56.19,'America/Montevideo'],['Buenos Aires','Argentina','AR',-34.61,-58.42,'America/Argentina/Buenos_Aires'],
['Rosario','Argentina','AR',-32.95,-60.67,'America/Argentina/Cordoba'],['Córdoba','Argentina','AR',-31.42,-64.18,'America/Argentina/Cordoba'],
['La Paz','Bolivia','BO',-16.5,-68.15,'America/La_Paz'],['Santiago','Chile','CL',-33.45,-70.67,'America/Santiago'],
['Nueva York','Estados Unidos','US',40.71,-74.01,'America/New_York'],['Bogotá','Colombia','CO',4.71,-74.07,'America/Bogota'],
['Lima','Perú','PE',-12.05,-77.04,'America/Lima'],['Toronto','Canadá','CA',43.65,-79.38,'America/Toronto'],
['La Habana','Cuba','CU',23.11,-82.37,'America/Havana'],['Chicago','Estados Unidos','US',41.88,-87.63,'America/Chicago'],
['México','México','MX',19.43,-99.13,'America/Mexico_City'],['Los Ángeles','Estados Unidos','US',34.05,-118.24,'America/Los_Angeles'],
['Seattle','Estados Unidos','US',47.61,-122.33,'America/Los_Angeles'],['Honolulu','Estados Unidos','US',21.31,-157.86,'Pacific/Honolulu'],
]

export interface Ciudad { nombre: string; pais: string; codigo: string; lat: number; lon: number; zona: string }
export const CIUDADES: Ciudad[] = FILAS
  .map(([nombre, pais, codigo, lat, lon, zona]) => ({ nombre, pais, codigo, lat, lon, zona }))
  .sort((a, b) => b.lon - a.lon)
