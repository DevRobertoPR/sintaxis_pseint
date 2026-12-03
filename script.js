/* =========================================================
   Guía 6: Lógica, algoritmos y sintaxis de PSeInt
   ---------------------------------------------------------
   Contenido de este archivo:
   1. Utilidades
   2. Estado y almacenamiento (localStorage)
   3. Resaltado de sintaxis y bloques de código con botón Copiar
   4. Datos de los ejercicios
   5. Datos de la evaluación final
   6. Navegación entre secciones
   7. Progreso (lectura y avance general)
   8. Ejercicios interactivos
   9. Evaluación final
   10. Demo de la variable (Tema 3)
   11. Inicio
   ========================================================= */
(function () {
  'use strict';

  /* =======================================================
     1. UTILIDADES
     ======================================================= */
  const $ = (selector, root) => (root || document).querySelector(selector);

  // Crea un elemento con clase y texto opcionales
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Escapa caracteres especiales de HTML
  function esc(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Texto con `código` en línea convertido a <code>
  function fmt(text) {
    return esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  /* =======================================================
     2. ESTADO Y ALMACENAMIENTO
     ======================================================= */
  const STORAGE_KEY = 'pseint_logica_v1';

  function defaultState() {
    return { topics: {}, exercises: {}, quiz: null, current: 0 };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* Si el navegador bloquea el almacenamiento, la guía sigue funcionando sin guardar. */
    }
  }

  /* =======================================================
     3. RESALTADO DE SINTAXIS Y BLOQUES DE CÓDIGO
     ======================================================= */
  // Cada regla: clase CSS + patrón (sin grupos de captura internos)
  const RULES = {
    psc: [
      { cls: 'comment', src: '\\/\\/[^\\n]*' },
      { cls: 'string', src: '"[^"\\n]*"|\'[^\'\\n]*\'' },
      { cls: 'keyword', src: '\\b(?:Proceso|FinProceso|SubProceso|FinSubProceso|Funcion|FinFuncion|Sino|MOD|Algoritmo|FinAlgoritmo|Definir|Como|Escribir|Leer|Si|Entonces|SiNo|FinSi|Segun|Hacer|De Otro Modo|FinSegun|Mientras|FinMientras|Repetir|Hasta Que|Hasta|Para|Con Paso|FinPara|Y|O|No|NO)\\b' },
      { cls: 'type', src: '\\b(?:Entero|Real|Caracter|Cadena|Logico)\\b' },
      { cls: 'lit', src: '\\b(?:Verdadero|Falso)\\b' },
      { cls: 'number', src: '\\b\\d+(?:\\.\\d+)?\\b' },
      { cls: 'op', src: '<-|<>|<=|>=|[=<>]|[+\\-*\\/%^]' }
    ],
    py: [
      { cls: 'comment', src: '#[^\\n]*' },
      { cls: 'string', src: '"[^"\\n]*"|\'[^\'\\n]*\'' },
      { cls: 'keyword', src: '\\b(?:if|elif|else|while|for|in|match|case|break|and|or|not|class|def|None|return|global|import|with|as|del)\\b' },
      { cls: 'lit', src: '\\b(?:True|False)\\b' },
      { cls: 'func', src: '\\b(?:print|input|range|int|float|str|bool|len|type|id|abs|round|pow|max|min|sum|sorted|reversed|enumerate|isinstance|help|open)\\b' },
      { cls: 'number', src: '\\b\\d+(?:\\.\\d+)?\\b' },
      { cls: 'op', src: '==|!=|<=|>=|\\*\\*|[+\\-*\\/%=<>]' }
    ]
  };

  // Un solo patrón por lenguaje (PSeInt no distingue mayúsculas; Python sí)
  const REGEXES = {};
  Object.keys(RULES).forEach(function (lang) {
    const source = RULES[lang].map(function (r) { return '(' + r.src + ')'; }).join('|');
    REGEXES[lang] = { source: source, flags: lang === 'psc' ? 'gi' : 'g' };
  });

  // Devuelve el código ya resaltado (HTML seguro)
  function highlight(code, lang) {
    if (!REGEXES[lang]) return esc(code);
    const rules = RULES[lang];
    const re = new RegExp(REGEXES[lang].source, REGEXES[lang].flags);
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(code)) !== null) {
      out += esc(code.slice(last, m.index));
      let cls = null;
      for (let g = 1; g <= rules.length; g++) {
        if (m[g] !== undefined) { cls = rules[g - 1].cls; break; }
      }
      out += '<span class="tok-' + cls + '">' + esc(m[0]) + '</span>';
      last = re.lastIndex;
      if (m[0].length === 0) re.lastIndex++;
    }
    return out + esc(code.slice(last));
  }

  const LANG_LABELS = { psc: 'PSeInt', py: 'Python', out: 'Resultado' };

  // Copia texto al portapapeles (con alternativa para navegadores antiguos)
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy') ? resolve() : reject();
      } catch (e) {
        reject(e);
      } finally {
        document.body.removeChild(area);
      }
    });
  }

  // Construye un bloque de código completo: encabezado, botón Copiar y código resaltado
  function buildCodeBlock(lang, code) {
    const wrap = el('div', 'code-block code-' + lang);
    const head = el('div', 'code-head');
    head.appendChild(el('span', '', LANG_LABELS[lang] || lang));

    if (lang !== 'out') {
      const btn = el('button', 'copy-btn', 'Copiar');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Copiar código ' + LANG_LABELS[lang]);
      btn.addEventListener('click', function () {
        copyText(code).then(function () {
          btn.textContent = '¡Copiado!';
        }).catch(function () {
          btn.textContent = 'No se pudo copiar';
        }).then(function () {
          setTimeout(function () { btn.textContent = 'Copiar'; }, 1600);
        });
      });
      head.appendChild(btn);
    }

    const pre = el('pre');
    const codeEl = el('code');
    codeEl.innerHTML = lang === 'out' ? esc(code) : highlight(code, lang);
    pre.appendChild(codeEl);
    wrap.appendChild(head);
    wrap.appendChild(pre);
    return wrap;
  }

  // Convierte todos los <pre data-code="..."> del HTML en bloques de código
  function enhanceStaticCode() {
    document.querySelectorAll('pre[data-code]').forEach(function (pre) {
      const lang = pre.getAttribute('data-code');
      const code = pre.textContent.replace(/^\n+|\s+$/g, '');
      pre.replaceWith(buildCodeBlock(lang, code));
    });
  }

  /* =======================================================
     4. DATOS DE LOS EJERCICIOS
     Cada solución es una lista de bloques:
       ['p', texto]  párrafo     ['ul', [..]]  lista
       ['psc', código]  ['py', código]  ['out', salida]
     ======================================================= */
  const LEVELS = [
    { n: 1, title: 'Nivel 1: Comprensión', desc: 'Identifica conceptos, símbolos y tipos de datos.' },
    { n: 2, title: 'Nivel 2: Aplicación', desc: 'Interpreta pseudocódigo con operaciones, condicionales y ciclos.' },
    { n: 3, title: 'Nivel 3: Integración', desc: 'Lee diagramas y algoritmos completos y predice su resultado.' }
  ];
  const STEPS = ['Lee el enunciado y el código de ejemplo.', 'Piensa el resultado antes de mirar las opciones.', 'Elige una opción y pulsa Comprobar respuesta. Si te atoras, usa la pista.'];
  // [nivel, título, enunciado, opciones, índice correcto, explicación, pista, código (opcional)]
  const RAW = [
    [1, 'Identifica el concepto', 'Un conjunto de pasos ordenados, precisos y finitos que permiten resolver un problema se llama...', ['Lenguaje de programación', 'Algoritmo', 'Variable', 'Programa'], 1, 'Esa es la definición de algoritmo. Un lenguaje es la herramienta para escribirlo y un programa es el resultado ya escrito en un lenguaje.', 'Piensa en una receta de cocina.'],
    [1, 'Símbolo de decisión', '¿Qué símbolo del diagrama de flujo representa una decisión?', ['Óvalo', 'Rectángulo', 'Rombo', 'Paralelogramo'], 2, 'El rombo evalúa una condición y tiene dos salidas: verdadero y falso.', 'Es el símbolo que tiene salidas Sí y No.'],
    [1, 'Partes de una variable', 'En este código, ¿qué es `Entero`?', ['El nombre de la variable', 'El tipo de dato', 'El valor almacenado', 'Una instrucción de entrada'], 1, '`edad` es el nombre, `Entero` es el tipo de dato y `25` es el valor almacenado.', 'Aparece después de la palabra Como.', 'Definir edad Como Entero;\nedad <- 25;'],
    [1, 'Estructuras de control', 'Las instrucciones que se ejecutan una después de otra, en el orden en que fueron escritas, forman una estructura...', ['Condicional', 'Repetitiva', 'Secuencial', 'Cíclica'], 2, 'Las estructuras secuenciales siguen el orden de escritura; las condicionales deciden y las repetitivas repiten.', 'No hay decisiones ni repeticiones.'],
    [1, 'Tipo de dato adecuado', '¿Qué tipo de dato conviene para guardar el precio 15.50?', ['Entero', 'Real', 'Cadena', 'Logico'], 1, 'Tiene parte decimal, así que corresponde al tipo Real.', 'Fíjate si el número tiene decimales.'],
    [2, 'Asignación y operaciones', '¿Qué muestra el algoritmo?', ['20', '25', '30', '15'], 2, 'Se calcula (10 + 5) * 2: los paréntesis hacen que la suma vaya primero, 15 * 2 = 30.', 'Resuelve primero lo que está entre paréntesis.', 'num1 <- 10;\nnum2 <- 5;\nresultado <- (num1 + num2) * 2;\nEscribir resultado;'],
    [2, 'MOD y potencia', '¿Cuál es el resultado de `10 MOD 3 + 2 ^ 3`?', ['5', '9', '11', '13'], 1, '10 MOD 3 = 1 (residuo) y 2 ^ 3 = 8; la potencia y el residuo se resuelven antes de sumar: 1 + 8 = 9.', 'MOD es el residuo y ^ es la potencia.'],
    [2, 'Interpreta Si / Sino Si', '¿Qué muestra el algoritmo?', ['Excelente', 'Aprobado', 'Reprobado', 'No muestra nada'], 1, '85 no es >= 90, pero sí es >= 70: se muestra «Aprobado» y ya no se revisa lo demás.', 'Solo se ejecuta el primer bloque cuya condición es verdadera.', 'calificacion <- 85;\n\nSi calificacion >= 90 Entonces\n    Escribir "Excelente";\nSino Si calificacion >= 70 Entonces\n    Escribir "Aprobado";\nSino\n    Escribir "Reprobado";\nFinSi'],
    [2, 'Operadores lógicos', '¿Qué muestra el algoritmo?', ['Cumple con el rango', 'No cumple', 'Nada', 'Un error'], 1, 'Con edad 65, `edad >= 18` es verdadero pero `edad <= 60` es falso; con Y basta una falsa para que todo sea falso, así que entra al Sino.', 'Y exige que ambas condiciones sean verdaderas.', 'edad <- 65;\n\nSi edad >= 18 Y edad <= 60 Entonces\n    Escribir "Cumple con el rango";\nSino\n    Escribir "No cumple";\nFinSi'],
    [2, 'Ciclo Para', '¿Qué números muestra el algoritmo?', ['2, 4, 6', '2, 4, 6, 8', '4, 6, 8', '2, 4, 6, 8, 10'], 1, 'En PSeInt el valor final de Hasta sí se incluye: 2, 4, 6 y 8.', 'Recuerda si Hasta incluye el valor final.', 'Para i <- 2 Hasta 8 Con Paso 2 Hacer\n    Escribir i;\nFinPara'],
    [3, 'Lectura de un diagrama', 'Un diagrama lee un número, evalúa si es mayor o igual a cero y muestra «Positivo o cero» (si se cumple) o «Negativo» (si no). Si la entrada es -3, ¿qué muestra?', ['Positivo o cero', 'Negativo', 'No muestra nada', 'Un error'], 1, '-3 >= 0 es falso: se sigue la salida No del rombo y se muestra «Negativo».', 'Evalúa la condición con -3 y sigue la flecha correspondiente.'],
    [3, 'Mientras con condición falsa', '¿Qué muestra el algoritmo?', ['10', '10 11 12', 'Nada: la condición es falsa desde el inicio', 'Un ciclo infinito'], 2, 'Mientras evalúa antes de ejecutar: 10 <= 5 es falso, así que el bloque no se ejecuta.', 'Mientras revisa la condición antes de la primera vuelta.', 'contador <- 10;\n\nMientras contador <= 5 Hacer\n    Escribir contador;\n    contador <- contador + 1;\nFinMientras'],
    [3, 'Repetir se ejecuta al menos una vez', '¿Cuántas veces se escribe «Intento»?', ['0 veces', '1 vez', '2 veces', 'Infinitas veces'], 1, 'Repetir ejecuta primero el bloque y después revisa: numero vale 1 y 1 > 0 es verdadero, así que termina tras una vez.', 'La condición de Hasta Que se revisa al final.', 'numero <- 0;\n\nRepetir\n    Escribir "Intento";\n    numero <- numero + 1;\nHasta Que numero > 0'],
    [3, 'Ciclo con acumulador', '¿Qué muestra el algoritmo?', ['4', '6', '10', '24'], 2, 'suma acumula 1 + 2 + 3 + 4 = 10 (el Para incluye el 4).', 'Escribe cuánto vale suma después de cada vuelta.', 'suma <- 0;\n\nPara i <- 1 Hasta 4 Hacer\n    suma <- suma + i;\nFinPara\n\nEscribir suma;'],
    [3, 'Algoritmo completo: votar', 'Si el usuario ingresa 18, ¿qué muestra el algoritmo?', ['Puede votar', 'No puede votar', 'No muestra nada', 'Un error'], 0, '18 >= 18 es verdadero (el >= incluye la igualdad), así que muestra «Puede votar».', 'El operador >= incluye el caso de igualdad.', 'Proceso Votar\n    Definir edad Como Entero;\n\n    Escribir "Ingresa tu edad:";\n    Leer edad;\n\n    Si edad >= 18 Entonces\n        Escribir "Puede votar";\n    Sino\n        Escribir "No puede votar";\n    FinSi\nFinProceso'],
    [1, 'Partes de una función', 'En el encabezado de la función, ¿qué indica `resultado <-`?', ['El nombre de la función', 'La variable cuyo valor será devuelto', 'Un parámetro', 'El tipo de dato'], 1, '`resultado` es la variable de retorno: el valor que tenga al terminar la función es el que se devuelve. El nombre es Sumar y los parámetros son a y b.', 'Es la variable que recibe el resultado a la izquierda de la flecha.', 'Funcion resultado <- Sumar(a, b)\n    resultado <- a + b;\nFinFuncion'],
    [2, 'Llamar una función', '¿Qué muestra el algoritmo?', ['4', '8', 'Doble', 'No muestra nada'], 1, 'Doble(4) envía 4 al parámetro n, calcula 4 * 2 = 8 y lo devuelve; total guarda 8 y Escribir lo muestra.', 'Calcula lo que devuelve Doble(4) y luego mira qué se escribe.', 'Funcion r <- Doble(n)\n    r <- n * 2;\nFinFuncion\n\nProceso Principal\n    total <- Doble(4);\n    Escribir total;\nFinProceso'],
    [3, 'Función con una condición', '¿Qué muestra el algoritmo?', ['Aprobado', 'Reprobado', '85', 'No muestra nada'], 0, 'Clasificar(85) evalúa 85 >= 70, que es verdadero, así que la variable de retorno vale «Aprobado» y eso es lo que se escribe.', 'Sigue la condición dentro de la función con el valor 85.', 'Funcion r <- Clasificar(cal)\n    Si cal >= 70 Entonces\n        r <- "Aprobado";\n    Sino\n        r <- "Reprobado";\n    FinSi\nFinFuncion\n\nProceso Principal\n    Escribir Clasificar(85);\nFinProceso']
  ];
  const EXERCISES = RAW.map(function (r, i) {
    return { id: i + 1, level: r[0], title: r[1], desc: r[2], options: r[3], answer: r[4], why: r[5], hint: r[6], code: r[7] };
  });

  /* =======================================================
     5. DATOS DE LA EVALUACIÓN FINAL
     topic = tema que se recomienda repasar si se falla
     ======================================================= */
  const QUIZ = [
    { topic: 'Lógica', q: '¿Qué es la lógica en programación?', options: ['Un lenguaje de programación', 'La capacidad de analizar un problema y encontrar una solución mediante pasos ordenados y razonados', 'Un tipo de variable', 'Un programa terminado'], answer: 1, why: 'La lógica permite decidir qué pasos debe seguir un programa.' },
    { topic: 'Algoritmo', q: 'Un algoritmo debe ser...', options: ['Ordenado, preciso y finito', 'Largo y complejo', 'Escrito en Python', 'Infinito'], answer: 0, why: 'Sus pasos son ordenados, precisos y terminan en algún momento.' },
    { topic: 'Pseudocódigo', q: '¿Qué es el pseudocódigo?', options: ['Un error de programación', 'Una representación de un algoritmo con instrucciones sencillas, sin depender de un lenguaje específico', 'Un lenguaje que solo entiende PSeInt', 'Un tipo de dato'], answer: 1, why: 'Se parece a un lenguaje de programación pero no depende de ninguno.' },
    { topic: 'Diagramas de flujo', q: '¿Qué representa un rectángulo en un diagrama de flujo?', options: ['Inicio o fin', 'Un proceso (cálculos o asignaciones)', 'Una decisión', 'Entrada o salida'], answer: 1, why: 'El rectángulo es el símbolo de proceso.' },
    { topic: 'Diagramas de flujo', q: '¿Qué símbolo permite leer o mostrar información?', options: ['Óvalo', 'Rombo', 'Paralelogramo', 'Flecha'], answer: 2, why: 'El paralelogramo representa entrada y salida.' },
    { topic: 'Lenguaje, programación y programa', q: '¿Cuál de estos es un lenguaje de programación?', options: ['PSeInt como pseudocódigo', 'Python', 'Un diagrama de flujo', 'Un algoritmo'], answer: 1, why: 'Python es un lenguaje formal que una computadora puede ejecutar.' },
    { topic: 'Variables', q: '¿Qué es una variable?', options: ['Un espacio con nombre que almacena información durante la ejecución', 'Una instrucción que repite pasos', 'Un símbolo del diagrama', 'Un tipo de ciclo'], answer: 0, why: 'La variable guarda un dato que puede cambiar mientras corre el programa.' },
    { topic: 'Estructuras de control', q: 'Las estructuras repetitivas sirven para...', options: ['Tomar decisiones', 'Ejecutar varias veces un conjunto de instrucciones', 'Declarar variables', 'Mostrar mensajes'], answer: 1, why: 'También se llaman ciclos.' },
    { topic: 'Estructura de un algoritmo en PSeInt', q: '¿Qué palabra indica el inicio de un algoritmo en PSeInt?', options: ['`Inicio`', '`Proceso`', '`Definir`', '`Escribir`'], answer: 1, why: 'Proceso inicia y FinProceso termina el algoritmo.' },
    { topic: 'Declaración de variables', q: '¿Qué instrucción declara una variable entera llamada edad?', options: ['`edad <- Entero;`', '`Definir edad Como Entero;`', '`Entero edad;`', '`Leer edad;`'], answer: 1, why: 'La sintaxis es Definir nombre Como Tipo.' },
    { topic: 'Declaración de variables', q: '¿Qué tipo de dato conviene para guardar «Carlos»?', options: ['Entero', 'Real', 'Cadena', 'Logico'], answer: 2, why: 'El texto se guarda en una variable de tipo Cadena.' },
    { topic: 'Entrada y salida', q: '¿Para qué sirve `Leer`?', options: ['Para mostrar un mensaje', 'Para solicitar información al usuario y guardarla en una variable', 'Para terminar el algoritmo', 'Para repetir instrucciones'], answer: 1, why: 'Escribir muestra; Leer solicita y guarda.' },
    { topic: 'Asignación', q: '¿Qué operador se usa para asignar un valor en PSeInt?', options: ['`=`', '`<-`', '`==`', '`:`'], answer: 1, why: 'La flecha <- asigna; el signo = se usa para comparar.' },
    { topic: 'Operadores aritméticos', q: '¿Cuál es el resultado de `10 MOD 3`?', options: ['3', '1', '0', '3.33'], answer: 1, why: 'MOD devuelve el residuo: 3 x 3 = 9 y sobra 1.' },
    { topic: 'Estructuras condicionales', q: '¿Qué operador significa «diferente de» en PSeInt?', options: ['`!=`', '`<>`', '`=/=`', '`NO`'], answer: 1, why: 'En PSeInt se escribe <>.' },
    { topic: 'Estructuras condicionales', q: '¿Qué operador lógico exige que ambas condiciones sean verdaderas?', options: ['`Y`', '`O`', '`NO`', '`<>`'], answer: 0, why: 'Y es verdadero solo cuando las dos condiciones lo son.' },
    { topic: 'Ciclo Para', q: 'Si en un ciclo Para no se indica `Con Paso`, ¿cuál es el incremento?', options: ['0', '1', '2', 'Da error'], answer: 1, why: 'Por defecto PSeInt incrementa de 1 en 1.' },
    { topic: 'Ciclos Mientras y Repetir', q: '¿Qué ciclo ejecuta sus instrucciones al menos una vez?', options: ['Mientras', 'Para', 'Repetir / Hasta Que', 'Ninguno'], answer: 2, why: 'Repetir revisa la condición al final, después de ejecutar el bloque.' },
    { topic: 'Ciclos Mientras y Repetir', q: 'Si la condición de un ciclo Mientras es falsa desde el inicio, ¿cuántas veces se ejecuta?', options: ['Una vez', '0 veces', 'Infinitas veces', 'Una vez y luego termina'], answer: 1, why: 'Mientras evalúa antes de ejecutar.' },
    { topic: 'Lectura de diagramas de flujo', q: 'Al encontrar un rombo en un diagrama, ¿qué debes hacer?', options: ['Ignorarlo', 'Identificar la condición y seguir el camino de verdadero o falso', 'Terminar el algoritmo', 'Reiniciar el diagrama'], answer: 1, why: 'El rombo es una decisión con dos salidas.' },
    { topic: 'Funciones y subprocesos', q: 'En `Funcion total <- SumaHasta(n)`, ¿qué es `total`?', options: ['Un parámetro', 'La variable de retorno que guarda el valor devuelto', 'El nombre del algoritmo', 'Una palabra reservada'], answer: 1, why: 'El valor de total al terminar la función es el que se devuelve a quien la llamó.' },
    { topic: 'Funciones y subprocesos', q: 'Definir una función en PSeInt...', options: ['La ejecuta automáticamente', 'No la ejecuta: solo se ejecuta cuando se la llama', 'Hace que termine el algoritmo', 'Declara una variable'], answer: 1, why: 'La ejecución empieza en Proceso y la función corre solo cuando se la llama.' }
  ];

  /* =======================================================
     6. NAVEGACIÓN ENTRE SECCIONES
     ======================================================= */
  const sections = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  const sidebar = $('#sidebar');
  const overlay = $('#overlay');
  const menuBtn = $('#menuBtn');
  const navList = $('#navList');
  const prevBtn = $('#prevBtn');
  const nextBtn = $('#nextBtn');
  const doneBtn = $('#doneBtn');
  const pagerInfo = $('#pagerInfo');
  const pagerMid = $('.pager-mid');
  const topbarTitle = $('#topbarTitle');

  const TOPIC_COUNT = sections.filter(function (s) { return s.dataset.kind === 'topic'; }).length;
  let navButtons = [];

  function sectionLabel(i) {
    const sec = sections[i];
    if (sec.dataset.kind === 'topic') return String(i + 1);
    return sec.dataset.kind === 'exercises' ? '✎' : '★';
  }

  function buildNav() {
    navList.innerHTML = '';
    navButtons = [];
    sections.forEach(function (sec, i) {
      if (i === 0) navList.appendChild(el('li', 'nav-divider', 'Módulos'));
      if (sec.dataset.kind === 'exercises') navList.appendChild(el('li', 'nav-divider', 'Práctica'));
      const li = el('li');
      const btn = el('button', 'nav-item');
      btn.type = 'button';
      btn.appendChild(el('span', 'nav-num', sectionLabel(i)));
      btn.appendChild(el('span', 'nav-text', sec.dataset.nav));
      btn.addEventListener('click', function () { showSection(i); });
      li.appendChild(btn);
      navList.appendChild(li);
      navButtons.push(btn);
    });
  }

  // ¿La sección i está completada?
  function isSectionDone(i) {
    const sec = sections[i];
    if (sec.dataset.kind === 'topic') return !!state.topics[sec.id];
    if (sec.dataset.kind === 'exercises') return exercisesDoneCount() === EXERCISES.length;
    return !!state.quiz;
  }

  function showSection(index, options) {
    options = options || {};
    if (index < 0 || index >= sections.length) return;
    state.current = index;
    saveState();

    sections.forEach(function (sec, k) { sec.classList.toggle('active', k === index); });

    const sec = sections[index];
    topbarTitle.textContent = sec.dataset.kind === 'topic'
      ? 'Módulo ' + (index + 1) + ' · ' + sec.dataset.nav
      : sec.dataset.nav;

    closeMenu();
    updatePager();
    updateNav();

    if (!options.noHash) {
      try { history.replaceState(null, '', '#' + sec.id); } catch (e) { /* ignorar */ }
    }
    if (!options.noScroll) window.scrollTo(0, 0);
    updateScrollBar();
  }

  function updateNav() {
    navButtons.forEach(function (btn, i) {
      const active = i === state.current;
      const done = isSectionDone(i);
      btn.classList.toggle('active', active);
      btn.classList.toggle('done', done);
      btn.querySelector('.nav-num').textContent = done ? '✓' : sectionLabel(i);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  // Botones inferiores: anterior, completar y siguiente
  function updatePager() {
    const i = state.current;
    const sec = sections[i];
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === sections.length - 1;
    nextBtn.textContent = i === sections.length - 2 ? 'Ir a la evaluación →' : 'Siguiente →';

    if (sec.dataset.kind === 'topic') {
      const done = !!state.topics[sec.id];
      doneBtn.hidden = false;
      doneBtn.classList.toggle('is-done', done);
      doneBtn.textContent = done ? '✓ Tema completado (clic para desmarcar)' : 'Marcar tema como completado';
      pagerInfo.textContent = 'Sección ' + (i + 1) + ' de ' + sections.length;
    } else {
      doneBtn.hidden = true;
      if (sec.dataset.kind === 'exercises') {
        pagerInfo.textContent = exercisesDoneCount() + ' de ' + EXERCISES.length + ' ejercicios completados';
      } else {
        pagerInfo.textContent = state.quiz
          ? 'Última calificación: ' + state.quiz.last + ' de ' + state.quiz.total
          : 'Aún no has resuelto la evaluación';
      }
    }
  }

  /* ----- Menú en móviles ----- */
  function openMenu() {
    sidebar.classList.add('open');
    overlay.classList.add('show');
    menuBtn.setAttribute('aria-expanded', 'true');
  }
  function closeMenu() {
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
    menuBtn.setAttribute('aria-expanded', 'false');
  }

  prevBtn.addEventListener('click', function () { showSection(state.current - 1); });
  nextBtn.addEventListener('click', function () { showSection(state.current + 1); });
  menuBtn.addEventListener('click', function () {
    sidebar.classList.contains('open') ? closeMenu() : openMenu();
  });
  overlay.addEventListener('click', closeMenu);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  doneBtn.addEventListener('click', function () {
    const sec = sections[state.current];
    if (sec.dataset.kind !== 'topic') return;
    state.topics[sec.id] = !state.topics[sec.id];
    saveState();
    updateProgress();
    updatePager();
  });

  // Enlaces internos (por ejemplo, los subtemas 6.1 a 6.4) y botones atrás / adelante del navegador
  function goToHash(hash, scrollToTarget) {
    const id = decodeURIComponent((hash || '').replace('#', ''));
    if (!id) return false;
    const target = document.getElementById(id);
    if (!target) return false;
    const panel = target.closest('.panel');
    if (!panel) return false;
    const index = sections.indexOf(panel);
    const changed = index !== state.current;
    if (changed) showSection(index, { noScroll: true, noHash: true });
    if (scrollToTarget && target !== panel) target.scrollIntoView();
    else if (changed) window.scrollTo(0, 0);
    return true;
  }
  window.addEventListener('hashchange', function () { goToHash(location.hash, true); });

  /* =======================================================
     7. PROGRESO
     ======================================================= */
  const scrollBar = $('#scrollBar');

  // Progreso de lectura de la sección actual
  function updateScrollBar() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 100;
    scrollBar.style.width = pct + '%';
  }
  window.addEventListener('scroll', updateScrollBar, { passive: true });
  window.addEventListener('resize', updateScrollBar);

  function topicsDoneCount() {
    return sections.filter(function (s) { return s.dataset.kind === 'topic' && state.topics[s.id]; }).length;
  }
  function exercisesDoneCount() {
    return EXERCISES.filter(function (ex) { return state.exercises[ex.id] && state.exercises[ex.id].done; }).length;
  }

  // Avance general: temas + ejercicios + evaluación
  function updateProgress() {
    const total = TOPIC_COUNT + EXERCISES.length + 1;
    const done = topicsDoneCount() + exercisesDoneCount() + (state.quiz ? 1 : 0);
    const pct = Math.round((done / total) * 100);

    $('#sideMeterFill').style.width = pct + '%';
    $('#topMeterFill').style.width = pct + '%';
    $('#sideProgressText').textContent = pct + '%';
    $('#topProgressText').textContent = pct + '%';
    $('#sideMeter').setAttribute('aria-valuenow', String(pct));
    $('#sideDetail').textContent =
      'Módulos: ' + topicsDoneCount() + '/' + TOPIC_COUNT +
      ' · Ejercicios: ' + exercisesDoneCount() + '/' + EXERCISES.length +
      ' · Evaluación: ' + (state.quiz ? 'hecha' : 'pendiente');

    $('#exerciseSummary').textContent =
      'Has completado ' + exercisesDoneCount() + ' de ' + EXERCISES.length + ' ejercicios.';
    updateNav();
  }

  /* =======================================================
     8. EJERCICIOS INTERACTIVOS
     ======================================================= */
  // Dibuja el contenido de una solución
  function renderSolution(container, blocks) {
    container.appendChild(el('h4', '', 'Solución'));
    blocks.forEach(function (block) {
      const kind = block[0];
      const content = block[1];
      if (kind === 'p') {
        const p = el('p');
        p.innerHTML = fmt(content);
        container.appendChild(p);
      } else if (kind === 'ul') {
        const ul = el('ul');
        content.forEach(function (item) {
          const li = el('li');
          li.innerHTML = fmt(item);
          ul.appendChild(li);
        });
        container.appendChild(ul);
      } else {
        container.appendChild(buildCodeBlock(kind, content));
      }
    });
  }

  function renderExercises() {
    const list = $('#exerciseList');
    list.innerHTML = '';

    LEVELS.forEach(function (level) {
      list.appendChild(el('h2', 'level-title', level.title));
      list.appendChild(el('p', 'muted', level.desc));

      EXERCISES.filter(function (ex) { return ex.level === level.n; }).forEach(function (ex) {
        const saved = state.exercises[ex.id] || {};
        const card = el('article', 'card exercise');
        card.id = 'ex-' + ex.id;

        // Encabezado: número, título y estado
        const head = el('div', 'ex-head');
        head.appendChild(el('span', 'ex-num', 'Ejercicio ' + ex.id));
        head.appendChild(el('h3', '', ex.title));
        const status = el('span', 'ex-status');
        head.appendChild(status);
        card.appendChild(head);

        // Descripción e instrucciones
        const desc = el('p');
        desc.innerHTML = fmt(ex.desc);
        card.appendChild(desc);
        const ol = el('ol', 'ex-steps');
        STEPS.forEach(function (s) { ol.appendChild(el('li', '', s)); });
        card.appendChild(ol);

        if (ex.code) card.appendChild(buildCodeBlock('psc', ex.code));

        // Opciones de respuesta
        const box = el('div', 'ex-options');
        const fb = el('p', 'q-expl');
        fb.hidden = true;
        fb.setAttribute('role', 'status');
        const clearMarks = function () {
          Array.prototype.forEach.call(box.children, function (o) { o.classList.remove('correct', 'wrong'); });
          fb.hidden = true;
        };
        ex.options.forEach(function (text, oi) {
          const opt = el('label', 'opt');
          const input = el('input');
          input.type = 'radio';
          input.name = 'ex' + ex.id;
          input.checked = saved.pick === oi;
          input.addEventListener('change', function () {
            state.exercises[ex.id] = Object.assign({}, state.exercises[ex.id], { pick: oi });
            saveState();
            clearMarks();
          });
          const span = el('span');
          span.innerHTML = fmt(text);
          opt.appendChild(input);
          opt.appendChild(span);
          box.appendChild(opt);
        });
        card.appendChild(box);
        card.appendChild(fb);
        const hintBox = el('p', 'q-expl');
        hintBox.hidden = true;
        hintBox.innerHTML = '<strong>Pista:</strong> ' + fmt(ex.hint);
        card.appendChild(hintBox);

        // Solución oculta
        const solution = el('div', 'ex-solution');
        solution.hidden = true;
        renderSolution(solution, [['p', 'Respuesta correcta: ' + ex.options[ex.answer]], ['p', ex.why]]);

        // Botones
        const actions = el('div', 'ex-actions');
        const checkBtn = el('button', 'btn btn-primary', 'Comprobar respuesta');
        checkBtn.type = 'button';
        const solBtn = el('button', 'btn', 'Ver solución');
        solBtn.type = 'button';
        solBtn.setAttribute('aria-expanded', 'false');
        solBtn.addEventListener('click', function () {
          solution.hidden = !solution.hidden;
          solBtn.textContent = solution.hidden ? 'Ver solución' : 'Ocultar solución';
          solBtn.setAttribute('aria-expanded', String(!solution.hidden));
        });

        const doneButton = el('button', 'btn btn-done');
        doneButton.type = 'button';
        const refresh = function () {
          const done = !!(state.exercises[ex.id] && state.exercises[ex.id].done);
          card.classList.toggle('done', done);
          doneButton.classList.toggle('is-done', done);
          doneButton.textContent = done ? '✓ Completado' : 'Marcar como completado';
          status.textContent = done ? 'Completado' : 'Pendiente';
        };
        doneButton.addEventListener('click', function () {
          const current = state.exercises[ex.id] || {};
          state.exercises[ex.id] = Object.assign({}, current, { done: !current.done });
          saveState();
          refresh();
          updateProgress();
          updatePager();
        });

        // Comprobar: marca la opción elegida y, si acierta, completa el ejercicio
        checkBtn.addEventListener('click', function () {
          const pick = (state.exercises[ex.id] || {}).pick;
          clearMarks();
          fb.hidden = false;
          if (pick === undefined) {
            fb.className = 'q-expl';
            fb.textContent = 'Elige una opción primero.';
            return;
          }
          const ok = pick === ex.answer;
          box.children[pick].classList.add(ok ? 'correct' : 'wrong');
          fb.className = 'q-expl ' + (ok ? 'good' : 'bad');
          fb.textContent = ok
            ? '¡Correcto! Abre la solución si quieres repasar la explicación.'
            : 'Todavía no. Vuelve a leer el enunciado e inténtalo de nuevo, o consulta la solución.';
          if (ok) {
            state.exercises[ex.id] = Object.assign({}, state.exercises[ex.id], { done: true });
            saveState();
            refresh();
            updateProgress();
            updatePager();
          }
        });
        refresh();

        const hintBtn = el('button', 'btn', 'Ver pista');
        hintBtn.type = 'button';
        hintBtn.addEventListener('click', function () {
          hintBox.hidden = !hintBox.hidden;
          hintBtn.textContent = hintBox.hidden ? 'Ver pista' : 'Ocultar pista';
        });
        actions.appendChild(checkBtn);
        actions.appendChild(hintBtn);
        actions.appendChild(solBtn);
        actions.appendChild(doneButton);
        card.appendChild(actions);
        card.appendChild(solution);
        list.appendChild(card);
      });
    });
  }

  /* =======================================================
     9. EVALUACIÓN FINAL
     ======================================================= */
  function renderQuizSummary() {
    const box = $('#quizSummary');
    box.textContent = state.quiz
      ? 'Último intento: ' + state.quiz.last + ' de ' + state.quiz.total + ' · Mejor resultado: ' + state.quiz.best + ' de ' + state.quiz.total
      : QUIZ.length + ' preguntas de opción múltiple. Elige una respuesta en cada una y pulsa Calificar.';
  }

  function renderQuiz() {
    const box = $('#quizBox');
    box.innerHTML = '';
    renderQuizSummary();

    const form = el('form');
    form.noValidate = true;

    QUIZ.forEach(function (item, qi) {
      const fs = el('fieldset', 'q');
      const legend = el('legend');
      legend.innerHTML = (qi + 1) + '. ' + fmt(item.q);
      fs.appendChild(legend);

      item.options.forEach(function (text, oi) {
        const opt = el('label', 'opt');
        const input = el('input');
        input.type = 'radio';
        input.name = 'q' + qi;
        input.value = String(oi);
        const span = el('span');
        span.innerHTML = fmt(text);
        opt.appendChild(input);
        opt.appendChild(span);
        fs.appendChild(opt);
      });
      form.appendChild(fs);
    });

    const message = el('p', 'muted');
    message.setAttribute('role', 'status');
    const submit = el('button', 'btn btn-primary', 'Calificar');
    submit.type = 'submit';
    form.appendChild(submit);
    form.appendChild(message);
    box.appendChild(form);

    const results = el('div');
    box.appendChild(results);

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Revisar que todas las preguntas tengan respuesta
      const picks = QUIZ.map(function (_, qi) {
        const checked = form.querySelector('input[name="q' + qi + '"]:checked');
        return checked ? Number(checked.value) : null;
      });
      const missing = picks.filter(function (p) { return p === null; }).length;
      if (missing > 0) {
        message.textContent = 'Te faltan ' + missing + ' pregunta(s) por responder.';
        const first = picks.indexOf(null);
        form.querySelectorAll('fieldset')[first].scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      message.textContent = '';

      // Calificar y mostrar retroalimentación por pregunta
      let correct = 0;
      form.querySelectorAll('fieldset').forEach(function (fs, qi) {
        const item = QUIZ[qi];
        const ok = picks[qi] === item.answer;
        if (ok) correct++;
        const labels = fs.querySelectorAll('.opt');
        labels.forEach(function (opt, oi) {
          opt.querySelector('input').disabled = true;
          if (oi === item.answer) opt.classList.add('correct');
          else if (oi === picks[qi]) opt.classList.add('wrong');
        });
        const expl = el('p', 'q-expl ' + (ok ? 'good' : 'bad'));
        expl.innerHTML = '<strong>' + (ok ? 'Correcto. ' : 'Incorrecto. ') + '</strong>' + fmt(item.why);
        fs.appendChild(expl);
      });
      submit.hidden = true;

      // Guardar resultado
      const total = QUIZ.length;
      const best = state.quiz ? Math.max(state.quiz.best, correct) : correct;
      state.quiz = { last: correct, best: best, total: total };
      saveState();
      renderQuizSummary();
      updateProgress();
      updatePager();

      // Tarjeta con la calificación
      const pct = Math.round((correct / total) * 100);
      const grade = ((correct / total) * 10).toFixed(1);
      let msg = 'Repasa los temas y vuelve a intentarlo. ¡Tú puedes!';
      if (pct >= 90) msg = '¡Excelente! Dominas la lógica y la sintaxis de PSeInt.';
      else if (pct >= 70) msg = '¡Muy bien! Solo repasa las preguntas que fallaste.';
      else if (pct >= 50) msg = 'Vas por buen camino. Revisa los temas de las preguntas incorrectas.';

      results.innerHTML = '';
      const card = el('div', 'score-card');
      card.setAttribute('role', 'status');
      card.appendChild(el('div', 'score-big', correct + ' / ' + total));
      card.appendChild(el('p', '', 'Calificación: ' + grade + ' de 10 (' + pct + '% de aciertos)'));
      card.appendChild(el('p', '', 'Correctas: ' + correct + ' · Incorrectas: ' + (total - correct)));
      card.appendChild(el('p', '', msg));
      const weak = [];
      QUIZ.forEach(function (item, qi) {
        if (picks[qi] !== item.answer && weak.indexOf(item.topic) === -1) weak.push(item.topic);
      });
      if (weak.length) {
        card.appendChild(el('p', '', 'Temas que necesitas repasar:'));
        const ul = el('ul');
        weak.forEach(function (t) { ul.appendChild(el('li', '', t)); });
        card.appendChild(ul);
      }
      const retry = el('button', 'btn btn-primary', 'Intentar de nuevo');
      retry.type = 'button';
      retry.style.marginTop = '14px';
      retry.addEventListener('click', function () {
        renderQuiz();
        $('#evaluacion').scrollIntoView();
        window.scrollTo(0, 0);
      });
      card.appendChild(retry);
      results.appendChild(card);
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  /* =======================================================
     10. DEMO DE LA VARIABLE (TEMA 3)
     ======================================================= */
  function initDemo() {
    const box = $('#demoBox');
    const value = $('#demoValue');
    if (!box || !value) return;
    let edad = 25;
    function show() {
      value.textContent = String(edad);
      box.classList.remove('flash');
      void box.offsetWidth; // reinicia la animación
      box.classList.add('flash');
    }
    $('#demoInc').addEventListener('click', function () { edad = edad + 1; show(); });
    $('#demoReset').addEventListener('click', function () { edad = 25; show(); });
  }

  /* =======================================================
     10. COMPONENTES INTERACTIVOS
     ======================================================= */
  function labField(box, name, node) {
    const l = el('label', 'tester-f');
    l.appendChild(el('span', '', name));
    l.appendChild(node);
    box.appendChild(l);
  }
  function labInput(value, width) {
    const i = el('input');
    i.type = 'text';
    i.value = value;
    i.style.width = width;
    return i;
  }
  function labSelect(options) {
    const s = el('select');
    options.forEach(function (v) { const o = el('option', '', v); o.value = v; s.appendChild(o); });
    return s;
  }

  // Ejecución paso a paso del algoritmo SumarNumeros
  function initPseTrace() {
    document.querySelectorAll('.trace').forEach(function (box) {
      const lines = ['Proceso SumarNumeros', '    Definir num1, num2, resultado Como Entero;', '', '    Escribir "Ingresa el primer número:";', '    Leer num1;', '', '    Escribir "Ingresa el segundo número:";', '    Leer num2;', '', '    resultado <- num1 + num2;', '', '    Escribir "El resultado es:", resultado;', 'FinProceso'];
      box.innerHTML = '';
      const a = labInput('7', '6ch'), b = labInput('5', '6ch');
      const top = el('div', 'trace-inputs');
      labField(top, 'primer número', a);
      labField(top, 'segundo número', b);
      box.appendChild(top);
      const pre = el('pre');
      const spans = lines.map(function (l) {
        const s = el('span', 'trace-line');
        s.innerHTML = highlight(l, 'psc') || ' ';
        pre.appendChild(s);
        return s;
      });
      const title = el('div', 'trace-title'), text = el('p'), state = el('div', 'trace-state'), screen = el('pre', 'trace-screen');
      const bar = el('div', 'ex-actions');
      const prev = el('button', 'btn', '← Paso anterior'), next = el('button', 'btn btn-primary', 'Siguiente paso →'), reset = el('button', 'btn', 'Reiniciar');
      [prev, next, reset].forEach(function (x) { x.type = 'button'; bar.appendChild(x); });
      [pre, title, text, state, screen, bar].forEach(function (n) { box.appendChild(n); });
      let i = 0, steps = [];
      const build = function () {
        const n1 = parseInt(a.value, 10), n2 = parseInt(b.value, 10);
        if (isNaN(n1) || isNaN(n2)) return false;
        const r = n1 + n2;
        steps = [
          { line: 0, title: 'Inicio', text: 'PSeInt comienza a ejecutar el algoritmo.', state: 'Sin variables todavía', show: null },
          { line: 1, title: 'Declaración', text: 'Definir crea las tres variables de tipo entero.', state: 'num1 = ?   num2 = ?   resultado = ?', show: null },
          { line: 3, title: 'Mensaje', text: 'Escribir muestra el texto en pantalla.', state: 'num1 = ?   num2 = ?   resultado = ?', show: 'Ingresa el primer número:' },
          { line: 4, title: 'Leer', text: 'El usuario escribe ' + n1 + ' y Leer lo guarda en num1.', state: 'num1 = ' + n1 + '   num2 = ?   resultado = ?', show: String(n1) },
          { line: 6, title: 'Mensaje', text: 'Se pide el segundo número.', state: 'num1 = ' + n1 + '   num2 = ?   resultado = ?', show: 'Ingresa el segundo número:' },
          { line: 7, title: 'Leer', text: 'El usuario escribe ' + n2 + ' y se guarda en num2.', state: 'num1 = ' + n1 + '   num2 = ' + n2 + '   resultado = ?', show: String(n2) },
          { line: 9, title: 'Asignación', text: 'Se calcula ' + n1 + ' + ' + n2 + ' = ' + r + ' y se guarda en resultado.', state: 'num1 = ' + n1 + '   num2 = ' + n2 + '   resultado = ' + r, show: null },
          { line: 11, title: 'Salida', text: 'Escribir muestra el mensaje y el valor, pegados.', state: 'num1 = ' + n1 + '   num2 = ' + n2 + '   resultado = ' + r, show: 'El resultado es:' + r },
          { line: 12, title: 'Fin', text: 'El algoritmo termina.', state: 'num1 = ' + n1 + '   num2 = ' + n2 + '   resultado = ' + r, show: null }
        ];
        return true;
      };
      const draw = function () {
        const s = steps[i];
        spans.forEach(function (sp, k) { sp.classList.toggle('on', k === s.line); });
        title.textContent = s.title + ' (' + (i + 1) + ' de ' + steps.length + ')';
        text.textContent = s.text;
        state.textContent = 'Variables: ' + s.state;
        screen.textContent = 'Pantalla:\n' + steps.slice(0, i + 1).filter(function (x) { return x.show !== null; }).map(function (x) { return x.show; }).join('\n');
        prev.disabled = i === 0;
        next.disabled = i === steps.length - 1;
      };
      const restart = function () {
        if (build()) { i = 0; draw(); next.disabled = false; } else { text.textContent = 'Escribe dos números enteros.'; }
      };
      prev.addEventListener('click', function () { if (i > 0) { i--; draw(); } });
      next.addEventListener('click', function () { if (i < steps.length - 1) { i++; draw(); } });
      reset.addEventListener('click', restart);
      a.addEventListener('input', restart);
      b.addEventListener('input', restart);
      restart();
    });
  }

  // Explorador de símbolos del diagrama de flujo
  function initSymLab() {
    const SYMS = [
      { n: 'Óvalo', t: 'Inicio / Fin', f: 'Indica dónde comienza o termina el algoritmo.', s: '<ellipse class="fc fc-t" cx="45" cy="25" rx="40" ry="20"/>' },
      { n: 'Rectángulo', t: 'Proceso', f: 'Representa cálculos o asignaciones.', s: '<rect class="fc fc-p" x="6" y="6" width="78" height="38" rx="3"/>' },
      { n: 'Paralelogramo', t: 'Entrada / Salida', f: 'Permite leer o mostrar información.', s: '<polygon class="fc fc-io" points="20,6 88,6 70,44 2,44"/>' },
      { n: 'Rombo', t: 'Decisión', f: 'Evalúa una condición.', s: '<polygon class="fc fc-d" points="45,3 88,25 45,47 2,25"/>' },
      { n: 'Flecha', t: 'Línea de flujo', f: 'Indica la dirección del algoritmo.', s: '<line class="fl-ln" x1="6" y1="25" x2="76" y2="25"/><path d="M76,18 L88,25 L76,32 z" fill="#64748b"/>' }
    ];
    document.querySelectorAll('.symlab').forEach(function (box) {
      box.innerHTML = '';
      const row = el('div', 'sym-row'), info = el('div', 'tester-out');
      const btns = SYMS.map(function (s, k) {
        const b = el('button', 'sym-btn');
        b.type = 'button';
        b.innerHTML = '<svg viewBox="0 0 90 50" width="90" height="50" aria-hidden="true">' + s.s + '</svg><span>' + s.n + '</span>';
        b.addEventListener('click', function () {
          btns.forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          info.innerHTML = '<strong>' + s.n + ' (' + s.t + '):</strong> ' + s.f;
        });
        row.appendChild(b);
        return b;
      });
      box.appendChild(row);
      box.appendChild(info);
      btns[0].click();
    });
  }

  // Detector de tipo de dato de PSeInt
  function initTypeLab() {
    document.querySelectorAll('.typelab').forEach(function (box) {
      box.innerHTML = '';
      const v = labInput('25', '14ch');
      labField(box, 'escribe un valor (ej. 25, 15.50, "Carlos", \'A\', Verdadero)', v);
      const out = el('div', 'tester-out');
      box.appendChild(out);
      const upd = function () {
        const t = v.value.trim();
        let tipo = null;
        if (/^-?\d+$/.test(t)) tipo = 'Entero';
        else if (/^-?\d+\.\d+$/.test(t)) tipo = 'Real';
        else if (/^'.'$/.test(t)) tipo = 'Caracter';
        else if (/^".*"$/.test(t)) tipo = 'Cadena';
        else if (/^(Verdadero|Falso)$/i.test(t)) tipo = 'Logico';
        out.innerHTML = tipo ? '<code>' + esc(t) + '</code> → <strong>' + tipo + '</strong><br><code>Definir x Como ' + tipo + ';</code>' : 'Escribe un número, un texto entre comillas, un carácter entre comillas simples o Verdadero/Falso.';
      };
      v.addEventListener('input', upd);
      upd();
    });
  }

  // Probador de condiciones con Y, O y NO
  function initCondLab() {
    const CONDS = [
      { t: 'edad >= 18 Y edad <= 60', f: function (e) { return { p: [['edad >= 18', e >= 18], ['edad <= 60', e <= 60]], op: 'Y', r: e >= 18 && e <= 60 }; } },
      { t: 'edad < 18 O edad > 60', f: function (e) { return { p: [['edad < 18', e < 18], ['edad > 60', e > 60]], op: 'O', r: e < 18 || e > 60 }; } },
      { t: 'NO (edad >= 18)', f: function (e) { return { p: [['edad >= 18', e >= 18]], op: 'NO', r: !(e >= 18) }; } }
    ];
    const tv = function (b) { return b ? 'Verdadero' : 'Falso'; };
    document.querySelectorAll('.condlab').forEach(function (box) {
      box.innerHTML = '';
      const edad = labInput('25', '6ch'), cond = labSelect(CONDS.map(function (c) { return c.t; }));
      labField(box, 'edad', edad);
      labField(box, 'condición', cond);
      const out = el('div', 'tester-out');
      box.appendChild(out);
      const upd = function () {
        const e = parseInt(edad.value, 10);
        if (isNaN(e)) { out.textContent = 'Escribe una edad (número entero).'; return; }
        const c = CONDS[cond.selectedIndex].f(e);
        const parts = c.p.map(function (x) { return '<code>' + esc(x[0]) + '</code> → ' + tv(x[1]); }).join('<br>');
        out.innerHTML = parts + '<br>Operador <code>' + c.op + '</code> → <strong class="' + (c.r ? 'tv-t' : 'tv-f') + '">' + tv(c.r) + '</strong><br>' + (c.r ? 'Se ejecutan las instrucciones del <code>Entonces</code>.' : 'Se ejecuta el <code>Sino</code> (o se salta el bloque).');
      };
      edad.addEventListener('input', upd);
      cond.addEventListener('change', upd);
      upd();
    });
  }

  // Probador del ciclo Para (el valor final sí se incluye)
  function initParaLab() {
    document.querySelectorAll('.paralab').forEach(function (box) {
      box.innerHTML = '';
      const a = labInput('1', '5ch'), b = labInput('5', '5ch'), c = labInput('1', '5ch');
      labField(box, 'inicio', a);
      labField(box, 'fin (Hasta)', b);
      labField(box, 'Con Paso', c);
      const out = el('div', 'tester-out');
      box.appendChild(out);
      const upd = function () {
        const A = parseInt(a.value, 10), B = parseInt(b.value, 10), C = parseInt(c.value, 10);
        if ([A, B, C].some(isNaN)) { out.textContent = 'Escribe números enteros.'; return; }
        const head = '<code>Para i &lt;- ' + A + ' Hasta ' + B + ' Con Paso ' + C + ' Hacer</code>';
        if (C === 0) { out.innerHTML = head + '<br><strong>Paso 0:</strong> el contador nunca cambia y el ciclo no termina.'; return; }
        const vals = [];
        if (C > 0) { for (let i = A; i <= B && vals.length < 31; i += C) vals.push(i); }
        else { for (let i = A; i >= B && vals.length < 31; i += C) vals.push(i); }
        out.innerHTML = head + '<br>Valores de <code>i</code>: <strong>' + (vals.length ? vals.slice(0, 30).join(', ') + (vals.length > 30 ? ', ...' : '') : 'ninguno (el ciclo no se ejecuta)') + '</strong>';
      };
      [a, b, c].forEach(function (i) { i.addEventListener('input', upd); });
      upd();
    });
  }

  // Comparación entre Mientras y Repetir
  function initLoopLab() {
    document.querySelectorAll('.looplab').forEach(function (box) {
      box.innerHTML = '';
      const a = labInput('6', '5ch'), b = labInput('5', '5ch');
      labField(box, 'contador inicial', a);
      labField(box, 'límite', b);
      const out = el('div', 'tester-out');
      box.appendChild(out);
      const upd = function () {
        const A = parseInt(a.value, 10), B = parseInt(b.value, 10);
        if (isNaN(A) || isNaN(B) || Math.abs(A) > 1e6 || Math.abs(B) > 1e6) { out.textContent = 'Escribe dos números enteros.'; return; }
        const mi = [], re = [];
        for (let c = A; c <= B && mi.length < 25; c++) mi.push(c);
        let c = A;
        do { re.push(c); c++; } while (!(c > B) && re.length < 25);
        const show = function (l) { return l.length ? l.join(', ') + (l.length >= 25 ? ', ...' : '') : '(nada)'; };
        out.innerHTML = '<code>Mientras contador &lt;= ' + B + '</code> → se ejecuta <strong>' + mi.length + (mi.length >= 25 ? '+' : '') + '</strong> veces: ' + show(mi) +
          '<br><code>Repetir ... Hasta Que contador &gt; ' + B + '</code> → se ejecuta <strong>' + re.length + (re.length >= 25 ? '+' : '') + '</strong> veces: ' + show(re);
      };
      [a, b].forEach(function (i) { i.addEventListener('input', upd); });
      upd();
    });
  }

  // Máquina de funciones: entrada → procesamiento → resultado
  function initFuncLab() {
    const FUNCS = {
      'Sumar(a, b)': { p: ['a', 'b'], d: [5, 3], proc: function (v) { return 'resultado <- ' + v[0] + ' + ' + v[1]; }, run: function (v) { return v[0] + v[1]; } },
      'Promedio(a, b, c)': { p: ['a', 'b', 'c'], d: [8, 9, 10], proc: function (v) { return 'resultado <- (' + v.join(' + ') + ') / 3'; }, run: function (v) { return (v[0] + v[1] + v[2]) / 3; } },
      'EsMayor(edad)': { p: ['edad'], d: [20], proc: function (v) { return 'Si ' + v[0] + ' >= 18 Entonces resultado <- Verdadero'; }, run: function (v) { return v[0] >= 18 ? 'Verdadero' : 'Falso'; } }
    };
    document.querySelectorAll('.funclab').forEach(function (box) {
      box.innerHTML = '';
      const sel = labSelect(Object.keys(FUNCS));
      labField(box, 'función', sel);
      const fields = el('div', 'machine-fields'), out = el('div', 'flow machine-out');
      box.appendChild(fields);
      box.appendChild(out);
      let inputs = [];
      const draw = function () {
        const name = sel.value, f = FUNCS[name];
        const v = inputs.map(function (i) { return parseFloat(i.value); });
        if (v.some(isNaN)) { out.innerHTML = '<p>Escribe números en todos los campos.</p>'; return; }
        const r = f.run(v), shown = typeof r === 'number' ? String(Math.round(r * 1e10) / 1e10) : r;
        out.innerHTML = '<div class="flow-step"><strong>Llamada</strong>' + esc('x <- ' + name.split('(')[0] + '(' + v.join(', ') + ')') + '</div>' +
          '<span class="flow-arrow">→</span><div class="flow-step"><strong>Procesamiento</strong>' + esc(f.proc(v)) + '</div>' +
          '<span class="flow-arrow">→</span><div class="flow-step"><strong>Resultado devuelto</strong>' + esc(shown) + '</div>';
      };
      const build = function () {
        const f = FUNCS[sel.value];
        fields.innerHTML = '';
        inputs = f.p.map(function (n, k) {
          const i = labInput(String(f.d[k]), '7ch');
          i.addEventListener('input', draw);
          labField(fields, n, i);
          return i;
        });
        draw();
      };
      sel.addEventListener('change', build);
      build();
    });
  }

  /* =======================================================
     10. DIAGRAMAS DE FLUJO (SVG con símbolos convencionales)
     Pasos: ['t'|'io'|'p', texto]  óvalo, paralelogramo, rectángulo
            ['if', condición, [si], [no]]   decisión
            ['while', condición, [cuerpo]]  ciclo que evalúa antes
            ['until', condición, [cuerpo]]  ciclo que evalúa después
     ======================================================= */
  const FLOWS = {
    votar: [['t', 'Inicio'], ['io', 'Leer edad'], ['if', 'edad >= 18', [['io', 'Escribir "Puede votar"']], [['io', 'Escribir "No puede votar"']]], ['t', 'Fin']],
    suma: [['t', 'Inicio'], ['io', 'Leer num1'], ['io', 'Leer num2'], ['p', 'resultado <- num1 + num2'], ['io', 'Escribir resultado'], ['t', 'Fin']],
    posneg: [['t', 'Inicio'], ['io', 'Leer numero'], ['if', 'numero >= 0', [['io', 'Escribir "Positivo o cero"']], [['io', 'Escribir "Negativo"']]], ['t', 'Fin']],
    mayoredad: [['t', 'Inicio'], ['io', 'Leer edad'], ['if', 'edad >= 18', [['io', 'Escribir "Eres mayor de edad"']], []], ['t', 'Fin']],
    califs: [['t', 'Inicio'], ['io', 'Leer calificacion'], ['if', 'calificacion >= 90', [['io', '"Excelente"']], [['if', 'calificacion >= 70', [['io', '"Aprobado"']], [['io', '"Reprobado"']]]]], ['t', 'Fin']],
    para: [['t', 'Inicio'], ['p', 'i <- 1'], ['while', 'i <= 5', [['io', 'Escribir i'], ['p', 'i <- i + 1']]], ['t', 'Fin']],
    mientras: [['t', 'Inicio'], ['p', 'contador <- 1'], ['while', 'contador <= 5', [['io', 'Escribir contador'], ['p', 'contador <- contador + 1']]], ['t', 'Fin']],
    repetir: [['t', 'Inicio'], ['until', 'numero > 0', [['io', 'Escribir "Ingresa un número positivo"'], ['io', 'Leer numero']]], ['io', 'Escribir "Número aceptado"'], ['t', 'Fin']]
  };

  const FG = 28; // separación vertical entre símbolos
  const EMPTY = { w: 60, h: 0, cx: 30, e: true, draw: function () { return ''; } };
  const textW = function (t) { return t.length * 7.3; };
  const line = function (pts, arrow) {
    return '<polyline class="fl-ln" points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '"' + (arrow ? ' marker-end="url(#fl-arr)"' : '') + '/>';
  };
  const label = function (x, y, t) { return '<text class="fl-lbl" x="' + x + '" y="' + y + '">' + t + '</text>'; };

  // Símbolo individual
  function nodeBlock(k, t) {
    const dia = k === 'd';
    const w = dia ? Math.max(150, textW(t) + 70) : Math.max(120, textW(t) + 44);
    const h = dia ? 60 : 42;
    return { w: w, h: h, cx: w / 2, draw: function (x, y) {
      let s;
      if (k === 't') s = '<rect class="fc fc-t" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="21"/>';
      else if (k === 'p') s = '<rect class="fc fc-p" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3"/>';
      else if (k === 'io') s = '<polygon class="fc fc-io" points="' + [x + 14, y] + ' ' + [x + w, y] + ' ' + [x + w - 14, y + h] + ' ' + [x, y + h] + '"/>';
      else s = '<polygon class="fc fc-d" points="' + [x + w / 2, y] + ' ' + [x + w, y + h / 2] + ' ' + [x + w / 2, y + h] + ' ' + [x, y + h / 2] + '"/>';
      return s + '<text class="fct" x="' + (x + w / 2) + '" y="' + (y + h / 2 + 4) + '" text-anchor="middle">' + esc(t) + '</text>';
    } };
  }

  // Secuencia vertical de pasos unidos con flechas
  function seq(steps) {
    if (!steps.length) return EMPTY;
    const bs = steps.map(blk);
    const L = Math.max.apply(null, bs.map(function (b) { return b.cx; }));
    const R = Math.max.apply(null, bs.map(function (b) { return b.w - b.cx; }));
    let h = 0;
    bs.forEach(function (b, i) { h += b.h + (i ? FG : 0); });
    return { w: L + R, h: h, cx: L, draw: function (x, y) {
      let s = '', yy = y;
      bs.forEach(function (b, i) {
        if (i) { s += line([[x + L, yy], [x + L, yy + FG]], true); yy += FG; }
        s += b.draw(x + L - b.cx, yy);
        yy += b.h;
      });
      return s;
    } };
  }

  function blk(s) {
    if (s[0] === 'if') return ifBlock(s[1], s[2], s[3] || []);
    if (s[0] === 'while') return whileBlock(s[1], s[2]);
    if (s[0] === 'until') return untilBlock(s[1], s[2]);
    return nodeBlock(s[0], s[1]);
  }

  // Decisión: Sí hacia la izquierda, No hacia la derecha, ambos se unen abajo
  function ifBlock(c, yes, no) {
    const d = nodeBlock('d', c), Y = seq(yes), N = seq(no);
    const gap = Math.max(40, d.w - (Y.w - Y.cx) - N.cx);
    const yc = Y.cx, nc = Y.w + gap + N.cx, dc = (yc + nc) / 2;
    const by = d.h + FG, my = by + Math.max(Y.h, N.h) + FG / 2;
    return { w: Y.w + gap + N.w, h: my, cx: dc, draw: function (x, y) {
      const dy = y + d.h / 2, lx = x + dc - d.w / 2, rx = x + dc + d.w / 2;
      let s = d.draw(lx, y);
      [[Y, yc, x], [N, nc, x + Y.w + gap]].forEach(function (b, i) {
        const bx = x + b[1], vx = i ? rx : lx;
        if (b[0].e) s += line([[vx, dy], [bx, dy], [bx, y + my]], false);
        else s += line([[vx, dy], [bx, dy], [bx, y + by]], true) + b[0].draw(b[2], y + by) + line([[bx, y + by + b[0].h], [bx, y + my]], false);
      });
      return s + line([[x + yc, y + my], [x + nc, y + my]], false) + label(lx - 24, dy - 6, 'Sí') + label(rx + 6, dy - 6, 'No');
    } };
  }

  // Ciclo que evalúa antes (Mientras / Para): Sí entra al cuerpo y regresa; No sale
  function whileBlock(c, body) {
    const d = nodeBlock('d', c), B = seq(body), m = 46;
    const half = Math.max(B.cx, B.w - B.cx, d.w / 2) + m;
    const by = d.h + FG, ye = by + B.h, yb = ye + FG / 2, end = ye + FG * 1.5;
    return { w: half * 2, h: end, cx: half, draw: function (x, y) {
      const cx = x + half, dy = y + d.h / 2, lx = x + 14, rx = x + half * 2 - 14;
      return d.draw(cx - d.w / 2, y) + line([[cx, y + d.h], [cx, y + by]], true) + B.draw(cx - B.cx, y + by) +
        line([[cx, y + ye], [cx, y + yb], [lx, y + yb], [lx, dy], [cx - d.w / 2, dy]], true) +
        line([[cx + d.w / 2, dy], [rx, dy], [rx, y + end], [cx, y + end]], false) +
        label(cx + 6, y + d.h + 14, 'Sí') + label(cx + d.w / 2 + 6, dy - 6, 'No');
    } };
  }

  // Ciclo que evalúa después (Repetir - Hasta Que): No regresa al inicio; Sí sale
  function untilBlock(c, body) {
    const d = nodeBlock('d', c), B = seq(body), m = 46, S = 14;
    const half = Math.max(B.cx, B.w - B.cx, d.w / 2) + m;
    const dy = S + B.h + FG, end = dy + d.h + FG;
    return { w: half * 2, h: end, cx: half, draw: function (x, y) {
      const cx = x + half, lx = x + 14, my = y + dy + d.h / 2;
      return line([[cx, y], [cx, y + S]], true) + B.draw(cx - B.cx, y + S) + line([[cx, y + S + B.h], [cx, y + dy]], true) +
        d.draw(cx - d.w / 2, y + dy) + line([[cx, y + dy + d.h], [cx, y + end]], false) +
        line([[cx - d.w / 2, my], [lx, my], [lx, y + S / 2], [cx, y + S / 2]], true) +
        label(cx + 6, y + dy + d.h + 16, 'Sí') + label(lx + 4, my - 6, 'No');
    } };
  }

  // Dibuja cada <div class="flowchart" data-flow="..."> del HTML
  function renderFlows() {
    document.querySelectorAll('[data-flow]').forEach(function (box) {
      const spec = FLOWS[box.dataset.flow];
      if (!spec) return;
      const b = seq(spec), pad = 12, W = Math.ceil(b.w + pad * 2), H = Math.ceil(b.h + pad * 2);
      box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(box.dataset.cap || 'Diagrama de flujo') + '">' +
        '<defs><marker id="fl-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#64748b"/></marker></defs>' +
        b.draw(pad, pad) + '</svg>';
      if (box.dataset.cap) box.appendChild(el('p', 'flow-cap', box.dataset.cap));
    });
  }

  /* =======================================================
     11. INICIO
     ======================================================= */
  function resetProgress() {
    if (!window.confirm('¿Seguro que quieres borrar todo tu progreso, tus respuestas y tu calificación?')) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignorar */ }
    state = defaultState();
    renderExercises();
    renderQuiz();
    updateProgress();
    showSection(0);
  }
  $('#resetBtn').addEventListener('click', resetProgress);

  function init() {
    enhanceStaticCode();
    buildNav();
    renderExercises();
    renderQuiz();
    initDemo();
    initPseTrace();
    initSymLab();
    initTypeLab();
    initCondLab();
    initParaLab();
    initLoopLab();
    initFuncLab();
    renderFlows();
    updateProgress();

    // Sección inicial: la del enlace (#tema-3, #t6-2...) o la última que visitó el estudiante
    let start = Math.min(Math.max(Number(state.current) || 0, 0), sections.length - 1);
    showSection(start, { noScroll: true, noHash: true });
    if (!goToHash(location.hash, true)) {
      showSection(start, { noScroll: true });
    }
    updateScrollBar();
  }

  init();
})();
