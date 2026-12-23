
// app.js - Lógica general de la aplicación

document.addEventListener('DOMContentLoaded', () => {
  initDB().catch(err => console.error(err));
});

function mostrarVista(vistaId) {
  document.querySelectorAll('.vista').forEach(v => {
    v.style.display = 'none';
  });
  document.getElementById(vistaId).style.display = 'block';

  if (vistaId === 'vista-listado') {
    cargarListadoPedidos();
  }
}

// Configuración de precios base por tipo de carne (en MXN/kg)
const PRECIOS_CARNE = {
  Pierna: 110,
  Lomo: 130,
  Costilla: 130
};
const COSTO_CHAROLA = 30;

// --- SECTOR PREPARADOS ---
function generarCharolasPreparados() {
  const numCharolas = parseInt(document.getElementById('num_charolas').value, 10) || 0;
  const container = document.getElementById('contenedor-charolas');
  container.innerHTML = '';

  for (let i = 1; i <= numCharolas; i++) {
    const charolaHTML = `
      <div class="charola-box">
        <h4>Charola n° ${i}</h4>
        <div class="form-group">
          <label>Carne (Seleccionar 1):</label>
          <select class="prep-carne" onchange="calcularTotalesPreparados()">
            <option value="Lomo">Lomo</option>
            <option value="Pierna">Pierna</option>
            <option value="Costilla">Costilla</option>
          </select>
        </div>
        <div class="form-group">
          <label>Kilos:</label>
          <input type="number" class="prep-kilos" value="0" min="0" step="0.5" oninput="calcularTotalesPreparados()">
        </div>
        <div class="form-group">
          <label>Salsa (Seleccionar 1):</label>
          <select class="prep-salsa">
            <option value="Naranja">Naranja</option>
            <option value="Enchilado">Enchilado</option>
            <option value="Ciruela">Ciruela</option>
            <option value="BBQ">BBQ</option>
            <option value="Mango H">Mango H</option>
            <option value="Mango M">Mango M</option>
            <option value="Tamar. M">Tamar. M</option>
            <option value="Tama.CH">Tama.CH</option>
          </select>
        </div>
      </div>
    `;
    container.innerHTML += charolaHTML;
  }

  calcularTotalesPreparados();
}

function calcularTotalesPreparados() {
  const charolasBoxes = document.querySelectorAll('.charola-box');
  let totalEstimado = 0;

  charolasBoxes.forEach(box => {
    const carne = box.querySelector('.prep-carne')?.value || 'Lomo';
    const kilos = parseFloat(box.querySelector('.prep-kilos')?.value) || 0;
    const precioKilo = PRECIOS_CARNE[carne] ?? 120;
    totalEstimado += (kilos * precioKilo) + COSTO_CHAROLA;
  });

  const acuenta = parseFloat(document.getElementById('prep_acuenta').value) || 0;
  const resta = totalEstimado - acuenta;

  document.getElementById('prep_resta').value = resta > 0 ? resta.toFixed(2) : '0.00';
  return { totalEstimado, resta: resta > 0 ? Number(resta.toFixed(2)) : 0 };
}

async function guardarPedidoPreparado() {
  const nombre = document.getElementById('prep_nombre').value.trim();
  const apellido = document.getElementById('prep_apellido').value.trim();
  const telefono = document.getElementById('prep_telefono').value.trim();

  if (!nombre || !apellido || !telefono) {
    alert('Por favor completa Nombre, Apellido y Teléfono.');
    return;
  }

  const charolasElements = document.querySelectorAll('.charola-box');
  const detalleCharolas = [];

  charolasElements.forEach((c, idx) => {
    detalleCharolas.push({
      charolaNo: idx + 1,
      carne: c.querySelector('.prep-carne').value,
      kilos: parseFloat(c.querySelector('.prep-kilos').value) || 0,
      salsa: c.querySelector('.prep-salsa').value
    });
  });

  const { resta } = calcularTotalesPreparados();
  const acuenta = parseFloat(document.getElementById('prep_acuenta').value) || 0;

  const pedido = {
    tipo: 'Preparados',
    nombre,
    apellido,
    telefono,
    numCharolas: parseInt(document.getElementById('num_charolas').value, 10) || 0,
    charolas: detalleCharolas,
    fechaEntrega: document.getElementById('prep_fecha').value,
    acuenta,
    resta
  };

  try {
    const num = await guardarPedido(pedido);
    alert(`¡Pedido de Preparados guardado exitosamente como el Pedido N° ${num}!`);
    limpiarFormularioPreparados();
  } catch (err) {
    if (err && err.message === 'DUPLICADO_NOMBRE') {
      alert(`Ya existe un pedido registrado a nombre de "${nombre} ${apellido}". No se permiten nombres repetidos.`);
    } else {
      alert('Ocurrió un error al guardar el pedido.');
      console.error(err);
    }
  }
}

