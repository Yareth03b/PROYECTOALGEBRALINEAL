const imagenInput = document.getElementById("imagenInput");
const imagenOriginal = document.getElementById("imagenOriginal");
const canvasTransformado = document.getElementById("canvasTransformado");
const ctx = canvasTransformado.getContext("2d");
const sliderIteraciones = document.getElementById("iteraciones");
const valorIteraciones = document.getElementById("valorIteraciones");
const resolucionSelect = document.getElementById("resolucion");
const btnTransformar = document.getElementById("btnTransformar");
const btnIterar = document.getElementById("btnIterar");
const btnReset = document.getElementById("btnReset");
const btnRestaurar = document.getElementById("btnRestaurar"); 
const placeholders = document.querySelectorAll(".placeholder");
const iteracionActualValor = document.getElementById("iteracionActualValor");
const resolucionActualValor = document.getElementById("resolucionActualValor");
const coordenadaOriginal = document.getElementById("coordenadaOriginal");
const coordenadaTransformada = document.getElementById("coordenadaTransformada");
const matrizTransformacion = document.getElementById("matrizTransformacion");

const m11 = document.getElementById("m11");
const m12 = document.getElementById("m12");
const m21 = document.getElementById("m21");
const m22 = document.getElementById("m22");
const inputX = document.getElementById("inputX");
const inputY = document.getElementById("inputY");
const calcularBtn = document.getElementById("calcularBtn");

let imagenCargada = null;
let imagenDataOriginal = null;
let imagenDataActual = null;
let iteracionActual = 0;
let historiaEstados = [];

sliderIteraciones.addEventListener("input", () => {
    valorIteraciones.textContent = sliderIteraciones.value;
});

function agregarLog(texto) {
    const logContenido = document.querySelector(".log-contenido");
    if (logContenido) {
        const linea = document.createElement("p");
        linea.textContent = "> " + texto;
        logContenido.appendChild(linea);
        logContenido.scrollTop = logContenido.scrollHeight;
    }
}

