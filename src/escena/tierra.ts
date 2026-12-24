// La Tierra: un solo rectángulo con un shader que dibuja la esfera, la luz y los anillos.
const V = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`
const F = `#version 300 es
precision highp float;
uniform vec2 centro;uniform float radio,nivel,fase,ver,suena,lista;uniform vec2 mira;uniform vec3 ciudad;uniform sampler2D mapa;uniform float grueso,onda;
out vec4 sale;const float PI=3.14159265;
void main(){
 vec2 p=(gl_FragCoord.xy-centro)/radio;float d=dot(p,p);vec3 fondo=vec3(.0275,.0275,.0314);
 float z=sqrt(max(0.,1.-d)),c=cos(mira.y),s=sin(mira.y);
 vec3 n=vec3(p.x,p.y*c+z*s,z*c-p.y*s);
 float lo=mira.x+atan(n.x,n.z),la=asin(clamp(n.y,-1.,1.));
 vec2 uv=vec2(lo/PI/2.+.5,.5-la/PI),u2=vec2(fract(uv.x+.5)-.5,uv.y),u1=vec2(fract(uv.x),uv.y);
 vec2 dx1=dFdx(u1),dx2=dFdx(u2),dy1=dFdy(u1),dy2=dFdy(u2);
 vec2 dx=abs(dx1.x)<abs(dx2.x)?dx1:dx2,dy=abs(dy1.x)<abs(dy2.x)?dy1:dy2;
 if(d>1.){sale=vec4(fondo,1.);return;}
 vec3 t=pow(textureGrad(mapa,u1,dx,dy).rgb,vec3(.78));
 float luz=clamp(.12+1.45*max(0.,dot(vec3(p,z),vec3(-.4407,.6157,.6533))),.13,1.25);
 vec3 col=mix(fondo,t*luz,min(1.,(1.-sqrt(d))*radio)*lista);
 vec3 w=vec3(cos(la)*sin(lo),sin(la),cos(la)*cos(lo));
 float ang=acos(clamp(dot(w,ciudad),-1.,1.))*radio,px=grueso;
 float paso=.031*radio*(1.+nivel*1.5),a=0.;
 for(int i=0;i<5;i++){float k=float(i)+fase,r=k*paso+9.*px*step(.01,k);a=max(a,(1.-smoothstep(px*.9,px*2.,abs(ang-r)))*(1.-k/5.)*smoothstep(0.,.6,k)*suena);}
 a=max(a,(1.-smoothstep(px*.7,px*1.7,abs(ang-15.*px)))*.8*(1.-suena));
 a=max(a,1.-smoothstep(px*6.5,px*7.7,ang));
 if(onda>0.&&onda<1.){float r=onda*radio*1.7,g=px*(3.+22.*onda);a=max(a,(1.-smoothstep(0.,g,abs(ang-r)))*pow(1.-onda,1.4)*.85);}
 sale=vec4(mix(col,vec3(1.),a*ver),1.);
}`

const UNIFORMES = ['centro', 'radio', 'nivel', 'fase', 'ver', 'suena', 'lista', 'mira', 'ciudad', 'grueso', 'onda'] as const

export interface Vista {
  ancho: number; alto: number; escala: number // px de la pantalla y píxeles por px
  cx: number; cy: number; radio: number
  lat: number; lon: number // hacia dónde mira, en radianes
  ciudad: [x: number, y: number, z: number]
  nivel: number; fase: number; ver: number; suena: number; onda: number // los anillos
}
export interface Tierra { pintar(v: Vista): void; lista(): boolean; destruir(): void }

export function crearTierra(lienzo: HTMLCanvasElement, imagen: string): Tierra | null {
  const g = lienzo.getContext('webgl2', { antialias: false, powerPreference: 'low-power' })
  if (!g) return null
  let u = {} as Record<(typeof UNIFORMES)[number], WebGLUniformLocation | null>
  let lista = 0, vista = 0
  const img = new Image()

  function armar() {
    const pr = g!.createProgram()
    for (const [tipo, fuente] of [[g!.VERTEX_SHADER, V], [g!.FRAGMENT_SHADER, F]] as const) {
      const h = g!.createShader(tipo)!
      g!.shaderSource(h, fuente); g!.compileShader(h)
      if (!g!.getShaderParameter(h, g!.COMPILE_STATUS) && !g!.isContextLost()) console.error(g!.getShaderInfoLog(h))
      g!.attachShader(pr, h)
    }
    g!.bindAttribLocation(pr, 0, 'a'); g!.linkProgram(pr); g!.useProgram(pr)
    g!.bindBuffer(g!.ARRAY_BUFFER, g!.createBuffer())
    g!.bufferData(g!.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g!.STATIC_DRAW)
    g!.enableVertexAttribArray(0); g!.vertexAttribPointer(0, 2, g!.FLOAT, false, 0, 0)
    u = Object.fromEntries(UNIFORMES.map((n) => [n, g!.getUniformLocation(pr, n)])) as typeof u
    g!.bindTexture(g!.TEXTURE_2D, g!.createTexture())
    if (img.complete && img.naturalWidth) subir()
  }

  function subir() {
    const m: number = g!.getParameter(g!.MAX_TEXTURE_SIZE)
    let fuente: HTMLImageElement | HTMLCanvasElement = img
    if (img.naturalWidth > m) { // la placa no aguanta la imagen entera: se achica
      fuente = document.createElement('canvas'); fuente.width = m; fuente.height = m / 2
      fuente.getContext('2d')!.drawImage(img, 0, 0, m, m / 2)
    }
    g!.texImage2D(g!.TEXTURE_2D, 0, g!.RGBA, g!.RGBA, g!.UNSIGNED_BYTE, fuente); g!.generateMipmap(g!.TEXTURE_2D)
    g!.texParameteri(g!.TEXTURE_2D, g!.TEXTURE_MIN_FILTER, g!.LINEAR_MIPMAP_LINEAR)
    g!.texParameteri(g!.TEXTURE_2D, g!.TEXTURE_WRAP_S, g!.REPEAT); g!.texParameteri(g!.TEXTURE_2D, g!.TEXTURE_WRAP_T, g!.CLAMP_TO_EDGE)
    const an = g!.getExtension('EXT_texture_filter_anisotropic')
    if (an) g!.texParameterf(g!.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    lista = 1
  }

  const alPerder = (e: Event) => { e.preventDefault(); lista = 0 }
  lienzo.addEventListener('webglcontextlost', alPerder); lienzo.addEventListener('webglcontextrestored', armar)
  img.onload = subir; armar(); img.src = imagen

  return {
    pintar(o) {
      vista += (lista - vista) * .08
      const k = o.escala, w = Math.round(o.ancho * k), h = Math.round(o.alto * k)
      if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h }
      g.viewport(0, 0, w, h)
      g.uniform2f(u.centro, o.cx * k, h - o.cy * k); g.uniform1f(u.radio, o.radio * k); g.uniform1f(u.grueso, k)
      g.uniform2f(u.mira, o.lon, o.lat); g.uniform3f(u.ciudad, ...o.ciudad)
      g.uniform1f(u.nivel, o.nivel); g.uniform1f(u.fase, o.fase); g.uniform1f(u.ver, o.ver); g.uniform1f(u.suena, o.suena)
      g.uniform1f(u.onda, o.onda); g.uniform1f(u.lista, vista)
      g.drawArrays(g.TRIANGLES, 0, 3)
    },
    lista: () => lista === 1,
    destruir() {
      img.onload = null
      lienzo.removeEventListener('webglcontextlost', alPerder); lienzo.removeEventListener('webglcontextrestored', armar)
    },
  }
}
