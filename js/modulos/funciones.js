import { Banco } from "./banco.js";

export function ejercicioAleatorio(nivel) {
    const candidatos = Banco.filter(item => item.nivel == nivel);
    if (candidatos.length === 0) {
        console.warn(`No hay ejercicios en Banco para el nivel ${nivel}`);
        return Banco[0] ?? null;
    }
    const indice = Math.floor(Math.random() * candidatos.length);
    return candidatos[indice];
}

export function configurarTecladoVirtual() {
    if (!window.mathVirtualKeyboard) return;

    window.mathVirtualKeyboard.layouts = [
        {
            label: "Números",
            tooltip: "Números y operaciones",
            rows: [
                ["1", "2", "3", "4", "5", { latex: "\\leftarrow", command: ["performWithFeedback", "moveToPreviousChar"] }, { latex: "\\rightarrow", command: ["performWithFeedback", "moveToNextChar"] }],
                ["6", "7", "8", "9", "0", "\\frac{#@}{#?}", { latex: "\\backslash\\text{del}", command: ["performWithFeedback", "deleteBackward"] }],
                ["-", "+", "\\cdot", "/", ".", "(", ")"]
            ]
        },
        {
            label: "Variables y Potencias",
            tooltip: "Variables, exponentes e infinito",
            rows: [
                ["x", "x^2", "x^3", "x^{#?}", "#@^2", "#@^{#?}"],
                ["\\sin(x)", "\\cos(x)", "e^x", "\\pi", "\\infty", { latex: "\\backslash\\text{del}", command: ["performWithFeedback", "deleteBackward"] }]
            ]
        },
        {
            label: "Agrupaciones",
            tooltip: "Fracciones y paréntesis",
            rows: [
                ["(", ")", "[#?]", "\\frac{#@}{#?}", "\\sqrt{#0}"],
                ["0", "1", "2", "3", "4", "5", "\\infty"]
            ]
        }
    ];
}