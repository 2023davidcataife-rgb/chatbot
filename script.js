// Referencias exactas a las zonas del boceto
const contenedorChat = document.getElementById('chat');
const zonaDeMensaje = document.getElementById('zona-de-mensaje');

// Estado en memoria de la sesión actual (sin almacenamiento externo)
let arbolNodos = {};
let historialElecciones = [];
let datosUsuario = {};

// Inicia la aplicación cargando el árbol de decisión con fetch
async function iniciarChatBot() {
  try {
    const respuesta = await fetch('arbol_decision.json');
    if (!respuesta.ok) {
      throw new Error('No se pudo cargar el archivo');
    }

    const datos = await respuesta.json();
    arbolNodos = {};

    // Indexar los nodos por su id para acceso directo
    datos.nodos.forEach((nodo) => {
      arbolNodos[nodo.id] = nodo;
    });

    reiniciarConversacion();
  } catch (error) {
    mostrarMensajeError('Abrí el proyecto con Live Server o un servidor local para que pueda leer arbol_decision.json');
  }
}

// Reinicia la memoria de elecciones y vuelve al nodo inicial
function reiniciarConversacion() {
  historialElecciones = [];
  datosUsuario = {};
  contenedorChat.innerHTML = '';
  mostrarNodo('inicio');
}

// Agrega una burbuja de mensaje al panel superior (chat)
function agregarMensaje(texto, remitente) {
  const burbuja = document.createElement('div');
  burbuja.className = `mensaje ${remitente}`;
  burbuja.textContent = formatearTextoConMemoria(texto);
  contenedorChat.appendChild(burbuja);
  contenedorChat.scrollTop = contenedorChat.scrollHeight;
}

// Muestra mensaje de error técnico cuando falla el fetch
function mostrarMensajeError(texto) {
  contenedorChat.innerHTML = '';
  zonaDeMensaje.innerHTML = '';
  const alerta = document.createElement('div');
  alerta.className = 'mensaje error';
  alerta.textContent = texto;
  contenedorChat.appendChild(alerta);
}

// Reemplaza marcadores de memoria en los textos provenientes del JSON
function formatearTextoConMemoria(texto) {
  const ultimasElecciones = historialElecciones.slice(-3);
  const resumenElecciones = ultimasElecciones.length > 0
    ? ultimasElecciones.join(' → ')
    : 'ninguna todavía';

  return texto
    .replace(/\{nombre\}/g, datosUsuario.nombre || '')
    .replace(/\{elecciones\}/g, resumenElecciones);
}

// Registra hasta 3 elecciones recientes del usuario
function registrarEleccion(textoOpcion) {
  historialElecciones.push(textoOpcion);
  if (historialElecciones.length > 3) {
    historialElecciones.shift();
  }
}

// Renderiza un nodo del árbol en el chat y sus controles en zona de mensaje
function mostrarNodo(idNodo) {
  const nodo = arbolNodos[idNodo];
  if (!nodo) return;

  agregarMensaje(nodo.texto, 'bot');
  zonaDeMensaje.innerHTML = '';

  // Si el nodo solicita un dato específico (excepción de input con validación)
  if (nodo.entrada) {
    renderizarFormularioDato(nodo);
    return;
  }

  // Renderizar navegación 100% por botones
  const grupoBotones = document.createElement('div');
  grupoBotones.className = 'grupo-opciones';

  nodo.opciones.forEach((opcion) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'btn-opcion';
    if (opcion.estilo === 'secundario') {
      boton.classList.add('secundario');
    }
    boton.textContent = opcion.texto;

    boton.addEventListener('click', () => {
      agregarMensaje(opcion.texto, 'usuario');

      if (opcion.siguiente === 'inicio') {
        reiniciarConversacion();
        return;
      }

      if (opcion.recordar !== false) {
        registrarEleccion(opcion.texto);
      }

      mostrarNodo(opcion.siguiente);
    });

    grupoBotones.appendChild(boton);
  });

  zonaDeMensaje.appendChild(grupoBotones);
}

// Renderiza el campo de entrada puntual y valida según el tipo definido en el JSON
function renderizarFormularioDato(nodo) {
  const form = document.createElement('form');
  form.className = 'form-dato';

  const fila = document.createElement('div');
  fila.className = 'fila-input';

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'input-dato';
  input.placeholder = nodo.entrada.placeholder || '';
  input.autocomplete = 'off';

  const btnEnviar = document.createElement('button');
  btnEnviar.type = 'submit';
  btnEnviar.className = 'btn-opcion';
  btnEnviar.textContent = nodo.entrada.textoBoton || 'Confirmar';

  const avisoError = document.createElement('span');
  avisoError.className = 'mensaje-validacion';

  fila.appendChild(input);
  fila.appendChild(btnEnviar);
  form.appendChild(fila);
  form.appendChild(avisoError);

  // Botones adicionales del nodo (por ejemplo, volver al menú)
  if (Array.isArray(nodo.opciones) && nodo.opciones.length > 0) {
    const grupoExtra = document.createElement('div');
    grupoExtra.className = 'grupo-opciones';
    nodo.opciones.forEach((opcion) => {
      const btnSec = document.createElement('button');
      btnSec.type = 'button';
      btnSec.className = 'btn-opcion secundario';
      btnSec.textContent = opcion.texto;
      btnSec.addEventListener('click', () => {
        agregarMensaje(opcion.texto, 'usuario');
        mostrarNodo(opcion.siguiente);
      });
      grupoExtra.appendChild(btnSec);
    });
    form.appendChild(grupoExtra);
  }

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const valor = input.value.trim();

    if (!validarDato(valor, nodo.entrada.tipo)) {
      avisoError.textContent = nodo.entrada.mensajeError;
      input.focus();
      return;
    }

    avisoError.textContent = '';
    datosUsuario[nodo.entrada.campo] = valor;
    agregarMensaje(valor, 'usuario');
    registrarEleccion(`${nodo.entrada.campo}: ${valor}`);
    mostrarNodo(nodo.entrada.siguiente);
  });

  zonaDeMensaje.appendChild(form);
  input.focus();
}

// Valida formato de texto (solo letras) o numérico
function validarDato(valor, tipo) {
  if (!valor) return false;
  if (tipo === 'nombre') {
    return /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]{2,30}$/.test(valor);
  }
  if (tipo === 'numero') {
    return /^\d+$/.test(valor) && Number(valor) > 0;
  }
  return true;
}

// Arrancar al cargar el documento
iniciarChatBot();
