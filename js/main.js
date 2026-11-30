import { ejercicioAleatorio, configurarTecladoVirtual } from "./modulos/funciones.js";
import { evaluar } from "./modulos/correccion.js";
import { iniciar as iniciarGrafica, mostrarRespuesta } from "./modulos/grafica.js";

configurarTecladoVirtual();

const formulario = document.querySelector("#formulario");
const ejerciciosPorNivel = new Map();
const estadoNiveles = new Map();

let nivelActual = 1;

function obtenerEstadoNivel(nivel, totalPasosValidables = 0) {
    if (!estadoNiveles.has(nivel)) {
        estadoNiveles.set(nivel, {
            aprobados: new Set(),
            total: totalPasosValidables
        });
    }
    const estado = estadoNiveles.get(nivel);
    if (totalPasosValidables > 0) {
        estado.total = totalPasosValidables;
    }
    return estado;
}

function actualizarIndicadoresProgreso(nivel = nivelActual) {
    const estado = obtenerEstadoNivel(nivel);
    const porcentaje = estado.total > 0
        ? Math.round((estado.aprobados.size / estado.total) * 100)
        : 0;

    const cardNivel = document.querySelector(`.card-niveles[data-nivel="${nivel}"]`);
    const badgeAvance = cardNivel?.querySelector(".avance");
    if (badgeAvance) {
        badgeAvance.textContent = `Avance: ${porcentaje}%`;
    }

    const popoverNivel = document.getElementById("popover-nivel");
    const popoverAvance = document.getElementById("popover-avance");
    const popoverPasos = document.getElementById("popover-pasos");

    if (popoverNivel) popoverNivel.textContent = `Nivel ${nivel}`;
    if (popoverAvance) popoverAvance.textContent = `${porcentaje}%`;
    if (popoverPasos) popoverPasos.textContent = `${estado.aprobados.size} / ${estado.total}`;
}

function activarAcordeonNivel(nivel, forzarEjercicioNuevo = false) {
    const cardNivel = document.querySelector(`.card-niveles[data-nivel="${nivel}"]`);
    if (!cardNivel) return;

    document.querySelectorAll(".card-niveles").forEach(card => {
        if (card !== cardNivel) card.classList.remove("active");
    });

    cardNivel.classList.add("active");
    nivelActual = nivel;
    renderizarNivel(nivel, forzarEjercicioNuevo);
    actualizarIndicadoresProgreso(nivel);
}

function renderizarNivel(nivel, forzarEjercicioNuevo = false) {
    const casoEstudio = document.getElementById(`caso_estudio_${nivel}`);
    const contenedorNivel = document.querySelector(`.nivel_main_${nivel}`);
    if (!casoEstudio || !contenedorNivel) return;

    if (forzarEjercicioNuevo || !ejerciciosPorNivel.has(nivel)) {
        ejerciciosPorNivel.set(nivel, ejercicioAleatorio(nivel));
        estadoNiveles.delete(nivel);
    }

    const mathIntegral = ejerciciosPorNivel.get(nivel);
    if (!mathIntegral || !Array.isArray(mathIntegral.casos)) {
        console.warn(`No se encontró un ejercicio válido para el nivel ${nivel}:`, mathIntegral);
        return;
    }

    casoEstudio.innerHTML = "";

    const totalCasos = mathIntegral.casos.length;
    const pasosValidables = (mathIntegral.guia || []).filter(item => Boolean(item?.boton)).length;
    const estado = obtenerEstadoNivel(nivel, pasosValidables);

    mathIntegral.casos.forEach((element, y) => {
        const mfe = new MathfieldElement();
        mfe.value = element;
        mfe.readOnly = y === 0;
        mfe.mathVirtualKeyboardPolicy = "auto";

        mfe.addEventListener("focusin", () => {
            if (y > 0 && window.mathVirtualKeyboard) {
                window.mathVirtualKeyboard.show();
            }
        });

        const clonedFormulario = formulario.content.cloneNode(true);
        clonedFormulario.querySelector("#label").textContent = y === 0 ? "Integral:" : `Paso: ${y}`;
        clonedFormulario.querySelector("#formula").appendChild(mfe);

        const guiaPaso = mathIntegral.guia?.[y] || {};
        clonedFormulario.querySelector("#formula_guia").innerHTML = guiaPaso.formula || "";
        clonedFormulario.querySelector("#guia").textContent = guiaPaso.text || "";

        const esUltimoPaso = y === totalCasos - 1;
        const btnValidar = clonedFormulario.querySelector(".btn-validar");

        if (!guiaPaso.boton) {
            btnValidar.hidden = true;
        } else {
            btnValidar.addEventListener("click", function () {
                const contenedorPaso = this.closest(".pasos") || this.parentElement.parentElement;
                const textoLaTeX = mfe.value;
                const evaluacion = evaluar(textoLaTeX, mathIntegral);

                if (evaluacion.aprobado) {
                    contenedorPaso.style.borderColor = "#28a745";
                    contenedorPaso.style.borderWidth = "2px";
                    contenedorPaso.style.borderStyle = "solid";
                    estado.aprobados.add(y);
                } else {
                    contenedorPaso.style.borderColor = "#dc3545";
                    contenedorPaso.style.borderWidth = "2px";
                    contenedorPaso.style.borderStyle = "solid";
                    estado.aprobados.delete(y);
                }

                actualizarIndicadoresProgreso(nivel);

                if (esUltimoPaso) {
                    mostrarRespuesta(mathIntegral, textoLaTeX, evaluacion);
                }

                console.log("LaTeX enviado a evaluar:", textoLaTeX);
                console.log("Resultado evaluación:", evaluacion);
            });
        }

        casoEstudio.appendChild(clonedFormulario);
    });

    // Evita que quede otro #box montado en otro nivel
    const boxPrevio = document.getElementById("box");
    if (boxPrevio && boxPrevio.closest(".card")) {
        boxPrevio.closest(".card").remove();
    }

    iniciarGrafica(mathIntegral, nivel);
    actualizarIndicadoresProgreso(nivel);
}

