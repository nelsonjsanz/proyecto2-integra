import { ejercicioAleatorio, configurarTecladoVirtual } from "./modulos/funciones.js";
import { evaluar } from "./modulos/correccion.js";
import { iniciar as iniciarGrafica, mostrarRespuesta } from "./modulos/grafica.js";

configurarTecladoVirtual();

const NOMBRES_NIVEL = {
    1: "Nivel 1: Polinomios",
    2: "Nivel 2: Trigonométricas",
    3: "Nivel 3: Exponenciales"
};

const ICONOS_ESTADO = {
    pending: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle></svg>`,
    active: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z"></path></svg>`,
    approved: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>`,
    error: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`
};

const ETIQUETAS_ESTADO = {
    pending: "Pendiente",
    active: "Activo",
    approved: "Aprobado",
    error: "Revisar"
};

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

function calcularPorcentaje(nivel) {
    const estado = obtenerEstadoNivel(nivel);
    return estado.total > 0 ? Math.round((estado.aprobados.size / estado.total) * 100) : 0;
}

function aplicarEstadoTarjeta(tarjeta, nuevoEstado, mensajeFeedback = "") {
    tarjeta.classList.remove("is-pending", "is-active", "is-approved", "is-error");
    tarjeta.classList.add(`is-${nuevoEstado}`);

    const icono = tarjeta.querySelector(".step-icon");
    const pill = tarjeta.querySelector(".step-status-pill");
    const feedback = tarjeta.querySelector(".step-feedback");

    if (icono) icono.innerHTML = ICONOS_ESTADO[nuevoEstado] || ICONOS_ESTADO.pending;
    if (pill) pill.textContent = ETIQUETAS_ESTADO[nuevoEstado] || "Pendiente";

    if (feedback) {
        if (mensajeFeedback) {
            feedback.textContent = mensajeFeedback;
            feedback.hidden = false;
        } else {
            feedback.textContent = "";
            feedback.hidden = true;
        }
    }
}

function actualizarIndicadoresProgreso(nivel = nivelActual) {
    const estadoActivo = obtenerEstadoNivel(nivel);
    const porcentajeActivo = calcularPorcentaje(nivel);

    // Actualizar los 3 niveles en header desktop, móvil y sidebar
    [1, 2, 3].forEach((n) => {
        const pct = calcularPorcentaje(n);
        const esActivo = n === nivel;

        document.querySelectorAll(`[data-nivel-btn="${n}"]`).forEach((btn) => {
            btn.classList.toggle("is-active", esActivo);
            btn.setAttribute("aria-pressed", String(esActivo));
        });

        const desktopPct = document.querySelector(`[data-nivel-pct="${n}"]`);
        if (desktopPct) {
            desktopPct.textContent = esActivo ? `Avance: ${pct}%` : `${pct}%`;
        }

        const mobilePct = document.querySelector(`[data-mobile-pct="${n}"]`);
        if (mobilePct) {
            mobilePct.textContent = `${pct}%`;
        }

        const sidebarCard = document.querySelector(`.sidebar-level-card[data-ir-nivel="${n}"]`);
        if (sidebarCard) {
            sidebarCard.classList.toggle("is-active", esActivo);
        }

        const sidebarPct = document.querySelector(`[data-sidebar-pct="${n}"]`);
        if (sidebarPct) sidebarPct.textContent = `${pct}%`;

        const sidebarBar = document.querySelector(`[data-sidebar-bar="${n}"]`);
        if (sidebarBar) sidebarBar.style.width = `${pct}%`;
    });

    // Badge en el encabezado de la columna izquierda
    const badgePasos = document.getElementById("badge-pasos-aprobados");
    if (badgePasos) {
        badgePasos.textContent = `Resolución paso a paso · ${estadoActivo.aprobados.size} / ${estadoActivo.total} aprobados`;
    }

    // Popover del usuario
    const popoverNivel = document.getElementById("popover-nivel");
    const popoverAvance = document.getElementById("popover-avance");
    const popoverBar = document.getElementById("popover-bar-fill");
    const popoverPasos = document.getElementById("popover-pasos");

    if (popoverNivel) popoverNivel.textContent = NOMBRES_NIVEL[nivel] || `Nivel ${nivel}`;
    if (popoverAvance) popoverAvance.textContent = `${porcentajeActivo}%`;
    if (popoverBar) popoverBar.style.width = `${porcentajeActivo}%`;
    if (popoverPasos) popoverPasos.textContent = `${estadoActivo.aprobados.size} / ${estadoActivo.total}`;

    // Banner de nivel completado
    const bannerCompletado = document.getElementById("nivel-completado-banner");
    const completionSub = document.getElementById("completion-sub");
    const btnSiguienteTexto = document.getElementById("btn-siguiente-texto");
    const completado = estadoActivo.total > 0 && estadoActivo.aprobados.size === estadoActivo.total;

    if (bannerCompletado) {
        bannerCompletado.hidden = !completado;
    }
    if (completionSub) {
        completionSub.textContent = `Todos los pasos de ${NOMBRES_NIVEL[nivel] || `Nivel ${nivel}`} han sido validados correctamente.`;
    }
    if (btnSiguienteTexto) {
        btnSiguienteTexto.textContent = nivel < 3 ? `Siguiente: Nivel ${nivel + 1}` : "Practicar otro ejercicio";
    }
}

