// Emisoras vistas en Radio Browser el 23/12/2026, por si el directorio no contesta. [nombre, link, etiqueta]
const live = 'https://playerservices.streamtheworld.com/api/livestream-redirect/'
export const RESPALDO = {
  'Buenos Aires': [['La 2x4', 'https://media.radios.ar:9270/', 'tango'], ['La 100', live + 'FM999_56.mp3', ''], ['Metro 95.1', live + 'METRO.mp3', 'electronic'], ['Nacional Rock', 'https://sa.mp3.icecast.magma.edge-access.net/sc_rad39', 'rock'], ['Radio Nacional', 'https://sa.mp3.icecast.magma.edge-access.net/sc_rad1', 'news'], ['AM 750', live + 'AM750.mp3', 'news']],
  'Córdoba': [['La Popu', 'https://liveradio.mediainbox.net/popular.mp3', 'cuarteto'], ['Cosquín Rock', live + 'cosquinrock.mp3', 'rock'], ['Cadena 3', live + 'radio3.mp3', 'news']],
  'Rosario': [['Radio Boing 97.3', 'https://streaming.redboing.com/radio/8000/radio.aac', '']],
  'Seattle': [['KEXP', 'https://kexp.streamguys1.com/kexp160.aac', 'indie']],
  'Nueva York': [['Classic Vinyl HD', 'https://icecast.walmradio.com:8443/classic', 'jazz']],
  'Toronto': [['RdMix Classic Rock', 'https://cast1.torontocast.com:4610/stream', 'classic rock']],
  'Londres': [['Capital', 'https://media-ssl.musicradio.com/CapitalUK', 'pop']],
  'Berlín': [['Deutschlandfunk', 'https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3?aggregator=web', 'culture']],
  'Colonia': [['1LIVE', 'https://wdr-1live-live.icecastssl.wdr.de/wdr/1live/live/mp3/128/stream.mp3', 'pop']],
  'Viena': [['Hitradio Ö3', 'https://orf-live.ors-shoutcast.at/oe3-q2a', 'pop']],
  'Budapest': [['Retro Rádió', 'https://icast.connectmedia.hu/5001/live.mp3', '80s']],
  'Estambul': [['Power FM', 'https://live.powerapp.com.tr/powerfmadver/mpeg/icecast.audio', 'pop']],
  'El Cairo': [['OM Kalthom', 'https://stream.zeno.fm/zsgrfxg71s8uv', 'arabic']],
  'Tokio': [['Retro-Ko Radio', 'https://radio.retroko.com/listen/retroko/radio.mp3', 'electronic']],
}