function limpiarFormularioPreparados() {
  document.getElementById('form-preparados').reset();
  document.getElementById('contenedor-charolas').innerHTML = '';
  document.getElementById('prep_resta').value = '0.00';
}

// --- SECTOR NATURAL ---
function agregarCarneNatural() {
  const container = document.getElementById('contenedor-carnes-naturales');
  const div = document.createElement('div');
  div.className = 'form-row';
  div.innerHTML = `
    <div class="form-group">
      <label>Tipo de carne:</label>
      <input type="text" class="nat-carne" placeholder="Ej. Ribeye, Molida...">
    </div>
    <div class="form-group">
      <label>Kilos:</label>
      <input type="number" class="nat-kilos" value="0" min="0" step="0.5">
    </div>
  `;
  container.appendChild(div);
}

async function guardarPedidoNatural() {
  const nombre = document.getElementById('nat_nombre').value.trim();
  const apellido = document.getElementById('nat_apellido').value.trim();
  const telefono = document.getElementById('nat_telefono').value.trim();

  if (!nombre || !apellido || !telefono) {
    alert('Por favor completa Nombre, Apellido y Teléfono.');
    return;
  }

  const carnesList = [];
  const filas = document.querySelectorAll('#contenedor-carnes-naturales .form-row');

  filas.forEach(f => {
    const carne = f.querySelector('.nat-carne').value.trim();
    const kilos = parseFloat(f.querySelector('.nat-kilos').value) || 0;
    if (carne || kilos > 0) {
      carnesList.push({ carne: carne || 'Sin especificar', kilos });
    }
  });

  const pedido = {
    tipo: 'Natural',
    nombre,
    apellido,
    telefono,
    carnes: carnesList,
    fechaEntrega: document.getElementById('nat_fecha').value,
    acuenta: parseFloat(document.getElementById('nat_acuenta').value) || 0,
    resta: 0
  };

  try {
    const num = await guardarPedido(pedido);
    alert(`¡Pedido Natural guardado exitosamente como el Pedido N° ${num}!`);
    limpiarFormularioNatural();
  } catch (err) {
    if (err && err.message === 'DUPLICADO_NOMBRE') {
      alert(`Ya existe un pedido registrado a nombre de "${nombre} ${apellido}". No se permiten nombres repetidos.`);
    } else {
      alert('Ocurrió un error al guardar el pedido.');
      console.error(err);
    }
  }
}

function limpiarFormularioNatural() {
  document.getElementById('form-natural').reset();
}

