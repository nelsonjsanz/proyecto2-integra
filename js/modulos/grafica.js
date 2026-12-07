// js/modulos/grafica.js

let board = null;
let objetosDinamicos = [];
let pistaActiva = false;
let nRectangulos = 12;
let sumaRiemannActual = null;
let listenersInicializados = false;

let estadoActual = {
    fn: (x) => x * x + 2,
    a: 0,
    b: 3,
    esImpropia: false,
    formulaTexto: "x^2 + 2",
    valorReal: 15
};

/**
 * Extrae los límites a, b y la función f(x) a partir del objeto del Banco.
 */
export function extraerDatosIntegral(ejercicio) {
    if (!ejercicio) return estadoActual;

    if (Array.isArray(ejercicio.casos) && ejercicio.casos.length > 0) {
        const latex = ejercicio.casos[0];
        const matchLimites = latex.match(/\\int_\{?([0-9.-]+)\}?\^\{?([^}]+)\}?/);

        let a = 0;
        let b = 3;
        let esImpropia = false;

        if (matchLimites) {
            a = parseFloat(matchLimites[1]);
            if (Number.isNaN(a)) a = 0;

            const limSup = matchLimites[2].trim();
            if (limSup.includes("infty")) {
                esImpropia = true;
                b = a + 4;
            } else if (limSup.includes("\\pi/2") || limSup.includes("pi/2")) {
                b = Math.PI / 2;
            } else if (limSup.includes("pi")) {
                b = Math.PI;
            } else {
                b = parseFloat(limSup);
                if (Number.isNaN(b)) b = a + 3;
            }
        }

        const matchFn = latex.match(/\\left\((.+?)\\right\)/);
        const exprInterior = matchFn ? matchFn[1] : "x^2";
        const fn = crearFuncionEvaluadora(exprInterior);

        // Obtiene el valor esperado del último resultado definido en el ejercicio
        let valorRes = "";
        if (ejercicio.resultados) {
            const claves = Object.keys(ejercicio.resultados);
            if (claves.length > 0) {
                valorRes = ejercicio.resultados[claves[claves.length - 1]]?.valorCorrecto || "";
            }
        }

        return {
            fn,
            a,
            b,
            esImpropia,
            formulaTexto: limpiarTextoFormula(exprInterior),
            valorReal: parsearValorResultado(valorRes, fn, a, b, esImpropia)
        };
    }

    const a = ejercicio.a ?? ejercicio.intervalo?.[0] ?? 0;
    const b = ejercicio.b ?? ejercicio.intervalo?.[1] ?? 2;
    const expr = ejercicio.funcion || ejercicio.enunciado || "x^2";
    const fn = typeof ejercicio.fn === "function" ? ejercicio.fn : crearFuncionEvaluadora(expr);

    return {
        fn,
        a,
        b,
        esImpropia: false,
        formulaTexto: limpiarTextoFormula(expr),
        valorReal: parseFloat(ejercicio.solucion) || calcularIntegralNumerica(fn, a, b)
    };
}