function obtenerResolucion() {
    const texto = resolucionSelect.value;
    const numero = parseInt(texto.split(' x ')[0]);
    return numero;
}
function guardarEstadoActual() {
    const estado = ctx.getImageData(0, 0, canvasTransformado.width, canvasTransformado.height);
    historiaEstados.push({
        data: estado,
        iteracion: iteracionActual
    });
    if (historiaEstados.length > 50) historiaEstados.shift();
}
imagenInput.addEventListener("change", (evento) => {
    const archivo = evento.target.files[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = function (e) {
        imagenOriginal.src = e.target.result;
        imagenOriginal.style.display = "block";
        placeholders[0].style.display = "none";

        const img = new Image();
        img.onload = function () {
            imagenCargada = img;
            prepararCanvas();
            historiaEstados = [];
            agregarLog("Imagen cargada correctamente");
        };
        img.src = e.target.result;
    };
    lector.readAsDataURL(archivo);
    evento.target.value = "";
});

function prepararCanvas() {
    const resolucion = obtenerResolucion();
    canvasTransformado.width = resolucion;
    canvasTransformado.height = resolucion;
    ctx.clearRect(0, 0, resolucion, resolucion);
    ctx.drawImage(imagenCargada, 0, 0, resolucion, resolucion);
    imagenDataOriginal = ctx.getImageData(0, 0, resolucion, resolucion);
    imagenDataActual = ctx.getImageData(0, 0, resolucion, resolucion);
    iteracionActual = 0;
    historiaEstados = [];
    
    placeholders[1].style.display = "none";
    
    guardarEstadoActual();
    actualizarPanel();
    actualizarMaxInputs();
    actualizarCoordenadas();
}

function actualizarPanel() {
    iteracionActualValor.textContent = "k = " + iteracionActual;
    resolucionActualValor.textContent = canvasTransformado.width + " x " + canvasTransformado.height;
}

function animarMatriz() {
    matrizTransformacion.classList.add("activa");
    const numeros = [m11, m12, m21, m22];
    numeros.forEach(numero => numero.style.transform = "scale(1.25)");
    setTimeout(() => {
        matrizTransformacion.classList.remove("activa");
        numeros.forEach(numero => numero.style.transform = "scale(1)");
    }, 300);
}
function multiplicarMatrizArnold(x, y, N) {
    // x = fila, y = columna
    const nuevaFila = (x + y) % N;
    const nuevaColumna = (x + 2 * y) % N;
    
    return { x: nuevaFila, y: nuevaColumna };
}

function actualizarCoordenadas() {
    const N = canvasTransformado ? canvasTransformado.width : 64;
    
    // CORRECCIÓN: inputX lee la Fila (X) e inputY lee la Columna (Y)
    const xOriginal = parseInt(document.getElementById("inputX").value) || 0;
    const yOriginal = parseInt(document.getElementById("inputY").value) || 0;
    
    if (xOriginal < 0 || xOriginal >= N || yOriginal < 0 || yOriginal >= N) {
        coordenadaOriginal.textContent = `(Fila, Col) = INVÁLIDO`;
        coordenadaTransformada.textContent = `Siguiente -> (Fila, Col) = INVÁLIDO`;
        return;
    }
    
    // Calculamos las posiciones acumuladas según las iteraciones que vayan en el programa
    let xActual = xOriginal;
    let yActual = yOriginal;
    for (let i = 0; i < iteracionActual; i++) {
        const pos = multiplicarMatrizArnold(xActual, yActual, N);
        xActual = pos.x;
        yActual = pos.y;
    }
    
    // Calculamos el destino de la siguiente iteración matemática
    const resultado = multiplicarMatrizArnold(xActual, yActual, N);
    
    // Mostramos los textos en pantalla respetando estrictamente el orden (Fila, Columna)
    coordenadaOriginal.textContent = `(Fila: ${xActual}, Col: ${yActual})`;
    coordenadaTransformada.textContent = `Siguiente -> (Fila: ${resultado.x}, Col: ${resultado.y})`;
}
function actualizarMaxInputs() {
    const N = canvasTransformado ? canvasTransformado.width : 64;
    inputX.max = N - 1;
    inputY.max = N - 1;
    inputX.placeholder = `0-${N - 1}`;
    inputY.placeholder = `0-${N - 1}`;
}

inputX.addEventListener("input", actualizarCoordenadas);
inputY.addEventListener("input", actualizarCoordenadas);

function aplicarTransformadaArnold() {
    if (!imagenDataActual) {
        agregarLog("Error: no hay imagen cargada");
        return;
    }

    const N = canvasTransformado.width;
    const nuevaImagen = ctx.createImageData(N, N);
    const origen = imagenDataActual.data;
    const destino = nuevaImagen.data;

    // RECORRIDO MATEMÁTICO FORMAL: x para Filas, y para Columnas
    for (let x = 0; x < N; x++) {
        for (let y = 0; y < N; y++) { 
            
            // Transformación lineal exacta:
            // Fila_nueva    = (1*x + 1*y) mod N
            // Columna_nueva = (1*x + 2*y) mod N
            const nuevaFila = (x + y) % N; 
            const nuevaColumna = (x + 2 * y) % N;

            // Mapeo al Canvas usando x como FILA e y como COLUMNA
            // Fórmula indexación: (Fila * N + Columna) * 4
            const indiceOrigen = (x * N + y) * 4;
            const indiceDestino = (nuevaFila * N + nuevaColumna) * 4;

            // Copiamos los canales de color al nuevo vector de la imagen
            destino[indiceDestino]     = origen[indiceOrigen];     // R
            destino[indiceDestino + 1] = origen[indiceOrigen + 1]; // G
            destino[indiceDestino + 2] = origen[indiceOrigen + 2]; // B
            destino[indiceDestino + 3] = origen[indiceOrigen + 3]; // A
        }
    }

    imagenDataActual = nuevaImagen;
    ctx.putImageData(imagenDataActual, 0, 0);
    iteracionActual++;
    guardarEstadoActual(); 
    actualizarPanel();
    actualizarCoordenadas(); 
    animarMatriz();
}
function aplicarInversa() {
    if (historiaEstados.length <= 1) {
        agregarLog("No hay iteraciones para retroceder");
        return;
    }

    historiaEstados.pop();
    const anterior = historiaEstados[historiaEstados.length - 1];
    ctx.putImageData(anterior.data, 0, 0);
    imagenDataActual = ctx.getImageData(0, 0, canvasTransformado.width, canvasTransformado.height);
    iteracionActual = anterior.iteracion;

    actualizarPanel();
    actualizarCoordenadas();
    animarMatriz();
    agregarLog("Inversa aplicada - k = " + iteracionActual);
}
btnTransformar.addEventListener("click", () => {
    if (!imagenDataOriginal) {
        agregarLog("No hay imagen cargada");
        return;
    }

    const totalIteraciones = parseInt(sliderIteraciones.value);
    ctx.putImageData(imagenDataOriginal, 0, 0);
    imagenDataActual = ctx.getImageData(0, 0, canvasTransformado.width, canvasTransformado.height);
    iteracionActual = 0;
    historiaEstados = [];
    guardarEstadoActual();
    actualizarPanel();

    agregarLog("Aplicando " + totalIteraciones + " iteraciones...");
    for (let i = 0; i < totalIteraciones; i++) {
        aplicarTransformadaArnold();
    }
    agregarLog("Transformación completada");
});

btnIterar.addEventListener("click", () => {
    if (!imagenDataActual) {
        agregarLog("No hay imagen cargada");
        return;
    }
    aplicarTransformadaArnold();
    agregarLog("Iteración manual aplicada");
});

btnReset.addEventListener("click", () => {
    if (!imagenDataOriginal) return;
    ctx.putImageData(imagenDataOriginal, 0, 0);
    imagenDataActual = ctx.getImageData(0, 0, canvasTransformado.width, canvasTransformado.height);
    iteracionActual = 0;
    historiaEstados = [];
    guardarEstadoActual();
    actualizarPanel();
    actualizarCoordenadas();
    agregarLog("Sistema reiniciado");
});

resolucionSelect.addEventListener("change", () => {
    if (imagenCargada) {
        prepararCanvas();
        agregarLog("Resolución cambiada a " + resolucionSelect.value);
    }
});

btnRestaurar.addEventListener("click", () => {
    aplicarInversa();
});
const player = document.getElementById('player');
const btnCapturar = document.getElementById('capture');
navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
  .then((stream) => {
    player.srcObject = stream;
  });
btnCapturar.addEventListener('click', () => {
  const resolucion = obtenerResolucion();
  ctx.drawImage(player, 0, 0, resolucion, resolucion);
  imagenDataActual = ctx.getImageData(0, 0, resolucion, resolucion);
  actualizarPanel();
  agregarLog("Foto capturada en vivo");
});
window.addEventListener('DOMContentLoaded', () => {
    const video = document.getElementById('player');
    const btnCapturar = document.getElementById('capture');

    if (!video || !btnCapturar) {
        console.error("No se encontró el video o el botón en el HTML");
        return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } })
        .then(stream => {
            video.srcObject = stream;
            agregarLog("Cámara lista");
        })
        .catch(err => agregarLog("Error de cámara: " + err));
    btnCapturar.onclick = () => {
        const resolucion = obtenerResolucion();
        canvasTransformado.width = resolucion;
        canvasTransformado.height = resolucion;
        const min = Math.min(video.videoWidth, video.videoHeight);
        const sx = (video.videoWidth - min) / 2;
        const sy = (video.videoHeight - min) / 2;
        
        ctx.drawImage(video, sx, sy, min, min, 0, 0, resolucion, resolucion);
        
        const capturedData = canvasTransformado.toDataURL("image/png");
        imagenOriginal.src = capturedData;
        imagenOriginal.style.display = "block";
        placeholders[0].style.display = "none";

        const imgTemp = new Image();
        imgTemp.onload = () => {
            imagenCargada = imgTemp;
            imagenDataOriginal = ctx.getImageData(0, 0, resolucion, resolucion);
            imagenDataActual = ctx.getImageData(0, 0, resolucion, resolucion);
            
            iteracionActual = 0;
            historiaEstados = [];
            guardarEstadoActual();
            
            placeholders[1].style.display = "none";
            actualizarPanel();
            actualizarMaxInputs();
            actualizarCoordenadas();
            agregarLog("Captura exitosa a " + resolucion + "x" + resolucion);
        };
        imgTemp.src = capturedData;
    };
});

