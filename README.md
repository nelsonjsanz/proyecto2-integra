# Ejercicio 4 - Graficador Integrado (`proyecto2-integra`)

Aplicación web interactiva para la práctica guiada de integración definida en tres niveles (**Nivel 1**, **Nivel 2** y **Nivel 3**). Combina resolución paso a paso con campos matemáticos interactivos, validación de respuestas, seguimiento de avance y visualización gráfica dinámica con aproximación mediante rectángulos de Riemann.

## Características principales

- **Tres niveles de práctica:** Acordeón de niveles (`Nivel 1`, `Nivel 2` y `Nivel 3`) con carga dinámica de ejercicios y reinicio por nivel.
- **Resolución paso a paso:** Campos matemáticos construidos con **MathLive** (`MathfieldElement`), guías por paso y teclado virtual matemático.
- **Validación y control de revelación:** Retroalimentación visual al validar cada paso y visualización del resultado/área definitiva en la gráfica al llegar al paso final.
- **Gráfica interactiva:** Representación de la función y del intervalo con **JSXGraph**, incluyendo pista de rectángulos de Riemann y sombreado del área.
- **Navegación y seguimiento:** Menú rápido en la cabecera para cambiar de nivel o reiniciar el nivel activo, y panel de estado con el porcentaje de avance y pasos validados.

## Tecnologías y librerías

- **Frontend:** HTML5, CSS3 y JavaScript (ES Modules).
- **Cálculo y notación matemática:** MathLive y Compute Engine.
- **Visualización gráfica:** JSXGraph.
- **Recursos locales:** Librerías y fuentes servidas localmente desde `js/lib/`.

## Estructura del proyecto

```text
proyecto2-integra/
├── css/
│   └── styles.css
├── js/
│   ├── lib/
│   │   ├── jsxgraph.css
│   │   ├── jsxgraphcore.js
│   │   ├── mathlive.min.js
│   │   ├── compute-engine.js
│   │   └── fonts/
│   ├── modulos/
│   │   ├── funciones.js
│   │   ├── correccion.js
│   │   └── grafica.js
│   └── main.js
├── index.html
└── README.md