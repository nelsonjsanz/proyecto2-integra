function extraerPlaceholders(latex) {
    const extraidos = [];
    const etiqueta = "\\placeholder[";
    const texto = String(latex || "");
    let pos = 0;

    while (pos < texto.length) {
        const inicio = texto.indexOf(etiqueta, pos);
        if (inicio === -1) break;

        const finId = texto.indexOf("]", inicio + etiqueta.length);
        if (finId === -1) break;

        const idPlaceholder = texto.slice(inicio + etiqueta.length, finId).trim();
        const llaveAbre = texto.indexOf("{", finId);
        if (llaveAbre === -1) break;

        let nivelLlaves = 0;
        let llaveCierra = -1;

        for (let i = llaveAbre; i < texto.length; i++) {
            if (texto[i] === "{") {
                nivelLlaves++;
            } else if (texto[i] === "}") {
                nivelLlaves--;
                if (nivelLlaves === 0) {
                    llaveCierra = i;
                    break;
                }
            }
        }

        if (llaveCierra === -1) break;

        const valorUsuario = texto.slice(llaveAbre + 1, llaveCierra).trim();
        extraidos.push({ idPlaceholder, valorUsuario });
        pos = llaveCierra + 1;
    }

    return extraidos;
}

function normalizarLaTeX(expr) {
    return String(expr || "")
        .replace(/\\mathrm\{([^}]+)\}/g, "$1")
        .replace(/\\mathit\{([^}]+)\}/g, "$1")
        .replace(/\\text\{([^}]+)\}/g, "$1")
        .replace(/\\left/g, "")
        .replace(/\\right/g, "")
        .replace(/\\cdot/g, "*")
        .replace(/\\times/g, "*")
        .replace(/\{([^{}]+)\}/g, "$1")
        .replace(/\s+/g, "")
        .trim();
}

function latexAJS(exprNorm, xVal = null) {
    let s = exprNorm
        .replace(/\\frac\s*([^{}]+)\s*([^{}]+)/g, "(($1)/($2))")
        .replace(/\\sqrt\s*([a-zA-Z0-9]+)/g, "Math.sqrt($1)")
        .replace(/\\sin/g, "Math.sin")
        .replace(/\\cos/g, "Math.cos")
        .replace(/\\tan/g, "Math.tan")
        .replace(/\\ln/g, "Math.log")
        .replace(/\\exp/g, "Math.exp")
        .replace(/\^/g, "**");

    // Multiplicación implícita básica: 2x -> 2*x, x( -> x*(, )( -> )*(
    s = s
        .replace(/(\d)([a-zA-Z(])/g, "$1*$2")
        .replace(/([x\)])(\d)/g, "$1*$2")
        .replace(/\)\(/g, ")*(");

    if (xVal !== null) {
        s = s.replace(/\bx\b/g, `(${xVal})`);
    }
    return s;
}

function evalJS(exprNorm, xVal = null) {
    try {
        const jsExpr = latexAJS(exprNorm, xVal);
        if (/[a-zA-Z_]/.test(jsExpr.replace(/Math\.(sin|cos|tan|log|exp|sqrt)/g, ""))) {
            return null;
        }
        const fn = new Function(`"use strict"; return (${jsExpr});`);
        const res = fn();
        return typeof res === "number" && Number.isFinite(res) ? res : null;
    } catch {
        return null;
    }
}

function compararExpresiones(ce, usuarioRaw, esperadoRaw) {
    const uNorm = normalizarLaTeX(usuarioRaw);
    const eNorm = normalizarLaTeX(esperadoRaw);

    if (!uNorm || !eNorm) return false;
    if (uNorm === eNorm) return true;

    // Intento con ComputeEngine
    try {
        if (ce) {
            const boxU = ce.parse(uNorm);
            const boxE = ce.parse(eNorm);
            if (boxU?.isEqual?.(boxE) === true) return true;
        }
    } catch {
        // Continuar al fallback numérico
    }

    // Constante sin x
    const uConst = evalJS(uNorm, null);
    const eConst = evalJS(eNorm, null);
    if (uConst !== null && eConst !== null) {
        return Math.abs(uConst - eConst) < 1e-6;
    }

    // Expresión con x evaluada en varios puntos
    const puntos = [-2, -0.5, 0.5, 1.5, 2, 3];
    let validos = 0;
    for (const x of puntos) {
        const vu = evalJS(uNorm, x);
        const ve = evalJS(eNorm, x);
        if (vu === null || ve === null) continue;
        validos++;
        if (Math.abs(vu - ve) > 1e-5) return false;
    }

    return validos >= 2;
}

function evaluar(textoLaTeXRespuestas, bancoRespuestas) {
    const ce =
        typeof ComputeEngine !== "undefined" && ComputeEngine.ComputeEngine
            ? new ComputeEngine.ComputeEngine()
            : null;

    const placeholders = extraerPlaceholders(textoLaTeXRespuestas);

    if (!Array.isArray(bancoRespuestas.respuestas)) {
        bancoRespuestas.respuestas = [];
    }

    if (placeholders.length === 0) {
        return {
            aprobado: true,
            bancoActualizado: bancoRespuestas
        };
    }

    let todoCorrecto = true;

    for (const { idPlaceholder, valorUsuario } of placeholders) {
        const entrada = bancoRespuestas.resultados?.[idPlaceholder];
        if (!entrada) continue;

        const coincide = compararExpresiones(ce, valorUsuario, entrada.valorCorrecto);
        entrada.estado = coincide;

        if (!coincide) {
            todoCorrecto = false;
        }

        bancoRespuestas.respuestas.push(`${idPlaceholder}:${valorUsuario}`);
    }

    return {
        aprobado: todoCorrecto,
        bancoActualizado: bancoRespuestas
    };
}

export { evaluar };