// --- LISTADO, RESÚMENES E IMPRESIÓN ---
function formatearClaveEtiqueta(texto) {
  const limpio = (texto || 'Sin especificar').trim();
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

function renderizarFilasPedidos(tbody, lista) {
  tbody.innerHTML = '';

  if (lista.length === 0) {
    tbody.innerHTML = '<tr class="fila-vacia"><td colspan="8">No hay pedidos registrados para esta fecha.</td></tr>';
    return;
  }

  lista.forEach(p => {
    let detalle = '';
    if (p.tipo === 'Preparados') {
      detalle = (p.charolas || [])
        .map(c => `Ch#${c.charolaNo}: ${c.carne} (${c.kilos}kg) - ${c.salsa}`)
        .join('<br>');
    } else {
      detalle = (p.carnes || [])
        .map(c => `${c.carne}: ${c.kilos}kg`)
        .join('<br>');
    }

    const acuentaNum = Number(p.acuenta || 0).toFixed(2);
    const restaNum = Number(p.resta || 0).toFixed(2);

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>#${p.numeroPedido}</strong></td>
      <td>${p.nombre} ${p.apellido}</td>
      <td>${p.telefono}</td>
      <td>${p.tipo}</td>
      <td>${p.fechaEntrega}</td>
      <td>${detalle}</td>
      <td>$${acuentaNum}</td>
      <td>$${restaNum}</td>
    `;
    tbody.appendChild(tr);
  });
}

async function cargarListadoPedidos() {
  const pedidos = await obtenerTodosPedidos();

  const pedidos24 = pedidos.filter(p => p.fechaEntrega === '24 DIC');
  const pedidos31 = pedidos.filter(p => p.fechaEntrega === '31 DIC');

  renderizarFilasPedidos(document.getElementById('tabla-pedidos-24'), pedidos24);
  renderizarFilasPedidos(document.getElementById('tabla-pedidos-31'), pedidos31);

  renderizarResumenCarnes(pedidos);
  renderizarResumenSalsas(pedidos);
}

function renderizarResumenCarnes(pedidos) {
  const tbody = document.getElementById('tabla-resumen-carnes');
  const mapaCarnes = new Map();

  const acumular = (carneRaw, kilosRaw, fecha) => {
    const label = formatearClaveEtiqueta(carneRaw);
    const key = label.toLowerCase();
    if (!mapaCarnes.has(key)) {
      mapaCarnes.set(key, { label, d24: 0, d31: 0 });
    }
    const item = mapaCarnes.get(key);
    const kilos = parseFloat(kilosRaw) || 0;
    if (fecha === '24 DIC') item.d24 += kilos;
    if (fecha === '31 DIC') item.d31 += kilos;
  };

  pedidos.forEach(p => {
    if (p.tipo === 'Preparados') {
      (p.charolas || []).forEach(c => acumular(c.carne, c.kilos, p.fechaEntrega));
    } else {
      (p.carnes || []).forEach(c => acumular(c.carne, c.kilos, p.fechaEntrega));
    }
  });

  tbody.innerHTML = '';
  if (mapaCarnes.size === 0) {
    tbody.innerHTML = '<tr class="fila-vacia"><td colspan="4">Sin kilos registrados.</td></tr>';
    return;
  }

  let total24 = 0;
  let total31 = 0;

  Array.from(mapaCarnes.values())
    .sort((a, b) => a.label.localeCompare(b.label, 'es'))
    .forEach(item => {
      const total = item.d24 + item.d31;
      total24 += item.d24;
      total31 += item.d31;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.label}</td>
        <td>${item.d24.toFixed(1)}</td>
        <td>${item.d31.toFixed(1)}</td>
        <td><strong>${total.toFixed(1)}</strong></td>
      `;
      tbody.appendChild(tr);
    });

  const trTotal = document.createElement('tr');
  trTotal.innerHTML = `
    <td><strong>TOTAL GENERAL</strong></td>
    <td><strong>${total24.toFixed(1)}</strong></td>
    <td><strong>${total31.toFixed(1)}</strong></td>
    <td><strong>${(total24 + total31).toFixed(1)}</strong></td>
  `;
  tbody.appendChild(trTotal);
}

function renderizarResumenSalsas(pedidos) {
  const tbody = document.getElementById('tabla-resumen-salsas');
  const mapaSalsas = new Map();

  pedidos.forEach(p => {
    if (p.tipo !== 'Preparados') return;
    (p.charolas || []).forEach(c => {
      const label = formatearClaveEtiqueta(c.salsa);
      const key = label.toLowerCase();
      if (!mapaSalsas.has(key)) {
        mapaSalsas.set(key, { label, d24: 0, d31: 0 });
      }
      const item = mapaSalsas.get(key);
      if (p.fechaEntrega === '24 DIC') item.d24 += 1;
      if (p.fechaEntrega === '31 DIC') item.d31 += 1;
    });
  });

  tbody.innerHTML = '';
  if (mapaSalsas.size === 0) {
    tbody.innerHTML = '<tr class="fila-vacia"><td colspan="4">Sin pedidos de salsas registrados.</td></tr>';
    return;
  }

  let total24 = 0;
  let total31 = 0;

  Array.from(mapaSalsas.values())
    .sort((a, b) => a.label.localeCompare(b.label, 'es'))
    .forEach(item => {
      const total = item.d24 + item.d31;
      total24 += item.d24;
      total31 += item.d31;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.label}</td>
        <td>${item.d24}</td>
        <td>${item.d31}</td>
        <td><strong>${total}</strong></td>
      `;
      tbody.appendChild(tr);
    });

  const trTotal = document.createElement('tr');
  trTotal.innerHTML = `
    <td><strong>TOTAL GENERAL</strong></td>
    <td><strong>${total24}</strong></td>
    <td><strong>${total31}</strong></td>
    <td><strong>${total24 + total31}</strong></td>
  `;
  tbody.appendChild(trTotal);
}

function imprimirListado() {
  window.print();
}



async function confirmarLimpiezaBaseDatos() {
  const primeraConfirmacion = confirm(
    '¿Seguro que deseas borrar TODOS los pedidos de la base de datos? Esta acción no se puede deshacer.'
  );
  if (!primeraConfirmacion) return;

  const segundaConfirmacion = confirm(
    'Confirmación final: se eliminarán los pedidos del 24 DIC y 31 DIC y los resúmenes quedarán en cero.'
  );
  if (!segundaConfirmacion) return;

  try {
    await limpiarTodosPedidos();
    await cargarListadoPedidos();
    alert('Base de datos limpiada correctamente.');
  } catch (err) {
    console.error(err);
    alert('No se pudo limpiar la base de datos.');
  }
}