function activarNivel(nivel, forzarEjercicioNuevo = false) {
    nivelActual = nivel;
    renderizarNivel(nivel, forzarEjercicioNuevo);
    actualizarIndicadoresProgreso(nivel);
}

function renderizarNivel(nivel, forzarEjercicioNuevo = false) {
    const casoEstudio = document.getElementById("caso_estudio");
    const enunciadoFormula = document.getElementById("enunciado-formula");
    const enunciadoDesc = document.getElementById("enunciado-desc");
    if (!casoEstudio || !enunciadoFormula) return;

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
    enunciadoFormula.innerHTML = "";

    const totalCasos = mathIntegral.casos.length;
    const pasosValidables = (mathIntegral.guia || []).filter((item) => Boolean(item?.boton)).length;
    const estado = obtenerEstadoNivel(nivel, pasosValidables);

    // Paso 0: Enunciado principal de solo lectura
    const mfeEnunciado = new MathfieldElement();
    mfeEnunciado.value = mathIntegral.casos[0];
    mfeEnunciado.readOnly = true;
    enunciadoFormula.appendChild(mfeEnunciado);

    if (enunciadoDesc) {
        enunciadoDesc.textContent = mathIntegral.guia?.[0]?.text || "Evalúa la integral definida paso a paso.";
    }

    // Pasos 1..N: Tarjetas interactivas
    const tarjetasCreadas = [];

    mathIntegral.casos.forEach((element, y) => {
        if (y === 0) return;

        const mfe = new MathfieldElement();
        mfe.value = element;
        mfe.readOnly = false;
        mfe.mathVirtualKeyboardPolicy = "auto";

        const clonedFormulario = formulario.content.cloneNode(true);
        const tarjeta = clonedFormulario.querySelector(".step-card");
        const label = clonedFormulario.querySelector("#label");
        const formulaContainer = clonedFormulario.querySelector("#formula");
        const formulaGuia = clonedFormulario.querySelector("#formula_guia");
        const guiaTexto = clonedFormulario.querySelector("#guia");
        const btnValidar = clonedFormulario.querySelector(".btn-validar");

        if (label) label.textContent = `Paso ${y}`;
        if (formulaContainer) formulaContainer.appendChild(mfe);

        const guiaPaso = mathIntegral.guia?.[y] || {};
        if (guiaTexto) guiaTexto.textContent = guiaPaso.text || "";

        if (formulaGuia) {
            if (guiaPaso.formula) {
                formulaGuia.innerHTML = guiaPaso.formula;
                formulaGuia.hidden = false;
            } else {
                formulaGuia.innerHTML = "";
                formulaGuia.hidden = true;
            }
        }

        const estadoInicial = estado.aprobados.has(y)
            ? "approved"
            : (y === 1 && estado.aprobados.size === 0 ? "active" : "pending");
        aplicarEstadoTarjeta(tarjeta, estadoInicial);

        mfe.addEventListener("focusin", () => {
            if (window.mathVirtualKeyboard) {
                window.mathVirtualKeyboard.show();
            }
            if (tarjeta.classList.contains("is-pending")) {
                tarjetasCreadas.forEach((otra) => {
                    if (otra !== tarjeta && otra.classList.contains("is-active")) {
                        aplicarEstadoTarjeta(otra, "pending");
                    }
                });
                aplicarEstadoTarjeta(tarjeta, "active");
            }
        });

        const esUltimoPaso = y === totalCasos - 1;

        if (!guiaPaso.boton) {
            btnValidar.hidden = true;
        } else {
            btnValidar.addEventListener("click", () => {
                const textoLaTeX = mfe.value;
                const evaluacion = evaluar(textoLaTeX, mathIntegral);

                if (evaluacion.aprobado) {
                    estado.aprobados.add(y);
                    aplicarEstadoTarjeta(tarjeta, "approved", "Paso validado correctamente.");

                    // Activar automáticamente el siguiente paso pendiente
                    const siguientePendiente = tarjetasCreadas.find(
                        (t, idx) => idx + 1 > y && t.classList.contains("is-pending")
                    );
                    if (siguientePendiente) {
                        aplicarEstadoTarjeta(siguientePendiente, "active");
                    }
                } else {
                    estado.aprobados.delete(y);
                    aplicarEstadoTarjeta(
                        tarjeta,
                        "error",
                        "Revisa los campos de este paso e intenta validar nuevamente."
                    );
                }

                actualizarIndicadoresProgreso(nivel);

                if (esUltimoPaso) {
                    mostrarRespuesta(mathIntegral, textoLaTeX, evaluacion);
                }

                console.log("LaTeX enviado a evaluar:", textoLaTeX);
                console.log("Resultado evaluación:", evaluacion);
            });
        }

        tarjetasCreadas.push(tarjeta);
        casoEstudio.appendChild(clonedFormulario);
    });

    iniciarGrafica(mathIntegral, nivel);
    actualizarIndicadoresProgreso(nivel);
}

