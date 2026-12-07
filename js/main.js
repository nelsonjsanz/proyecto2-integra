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

function obtenerIdsPlaceholders(latex) {
    const matches = [...String(latex || "").matchAll(/\\placeholder\[([^\]]+)\]/g)];
    return matches.map((m) => m[1].trim());
}

/**
 * Extrae únicamente el texto fijo que está FUERA de \placeholder[id]{...},
 * conservando límites de integración, letras fijas, signos y comandos.
 */
function obtenerTextoFijoFueraDePlaceholders(latex) {
    const texto = String(latex || "");
    const etiqueta = "\\placeholder[";
    const partes = [];
    let pos = 0;

    while (pos < texto.length) {
        const inicio = texto.indexOf(etiqueta, pos);
        if (inicio === -1) {
            partes.push(texto.slice(pos));
            break;
        }

        partes.push(texto.slice(pos, inicio));

        const finId = texto.indexOf("]", inicio + etiqueta.length);
        if (finId === -1) {
            partes.push(texto.slice(inicio));
            break;
        }

        const llaveAbre = texto.indexOf("{", finId);
        if (llaveAbre === -1) {
            partes.push(texto.slice(inicio));
            break;
        }

        let profundidad = 0;
        let llaveCierra = -1;
        for (let i = llaveAbre; i < texto.length; i++) {
            if (texto[i] === "{") profundidad++;
            else if (texto[i] === "}") {
                profundidad--;
                if (profundidad === 0) {
                    llaveCierra = i;
                    break;
                }
            }
        }

        if (llaveCierra === -1) {
            partes.push(texto.slice(inicio));
            break;
        }

        pos = llaveCierra + 1;
    }

    return partes
        .join("")
        .replace(/\\left/g, "")
        .replace(/\\right/g, "")
        .replace(/\\mathrm\{([^}]+)\}/g, "$1")
        .replace(/\\mathit\{([^}]+)\}/g, "$1")
        .replace(/\s+/g, "");
}

function contarCaracteresFijos(textoFijo) {
    const mapa = new Map();
    for (const ch of textoFijo) {
        if (ch === "{" || ch === "}" || ch === "^" || ch === "_") continue;
        mapa.set(ch, (mapa.get(ch) || 0) + 1);
    }
    return mapa;
}

function protegerPlaceholders(mfe, latexOriginal) {
    const idsEsperados = obtenerIdsPlaceholders(latexOriginal);
    if (idsEsperados.length === 0) {
        mfe.readOnly = true;
        return;
    }

    mfe.readOnly = false;
    let ultimoLatexValido = mfe.value;
    const textoFijoInicial = obtenerTextoFijoFueraDePlaceholders(mfe.value);
    const conteoInicial = contarCaracteresFijos(textoFijoInicial);

    const esEdicionValida = (latexActual) => {
        const idsActuales = obtenerIdsPlaceholders(latexActual);
        const mismosIds =
            idsActuales.length === idsEsperados.length &&
            idsEsperados.every((id, idx) => idsActuales[idx] === id);

        if (!mismosIds) return false;

        const textoFijoActual = obtenerTextoFijoFueraDePlaceholders(latexActual);
        const conteoActual = contarCaracteresFijos(textoFijoActual);

        for (const [ch, cantInicial] of conteoInicial.entries()) {
            const cantActual = conteoActual.get(ch) || 0;
            if (cantActual < cantInicial) {
                return false;
            }
        }

        return true;
    };

    const revisar = () => {
        const actual = mfe.value;
        if (!esEdicionValida(actual)) {
            if (mfe.value !== ultimoLatexValido) {
                mfe.value = ultimoLatexValido;
            }
        } else {
            ultimoLatexValido = actual;
        }
    };

    mfe.addEventListener("input", revisar);
    mfe.addEventListener("change", revisar);
}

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

    const badgePasos = document.getElementById("badge-pasos-aprobados");
    if (badgePasos) {
        badgePasos.textContent = `Resolución paso a paso · ${estadoActivo.aprobados.size} / ${estadoActivo.total} aprobados`;
    }

    const popoverNivel = document.getElementById("popover-nivel");
    const popoverAvance = document.getElementById("popover-avance");
    const popoverBar = document.getElementById("popover-bar-fill");
    const popoverPasos = document.getElementById("popover-pasos");

    if (popoverNivel) popoverNivel.textContent = NOMBRES_NIVEL[nivel] || `Nivel ${nivel}`;
    if (popoverAvance) popoverAvance.textContent = `${porcentajeActivo}%`;
    if (popoverBar) popoverBar.style.width = `${porcentajeActivo}%`;
    if (popoverPasos) popoverPasos.textContent = `${estadoActivo.aprobados.size} / ${estadoActivo.total}`;

    const bannerCompletado = document.getElementById("nivel-completado-banner");
    const completionSub = document.getElementById("completion-sub");
    const btnSiguienteTexto = document.getElementById("btn-siguiente-texto");
    const completado = estadoActivo.total > 0 && estadoActivo.aprobados.size === estadoActivo.total;

    if (bannerCompletado) {
        bannerCompletado.hidden = !completado;
    }
    if (completado && window.mathVirtualKeyboard) {
        window.mathVirtualKeyboard.hide();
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
    casoEstudio.style.paddingBottom = "220px";
    enunciadoFormula.innerHTML = "";

    const totalCasos = mathIntegral.casos.length;
    const pasosValidables = (mathIntegral.guia || []).filter((item) => Boolean(item?.boton)).length;
    const estado = obtenerEstadoNivel(nivel, pasosValidables);

    const mfeEnunciado = new MathfieldElement();
    mfeEnunciado.value = mathIntegral.casos[0];
    mfeEnunciado.readOnly = true;
    enunciadoFormula.appendChild(mfeEnunciado);

    if (enunciadoDesc) {
        enunciadoDesc.textContent = mathIntegral.guia?.[0]?.text || "Evalúa la integral definida paso a paso.";
    }

    const tarjetasCreadas = [];

    mathIntegral.casos.forEach((element, y) => {
        if (y === 0) return;

        const mfe = new MathfieldElement();
        mfe.value = element;
        mfe.mathVirtualKeyboardPolicy = "auto";
        protegerPlaceholders(mfe, element);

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

                if (window.mathVirtualKeyboard) {
                    window.mathVirtualKeyboard.hide();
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

    document.querySelectorAll("[data-nivel-btn]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const destino = Number(btn.dataset.nivelBtn) || 1;
            activarNivel(destino, false);
            setProfile(false);
        });
    });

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