function configurarHeader() {
    const btnMenu = document.querySelector(".menu-icon");
    const badgeUsuario = document.querySelector(".user-badge");
    const menuDrawer = document.getElementById("menu-drawer");
    const userPopover = document.getElementById("user-popover");
    const btnReiniciar = document.getElementById("btn-reiniciar-nivel");

    function cerrarPopovers(excepto = null) {
        if (menuDrawer && menuDrawer !== excepto) menuDrawer.hidden = true;
        if (userPopover && userPopover !== excepto) userPopover.hidden = true;
    }

    btnMenu?.addEventListener("click", (e) => {
        e.stopPropagation();
        const abrir = menuDrawer?.hidden ?? true;
        cerrarPopovers(menuDrawer);
        if (menuDrawer) menuDrawer.hidden = !abrir;
    });

    badgeUsuario?.addEventListener("click", (e) => {
        e.stopPropagation();
        const abrir = userPopover?.hidden ?? true;
        cerrarPopovers(userPopover);
        actualizarIndicadoresProgreso(nivelActual);
        if (userPopover) userPopover.hidden = !abrir;
    });

    document.querySelectorAll("[data-ir-nivel]").forEach(btn => {
        btn.addEventListener("click", () => {
            const destino = Number(btn.dataset.irNivel) || 1;
            activarAcordeonNivel(destino, false);
            document.querySelector(`.card-niveles[data-nivel="${destino}"]`)
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            cerrarPopovers();
        });
    });

    btnReiniciar?.addEventListener("click", () => {
        activarAcordeonNivel(nivelActual, true);
        cerrarPopovers();
    });

    document.addEventListener("click", (e) => {
        if (!e.target.closest(".header-popover") && !e.target.closest(".menu-icon") && !e.target.closest(".user-badge")) {
            cerrarPopovers();
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    configurarHeader();
    renderizarNivel(1);

    const headers = document.querySelectorAll(".card-niveles .card-header");
    headers.forEach(header => {
        header.addEventListener("click", () => {
            const cardNivel = header.closest(".card-niveles");
            if (!cardNivel) return;

            const seraActivo = !cardNivel.classList.contains("active");

            document.querySelectorAll(".card-niveles").forEach(card => {
                if (card !== cardNivel) card.classList.remove("active");
            });

            cardNivel.classList.toggle("active", seraActivo);

            if (seraActivo) {
                const nivel = Number(cardNivel.dataset.nivel) || 1;
                nivelActual = nivel;
                renderizarNivel(nivel);
                actualizarIndicadoresProgreso(nivel);
            }
        });
    });
});