function limpiarTextoFormula(expr) {
    return String(expr || "x^2")
        .replace(/\\sin/g, "sin")
        .replace(/\\cos/g, "cos")
        .replace(/\\tan/g, "tan")
        .replace(/\\left|\\right/g, "")
        .replace(/\+/g, " + ")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Convierte la expresión LaTeX en una función evaluable de JavaScript.
 */
function crearFuncionEvaluadora(latexStr) {
    const limpia = latexStr
        .replace(/\\mathrm\{d\}x/g, "")
        .replace(/\\left|\\right/g, "")
        .replace(/\\sin|\bsin\b|\bsen\b/g, "Math.sin")
        .replace(/\\cos|\bcos\b/g, "Math.cos")
        .replace(/\\tan|\btan\b/g, "Math.tan")
        .replace(/e\^\{?x\}?/g, "Math.exp(x)")
        .replace(/x\^\{?(\d+)\}?/g, "(Math.pow(x, $1))")
        .replace(/(\d+)\s*x/g, "($1 * x)");

    return (x) => {
        try {
            const fnTemp = new Function("x", `return ${limpia};`);
            const res = fnTemp(x);
            return Number.isFinite(res) ? res : 0;
        } catch {
            return x * x;
        }
    };
}

function calcularIntegralNumerica(fn, a, b, n = 200) {
    const h = (b - a) / n;
    let suma = 0.5 * (fn(a) + fn(b));
    for (let i = 1; i < n; i++) {
        suma += fn(a + i * h);
    }
    return suma * h;
}

function parsearValorResultado(str, fn, a, b, esImpropia) {
    if (esImpropia || str.includes("infty")) return Infinity;
    if (/^\s*-?\d+(?:\.\d+)?\s*$/.test(str)) {
        return parseFloat(str);
    }
    const matchFrac = str.match(/^\\frac\{(-?\d+(?:\.\d+)?)\}\{(-?\d+(?:\.\d+)?)\}$/);
    if (matchFrac) return parseFloat(matchFrac[1]) / parseFloat(matchFrac[2]);
    return calcularIntegralNumerica(fn, a, b);
}

function limpiarObjetosDinamicos() {
    if (!board) return;
    board.suspendUpdate();
    while (objetosDinamicos.length > 0) {
        const obj = objetosDinamicos.pop();
        board.removeObject(obj);
    }
    sumaRiemannActual = null;
    board.unsuspendUpdate();
}

function actualizarBannerInfo(mensaje, tipo = "info") {
    const info = document.getElementById("info-grafica");
    const wrap = document.getElementById("info-grafica-wrap");
    if (info) {
        info.innerHTML = mensaje;
    }
    if (wrap) {
        wrap.classList.remove("is-success", "is-error", "is-warning");
        if (tipo === "success") wrap.classList.add("is-success");
        if (tipo === "error") wrap.classList.add("is-error");
        if (tipo === "warning") wrap.classList.add("is-warning");
    }
}

function actualizarUIRiemann(visible) {
    const btnPista = document.getElementById("btn-pista-riemann");
    const badge = document.getElementById("riemann-floating-badge");
    const sliderPanel = document.getElementById("riemann-slider-panel");

    if (btnPista) {
        btnPista.classList.toggle("is-active", visible);
        btnPista.setAttribute("aria-pressed", String(visible));
    }
    if (badge) badge.hidden = !visible;
    if (sliderPanel) sliderPanel.hidden = !visible;
}

function actualizarLecturaRiemann() {
    const nBadge = document.getElementById("n-badge");
    const readout = document.getElementById("riemann-readout");
    const valorAprox = sumaRiemannActual ? sumaRiemannActual.Value().toFixed(2) : "0.00";

    if (nBadge) nBadge.textContent = `n = ${nRectangulos}`;
    if (readout) {
        readout.innerHTML = `Aproximación Riemann (n = ${nRectangulos}): <strong>${valorAprox}</strong>`;
    }
}

function inicializarListeners() {
    if (listenersInicializados) return;
    listenersInicializados = true;

    const btnPista = document.getElementById("btn-pista-riemann");
    btnPista?.addEventListener("click", () => mostrarPista());

    const slider = document.getElementById("riemann-slider");
    slider?.addEventListener("input", (e) => {
        const nuevoN = parseInt(e.target.value, 10);
        if (!Number.isFinite(nuevoN) || nuevoN < 1) return;
        nRectangulos = nuevoN;
        if (board && pistaActiva) {
            board.update();
            actualizarLecturaRiemann();
        }
    });

    const zoomInBtn = document.getElementById("zoom-in-btn");
    const zoomOutBtn = document.getElementById("zoom-out-btn");
    const zoomResetBtn = document.getElementById("zoom-reset-btn");

    zoomInBtn?.addEventListener("click", () => {
        if (board) board.zoomIn();
    });

    zoomOutBtn?.addEventListener("click", () => {
        if (board) board.zoomOut();
    });

    zoomResetBtn?.addEventListener("click", () => {
        if (!board) return;
        const { fn, a, b } = estadoActual;
        board.setBoundingBox(calcularBoundingBox(fn, a, b), false);
    });

    window.addEventListener("resize", () => {
        const contenedor = document.getElementById("box");
        if (board && contenedor && contenedor.clientWidth > 0) {
            board.resizeContainer(contenedor.clientWidth, contenedor.clientHeight);
        }
    });
}

/**
 * Inicializa la gráfica para el ejercicio y nivel activos.
 */
export function iniciar(ejercicioOApp) {
    inicializarListeners();

    const ejercicio = ejercicioOApp?.ejercicio || ejercicioOApp;
    estadoActual = extraerDatosIntegral(ejercicio);
    pistaActiva = false;
    nRectangulos = 12;

    const slider = document.getElementById("riemann-slider");
    if (slider) slider.value = String(nRectangulos);

    const subtitulo = document.getElementById("graph-subtitle");
    if (subtitulo) {
        subtitulo.textContent = `Laboratorio visual · f(x) = ${estadoActual.formulaTexto}`;
    }

    actualizarUIRiemann(false);
    dibujarBase();
}

function calcularBoundingBox(fn, a, b) {
    let yMin = 0;
    let yMax = 0;
    const pasos = 40;
    const dx = (b - a) / pasos;

    for (let i = 0; i <= pasos; i++) {
        const y = fn(a + i * dx);
        if (Number.isFinite(y)) {
            if (y < yMin) yMin = y;
            if (y > yMax) yMax = y;
        }
    }

    const spanX = Math.max(1, b - a);
    const margenX = Math.max(1.2, spanX * 0.35);
    const altoY = Math.max(4, yMax - yMin);

    return [
        Math.min(-0.6, a - margenX),
        yMax + altoY * 0.35,
        b + margenX,
        Math.min(-altoY * 0.22, yMin - altoY * 0.22)
    ];
}

/**
 * Dibuja los ejes, la curva f(x) y los puntos de los límites a y b.
 */
export function dibujarBase() {
    const contenedor = document.getElementById("box");
    if (!contenedor) return;

    const { fn, a, b, esImpropia, formulaTexto } = estadoActual;
    const bbox = calcularBoundingBox(fn, a, b);

    if (board) {
        JXG.JSXGraph.freeBoard(board);
    }
    objetosDinamicos = [];
    sumaRiemannActual = null;

    board = JXG.JSXGraph.initBoard("box", {
        boundingbox: bbox,
        axis: true,
        showCopyright: false,
        showNavigation: false,
        pan: { enabled: true },
        zoom: { wheel: true }
    });

    board.create("functiongraph", [fn], {
        strokeColor: "#0030C1",
        strokeWidth: 3,
        name: `f(x) = ${formulaTexto}`,
        withLabel: true,
        label: { position: "urt", offset: [-95, -18], color: "#0030C1", fontSize: 13 }
    });

    board.create("point", [a, 0], {
        name: `a = ${a}`,
        size: 3.5,
        fillColor: "#0030C1",
        strokeColor: "#0030C1",
        fixed: true,
        label: { offset: [-14, -18], color: "#1A1B24", fontSize: 12 }
    });

    board.create("point", [b, 0], {
        name: esImpropia ? "b → ∞" : `b = ${Number(b.toFixed(2))}`,
        size: 3.5,
        fillColor: "#0030C1",
        strokeColor: "#0030C1",
        fixed: true,
        label: { offset: [-14, -18], color: "#1A1B24", fontSize: 12 }
    });

    if (esImpropia) {
        actualizarBannerInfo(
            `Integral impropia en <strong>[${a}, ∞)</strong>. Se muestra la región acotada hasta x = ${b}; el área crece sin límite.`,
            "warning"
        );
    } else {
        actualizarBannerInfo(
            `Intervalo actual <strong>[${a}, ${Number(b.toFixed(2))}]</strong> · Usa el botón de pista para estimar el área con rectángulos de Riemann.`,
            "info"
        );
    }
}

/**
 * Muestra u oculta los rectángulos de la Suma de Riemann sincronizados con el slider n.
 */
export function mostrarPista() {
    if (!board) return;
    limpiarObjetosDinamicos();

    if (pistaActiva) {
        pistaActiva = false;
        actualizarUIRiemann(false);
        const { a, b } = estadoActual;
        actualizarBannerInfo(
            `Intervalo actual <strong>[${a}, ${Number(b.toFixed(2))}]</strong> · Pista oculta. Resuelve los pasos o vuelve a activar Riemann.`,
            "info"
        );
        return;
    }

    pistaActiva = true;
    const { fn, a, b, esImpropia } = estadoActual;

    board.suspendUpdate();

    sumaRiemannActual = board.create("riemannsum", [
        fn,
        () => nRectangulos,
        "middle",
        a,
        b
    ], {
        fillColor: "#4968FC",
        fillOpacity: 0.24,
        strokeColor: "#284BE0",
        strokeWidth: 1.2
    });

    objetosDinamicos.push(sumaRiemannActual);
    board.unsuspendUpdate();

    actualizarUIRiemann(true);
    actualizarLecturaRiemann();

    actualizarBannerInfo(
        esImpropia
            ? `Pista activa: mueve el deslizador <strong>n</strong>. En [${a}, ${b}] suma ≈ ${sumaRiemannActual.Value().toFixed(2)}, pero hacia +∞ diverge.`
            : `Intervalo actual <strong>[${a}, ${Number(b.toFixed(2))}]</strong> · Pista activa: mueve el deslizador <strong>n</strong> para observar cómo los rectángulos aproximan el área bajo la curva.`,
        "info"
    );
}

/**
 * Sombrea el área de la integral definida al validar el último paso.
 */
export function mostrarRespuesta(appOEjercicio, respuestaEstudiante, resultadoObj) {
    if (!board) return;
    limpiarObjetosDinamicos();
    pistaActiva = false;
    actualizarUIRiemann(false);

    const { fn, a, b, valorReal, esImpropia } = estadoActual;
    const aprobado = resultadoObj?.ok ?? resultadoObj?.aprobado ?? false;
    const colorArea = aprobado ? "#15803D" : "#BA1A1A";

    board.suspendUpdate();

    const curvaOculta = board.create("functiongraph", [fn], { visible: false });
    const integralSombreada = board.create("integral", [[a, b], curvaOculta], {
        color: colorArea,
        fillOpacity: 0.30,
        withLabel: false,
        fixed: true,
        curveLeft: { visible: true, size: 3, strokeColor: colorArea, fillColor: colorArea, withLabel: false, fixed: true },
        curveRight: { visible: true, size: 3, strokeColor: colorArea, fillColor: colorArea, withLabel: false, fixed: true },
        baseLeft: { visible: false, withLabel: false, fixed: true },
        baseRight: { visible: false, withLabel: false, fixed: true }
    });

    objetosDinamicos.push(curvaOculta, integralSombreada);

    const valorEst = extraerNumeroEstudiante(respuestaEstudiante);
    if (!aprobado && Number.isFinite(valorEst) && !esImpropia && (b - a) > 0) {
        const alturaMediaEst = valorEst / (b - a);
        const rectanguloComparativo = board.create("polygon", [
            [a, 0],
            [b, 0],
            [b, alturaMediaEst],
            [a, alturaMediaEst]
        ], {
            fillColor: "#4968FC",
            fillOpacity: 0.22,
            borders: { strokeColor: "#284BE0", dash: 2, strokeWidth: 2 },
            vertices: { visible: false },
            withLabel: false
        });
        objetosDinamicos.push(rectanguloComparativo);
    }

    board.unsuspendUpdate();

    if (aprobado) {
        const textoValor = esImpropia ? "∞" : Number(valorReal.toFixed(2));
        actualizarBannerInfo(
            `¡Correcto! El área sombreada en verde en <strong>[${a}, ${Number(b.toFixed(2))}]</strong> corresponde a la integral definida con valor exacto = <strong>${textoValor}</strong>.`,
            "success"
        );
    } else {
        actualizarBannerInfo(
            `Respuesta incorrecta en el paso final. Se sombrea en rojo el área real en <strong>[${a}, ${Number(b.toFixed(2))}]</strong> para que compares tu cálculo.`,
            "error"
        );
    }
}

function extraerNumeroEstudiante(str) {
    if (!str || typeof str !== "string") return NaN;
    const matchIgual = str.split("=").pop() || str;
    const matchFrac = matchIgual.match(/\\frac\{(-?\d+(?:\.\d+)?)\}\{(-?\d+(?:\.\d+)?)\}/);
    if (matchFrac) {
        return parseFloat(matchFrac[1]) / parseFloat(matchFrac[2]);
    }
    const limpio = matchIgual.replace(/[^0-9.-]/g, "");
    return parseFloat(limpio);
}