function configurarHeader() {
    const btnMenu = document.getElementById("sidebar-toggle-btn");
    const btnCloseSidebar = document.getElementById("sidebar-close-btn");
    const backdrop = document.getElementById("sidebar-backdrop");
    const menuDrawer = document.getElementById("menu-drawer");
    const badgeUsuario = document.getElementById("profile-toggle-btn");
    const userPopover = document.getElementById("user-popover");
    const btnReiniciar = document.getElementById("btn-reiniciar-nivel");
    const btnSiguienteNivel = document.getElementById("btn-siguiente-nivel");

    function setSidebar(abierto) {
        if (!menuDrawer) return;
        menuDrawer.hidden = !abierto;
        if (backdrop) backdrop.hidden = !abierto;
        if (btnMenu) {
            btnMenu.classList.toggle("is-active", abierto);
            btnMenu.setAttribute("aria-expanded", String(abierto));
            const iconClosed = btnMenu.querySelector(".icon-menu-closed");
            const iconOpen = btnMenu.querySelector(".icon-menu-open");
            if (iconClosed) iconClosed.hidden = abierto;
            if (iconOpen) iconOpen.hidden = !abierto;
        }
    }

    function setProfile(abierto) {
        if (!userPopover) return;
        userPopover.hidden = !abierto;
        if (badgeUsuario) {
            badgeUsuario.classList.toggle("is-open", abierto);
            badgeUsuario.setAttribute("aria-expanded", String(abierto));
        }
        if (abierto) {
            actualizarIndicadoresProgreso(nivelActual);
        }
    }

    btnMenu?.addEventListener("click", (e) => {
        e.stopPropagation();
        const abrir = menuDrawer?.hidden ?? true;
        setProfile(false);
        setSidebar(abrir);
    });

    btnCloseSidebar?.addEventListener("click", () => setSidebar(false));
    backdrop?.addEventListener("click", () => setSidebar(false));

    badgeUsuario?.addEventListener("click", (e) => {
        e.stopPropagation();
        const abrir = userPopover?.hidden ?? true;
        setSidebar(false);
        setProfile(abrir);
    });

    // Botones de nivel en cabecera (desktop y móvil)
    document.querySelectorAll("[data-nivel-btn]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const destino = Number(btn.dataset.nivelBtn) || 1;
            activarNivel(destino, false);
            setProfile(false);
        });
    });

    // Tarjetas de nivel en el sidebar
    document.querySelectorAll("[data-ir-nivel]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const destino = Number(btn.dataset.irNivel) || 1;
            activarNivel(destino, false);
            setSidebar(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    });

    btnReiniciar?.addEventListener("click", () => {
        activarNivel(nivelActual, true);
        setSidebar(false);
    });

    btnSiguienteNivel?.addEventListener("click", () => {
        if (nivelActual < 3) {
            activarNivel(nivelActual + 1, false);
        } else {
            activarNivel(nivelActual, true);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.addEventListener("click", (e) => {
        if (!e.target.closest("#user-popover") && !e.target.closest("#profile-toggle-btn")) {
            setProfile(false);
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            setSidebar(false);
            setProfile(false);
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    configurarHeader();
    activarNivel(1, false);
});
