
// database.js - Gestión de almacenamiento local persistente

const DB_NAME = 'CarniceriaDiciembreDB';
const DB_VERSION = 1;
let db = null;

function initDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject('Error al abrir la BD');

    request.onsuccess = (e) => {
      db = e.target.result;
      resolve(db);
    };

    request.onupgradeneeded = (e) => {
      const dbInstance = e.target.result;
      if (!dbInstance.objectStoreNames.contains('pedidos')) {
        const store = dbInstance.createObjectStore('pedidos', { keyPath: 'id', autoIncrement: true });
        store.createIndex('numeroPedido', 'numeroPedido', { unique: true });
        store.createIndex('tipo', 'tipo', { unique: false });
        store.createIndex('fechaEntrega', 'fechaEntrega', { unique: false });
      }
    };
  });
}

// Normaliza nombres para detectar duplicados sin importar mayúsculas, acentos o espacios extra
function normalizarNombreCompleto(nombre, apellido) {
  return `${nombre || ''} ${apellido || ''}`
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

// Verifica si ya existe un pedido con el mismo nombre y apellido
async function existeClienteDuplicado(nombre, apellido) {
  const todos = await obtenerTodosPedidos();
  const objetivo = normalizarNombreCompleto(nombre, apellido);
  if (!objetivo) return false;

  return todos.some(p => normalizarNombreCompleto(p.nombre, p.apellido) === objetivo);
}

// Guardar un pedido con número consecutivo (#1, #2, #3...)
async function guardarPedido(pedidoData) {
  if (!db) await initDB();

  const duplicado = await existeClienteDuplicado(pedidoData.nombre, pedidoData.apellido);
  if (duplicado) {
    throw new Error('DUPLICADO_NOMBRE');
  }

  const todos = await obtenerTodosPedidos();
  const ultimoNumero = todos.length > 0 ? Math.max(...todos.map(p => p.numeroPedido || 0)) : 0;
  pedidoData.numeroPedido = ultimoNumero + 1;
  pedidoData.fechaRegistro = new Date().toISOString();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(['pedidos'], 'readwrite');
    const store = tx.objectStore('pedidos');
    const request = store.add(pedidoData);

    request.onsuccess = () => resolve(pedidoData.numeroPedido);
    request.onerror = (e) => reject(e);
  });
}

// Obtener todos los pedidos
async function obtenerTodosPedidos() {
  if (!db) await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['pedidos'], 'readonly');
    const store = tx.objectStore('pedidos');
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = (e) => reject(e);
  });
}


// Eliminar todos los pedidos de IndexedDB
async function limpiarTodosPedidos() {
  if (!db) await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['pedidos'], 'readwrite');
    const store = tx.objectStore('pedidos');
    const request = store.clear();

    request.onsuccess = () => resolve(true);
    request.onerror = (e) => reject(e);
  });
}

