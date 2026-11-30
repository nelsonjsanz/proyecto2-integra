# Ejercicio 4 - Graficador Integrado (`proyecto2-integra`)

Aplicación web interactiva para la práctica guiada de integración definida en tres niveles (**Nivel 1**, **Nivel 2** y **Nivel 3**). Combina resolución paso a paso con campos matemáticos interactivos, validación simbólica de respuestas, seguimiento de avance y visualización gráfica dinámica con aproximación mediante rectángulos de Riemann.

## Características principales

- **Tres niveles de práctica:** Acordeón de niveles (`Nivel 1`, `Nivel 2` y `Nivel 3`) con carga dinámica de ejercicios y reinicio por nivel.
- **Resolución paso a paso:** Campos matemáticos construidos con **MathLive** (`MathfieldElement`), guías por paso y teclado virtual matemático.
- **Validación y control de revelación:** Evaluación de expresiones en `MathfieldElement` con extracción de *placeholders* (soportando llaves anidadas y notación de Euler), retroalimentación visual en cada paso y revelación del área/resultado final al llegar al último paso.
- **Gráfica interactiva:** Representación de la función y del intervalo con **JSXGraph**, incluyendo pista de rectángulos de Riemann y sombreado del área.
- **Navegación y seguimiento:** Menú rápido en la cabecera para cambiar de nivel o reiniciar el nivel activo, y panel de estado con el porcentaje de avance y los pasos validados.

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
│   │   ├── banco.js
│   │   ├── correccion.js
│   │   ├── funciones.js
│   │   ├── grafica.js
│   │   └── progreso.js
│   └── main.js
├── index.html
└── README.md
```

## Ejecución local

Al utilizar módulos ES (`<script type="module">`) y recursos locales, abre el proyecto mediante un servidor HTTP local (por ejemplo, la extensión *Live Server* en VS Code o `python -m http.server`) y accede desde el navegador a `index.html`.