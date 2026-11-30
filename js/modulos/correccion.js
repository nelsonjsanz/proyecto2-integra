function extraerPlaceholders(latex) {
    const extraidos = [];
    const etiqueta = "\\placeholder[";
    let pos = 0;

    while (pos < latex.length) {
        const inicio = latex.indexOf(etiqueta, pos);
        if (inicio === -1) break;

        const finId = latex.indexOf("]", inicio + etiqueta.length);
        if (finId === -1) break;

        const idPlaceholder = latex.slice(inicio + etiqueta.length, finId).trim();
        const llaveAbre = latex.indexOf("{", finId);
        if (llaveAbre === -1) break;

        let nivelLlaves = 0;
        let llaveCierra = -1;

        for (let i = llaveAbre; i < latex.length; i++) {
            if (latex[i] === "{") {
                nivelLlaves++;
            } else if (latex[i] === "}") {
                nivelLlaves--;
                if (nivelLlaves === 0) {
                    llaveCierra = i;
                    break;
                }
            }
        }

        if (llaveCierra === -1) break;

        const valorUsuario = latex.slice(llaveAbre + 1, llaveCierra).trim();
        extraidos.push({ idPlaceholder, valorUsuario });
        pos = llaveCierra + 1;
    }

    return extraidos;
}

function normalizarLaTeX(expr) {
    return String(expr || "")
        .replace(/\\mathrm\{e\}/g, "e")
        .replace(/\\mathit\{e\}/g, "e")
        .replace(/\\left/g, "")
        .replace(/\\right/g, "")
        .replace(/\\cdot/g, "*")
        .trim();
}

function evaluar(textoLaTeXRespuestas, bancoRespuestas) {
    const ce = new ComputeEngine.ComputeEngine();
    const placeholders = extraerPlaceholders(textoLaTeXRespuestas);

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

        const usuarioLimpio = normalizarLaTeX(valorUsuario);
        const esperadoLimpio = normalizarLaTeX(entrada.valorCorrecto);

        try {
            const exprUsuario = ce.parse(usuarioLimpio);
            const exprCorrecta = ce.parse(esperadoLimpio);

            let coincide = false;

            if (usuarioLimpio === esperadoLimpio || exprUsuario.isEqual(exprCorrecta)) {
                coincide = true;
            } else {
                const diferencia = ce.box(["Subtract", exprUsuario, exprCorrecta]).evaluate();
                if (diferencia.isZero || diferencia.valueOf() === 0) {
                    coincide = true;
                }
            }

            entrada.estado = coincide;
            if (!coincide) {
                todoCorrecto = false;
            }

            bancoRespuestas.respuestas.push(`${idPlaceholder}:${valorUsuario}`);
        } catch (error) {
            console.error(`Error al parsear ${idPlaceholder}:`, error);
            entrada.estado = false;
            todoCorrecto = false;
        }
    }

    return {
        aprobado: todoCorrecto,
        bancoActualizado: bancoRespuestas
    };
}

export { evaluar };