//Prueba

const imagenSecretaInput = document.getElementById("imagenSecretaInput");
let imagenSecretaCargada = null; // Almacenará el objeto Image externo

// Guardar la imagen secreta en memoria cuando el usuario la seleccione
imagenSecretaInput.addEventListener("change", (evento) => {
    const archivo = evento.target.files[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = function (e) {
        const img = new Image();
        img.onload = function () {
            imagenSecretaCargada = img;
            agregarLog("Imagen secreta cargada y lista para entrelazar.");
            document.getElementById("textoRevelado").textContent = "Imagen secreta lista.";
        };
        img.src = e.target.result;
    };
    lector.readAsDataURL(archivo);
});

function entrelazarImagenesExternas(iteracionObjetivo) {
    if (!imagenCargada || !imagenSecretaCargada) {
        alert("Asegúrate de cargar ambas imágenes.");
        return;
    }

    const N = canvasTransformado.width; 

    // 1. Canvas temporal para leer el pixel art
    const canvasTempSecreto = document.createElement("canvas");
    canvasTempSecreto.width = N;
    canvasTempSecreto.height = N;
    const ctxTempSecreto = canvasTempSecreto.getContext("2d");
    ctxTempSecreto.drawImage(imagenSecretaCargada, 0, 0, N, N);
    const pixelesSecreto = ctxTempSecreto.getImageData(0, 0, N, N).data;

    // 2. Copiar el fondo original limpio
    prepararCanvas(); 
    const imagenDataDestino = ctx.createImageData(N, N);
    const pixelesDestino = imagenDataDestino.data;
    pixelesDestino.set(imagenDataOriginal.data); 

    // 3. Mapeo Inverso con binarización estricta (Elimina píxeles extra)
    for (let xSec = 0; xSec < N; xSec++) {
        for (let ySec = 0; ySec < N; ySec++) {
            
            const idxSecreto = (xSec * N + ySec) * 4;
            
            // Binarización: Si tiene opacidad y es lo suficientemente oscuro, es letra.
            // Al usar < 180 ignoramos los grises claros difusos que crean los píxeles extra.
            const esLetra = pixelesSecreto[idxSecreto + 3] > 100 && 
                            (pixelesSecreto[idxSecreto] < 180 || pixelesSecreto[idxSecreto+1] < 180 || pixelesSecreto[idxSecreto+2] < 180);

            if (esLetra) {
                let filaOrigen = xSec;
                let colOrigen = ySec;

                // Tu viaje inverso exacto sin tocar nada más
                for (let i = 0; i < iteracionObjetivo; i++) {
                    let xAnt = (2 * filaOrigen - colOrigen) % N;
                    let yAnt = (-filaOrigen + colOrigen) % N;

                    filaOrigen = xAnt < 0 ? xAnt + N : xAnt;
                    colOrigen = yAnt < 0 ? yAnt + N : yAnt;
                }

                const idxOrigen = (filaOrigen * N + colOrigen) * 4;

                // Forzamos negro sólido puro (0,0,0) para eliminar las rebabas o grises
                pixelesDestino[idxOrigen]     = 0;   // R
                pixelesDestino[idxOrigen + 1] = 0;   // G
                pixelesDestino[idxOrigen + 2] = 0;   // B
                pixelesDestino[idxOrigen + 3] = 255; // Alfa sólido
            }
        }
    }

    // 4. Guardar y renderizar en tu interfaz
    imagenDataOriginal = imagenDataDestino;
    imagenDataActual = ctx.createImageData(imagenDataOriginal);
    imagenDataActual.data.set(imagenDataOriginal.data);
    
    iteracionActual = 0;
    historiaEstados = [];
    guardarEstadoActual(); 
    
    if (typeof actualizarPanel === "function") actualizarPanel();
    ctx.putImageData(imagenDataActual, 0, 0);
    agregarLog(`Ruido binarizado sembrado para k = ${iteracionObjetivo}`);
}

// Reemplaza el evento del final por este:
window.addEventListener('DOMContentLoaded', () => {
    const botonOcultar = document.getElementById("btnOcultar");
    if (botonOcultar) {
        botonOcultar.addEventListener("click", () => {
            const kClave = parseInt(document.getElementById("iteracionClave").value) || 2;
            
            // Verificación por si la función aún no se ha montado en el scope
            if (typeof entrelazarImagenesExternas === "function") {
                entrelazarImagenesExternas(kClave);
            } else {
                console.error("La función de entrelazado aún se está cargando...");
            }
        });
    }
});
//acaba prueba
agregarLog("Sistema inicializado");
agregarLog("Módulo visual listo");
agregarLog("Esperando imagen...");