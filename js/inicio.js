// js/inicio.js

const loginDiv = document.getElementById('loginDiv');
const pedidoDiv = document.getElementById('pedidoDiv');
const loginForm = document.getElementById('loginForm');
const pedidoForm = document.getElementById('pedidoForm');
const loginMensaje = document.getElementById('loginMensaje');
const mensaje = document.getElementById('mensaje');
const logoutBtn = document.getElementById('logoutBtn');

const filtroCategoriasDiv = document.getElementById('filtroCategorias');
const productoSelect = document.getElementById('producto');
const btnAgregarProducto = document.getElementById('btnAgregarProducto');
const tablaProductosBody = document.querySelector('#tablaProductos tbody');
const totalPedidoSpan = document.getElementById('totalPedido');

let productosCache = []; // cache de todos los productos
let productosPedido = []; // productos agregados al pedido

// Mostrar UI según auth
function mostrarUI(user) {
  if (user) {
    loginDiv.style.display = 'none';
    pedidoDiv.style.display = 'block';
    logoutBtn.style.display = 'inline-block';
    cargarDatos();
  } else {
    loginDiv.style.display = 'block';
    pedidoDiv.style.display = 'none';
    logoutBtn.style.display = 'none';
  }
}

// Escuchar estado de autenticación
auth.onAuthStateChanged(user => {
  mostrarUI(user);
});

// Login
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginMensaje.textContent = '';
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  try {
    await auth.signInWithEmailAndPassword(email, password);
  } catch (error) {
    loginMensaje.textContent = 'Error: ' + error.message;
  }
});

// Logout
logoutBtn.addEventListener('click', () => {
  auth.signOut();
  mensaje.textContent = '';
  loginMensaje.textContent = '';
  productosPedido = [];
  actualizarTablaProductos();
});

// Cargar vendedores, clientes y productos
function cargarDatos() {
  cargarSelect("vendedores", "vendedor", "nombre");
  cargarSelect("clientes", "cliente", "nombre");
  cargarProductosCache();
}

// Cargar select para vendedores o clientes
function cargarSelect(coleccion, elementoId, campoNombre) {
  const selectElement = document.getElementById(elementoId);
  selectElement.innerHTML = '<option value="" disabled selected>Seleccione</option>';

  db.collection(coleccion).get().then(snapshot => {
    if (snapshot.empty) {
      selectElement.innerHTML = '<option value="" disabled>No hay datos</option>';
      return;
    }
    snapshot.forEach(doc => {
      const data = doc.data();
      const nombreAMostrar = data[campoNombre] || '(sin nombre)';
      selectElement.innerHTML += `<option value="${nombreAMostrar}">${nombreAMostrar}</option>`;
    });
  }).catch(error => {
    console.error(`Error al leer ${coleccion}:`, error);
    selectElement.innerHTML = `<option value="" disabled>Error al cargar</option>`;
  });
}

// Cargar todos los productos y guardar cache
function cargarProductosCache() {
  db.collection("productos").get().then(snapshot => {
    productosCache = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      productosCache.push(data);
    });
    mostrarProductosPorCategoria(''); // mostrar todos inicialmente
  }).catch(error => {
    console.error('Error al cargar productos:', error);
    productoSelect.innerHTML = `<option disabled>Error al cargar productos</option>`;
  });
}

// Mostrar productos filtrados por categoría
function mostrarProductosPorCategoria(categoria) {
  productoSelect.innerHTML = '<option value="" disabled selected>Seleccione</option>';

  const filtrados = categoria
    ? productosCache.filter(p => p.categoria && p.categoria.toLowerCase() === categoria.toLowerCase())
    : productosCache;

  if (filtrados.length === 0) {
    productoSelect.innerHTML = '<option disabled>No hay productos</option>';
    return;
  }

  filtrados.forEach(p => {
    const nombre = p.nombre || '(sin nombre)';
    productoSelect.innerHTML += `<option value="${nombre}">${nombre}</option>`;
  });
}

// Escuchar clicks en botones de filtro
filtroCategoriasDiv.addEventListener('click', (e) => {
  if (e.target.tagName === 'BUTTON') {
    const categoria = e.target.getAttribute('data-categoria');
    mostrarProductosPorCategoria(categoria);
  }
});

// Agregar producto al pedido
btnAgregarProducto.addEventListener('click', () => {
  const productoNombre = productoSelect.value;
  const cantidad = parseInt(document.getElementById('cantidad').value);

  if (!productoNombre) {
    alert("Seleccione un producto");
    return;
  }
  if (cantidad <= 0 || isNaN(cantidad)) {
    alert("Ingrese una cantidad válida");
    return;
  }

  // Buscar producto en cache para obtener precio
  const productoObj = productosCache.find(p => p.nombre === productoNombre);
  if (!productoObj) {
    alert("Producto no encontrado");
    return;
  }
  const precio = productoObj.precio || 0;

  // Buscar si ya existe en productosPedido
  const index = productosPedido.findIndex(p => p.nombre === productoNombre);
  if (index >= 0) {
    productosPedido[index].cantidad += cantidad;
  } else {
    productosPedido.push({ nombre: productoNombre, cantidad, precio });
  }

  actualizarTablaProductos();
  document.getElementById('cantidad').value = 1;
});

// Actualizar tabla de productos agregados
function actualizarTablaProductos() {
  tablaProductosBody.innerHTML = '';

  let total = 0;

  productosPedido.forEach((item, index) => {
    const fila = document.createElement('tr');

    // Producto
    const tdProducto = document.createElement('td');
    tdProducto.textContent = item.nombre;
    fila.appendChild(tdProducto);

    // Cantidad editable
    const tdCantidad = document.createElement('td');
    const inputCantidad = document.createElement('input');
    inputCantidad.type = 'number';
    inputCantidad.min = 1;
    inputCantidad.value = item.cantidad;
    inputCantidad.style.width = '60px';
    inputCantidad.addEventListener('change', (e) => {
      const val = parseInt(e.target.value);
      if (val > 0) {
        productosPedido[index].cantidad = val;
        actualizarTablaProductos();
      } else {
        e.target.value = productosPedido[index].cantidad;
        alert("Cantidad inválida");
      }
    });
    tdCantidad.appendChild(inputCantidad);
    fila.appendChild(tdCantidad);

    // Subtotal
    const tdSubtotal = document.createElement('td');
    const subtotal = item.cantidad * item.precio;
    total += subtotal;
    tdSubtotal.textContent = subtotal.toLocaleString('es-PY', { style: 'currency', currency: 'PYG', minimumFractionDigits: 0 });
    fila.appendChild(tdSubtotal);

    // Botón eliminar
    const tdAcciones = document.createElement('td');
    const btnEliminar = document.createElement('button');
    btnEliminar.textContent = 'Eliminar';
    btnEliminar.type = 'button';
    btnEliminar.addEventListener('click', () => {
      productosPedido.splice(index, 1);
      actualizarTablaProductos();
    });
    tdAcciones.appendChild(btnEliminar);
    fila.appendChild(tdAcciones);

    tablaProductosBody.appendChild(fila);
  });

  totalPedidoSpan.textContent = total.toLocaleString('es-PY', { style: 'currency', currency: 'PYG', minimumFractionDigits: 0 });
}

// Guardar pedido completo con lista de productos
pedidoForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  mensaje.textContent = '';

  const vendedor = document.getElementById('vendedor').value;
  const cliente = document.getElementById('cliente').value;

  if (productosPedido.length === 0) {
    alert("Agregue al menos un producto al pedido");
    return;
  }

  try {
    await db.collection('pedidos').add({
      vendedor,
      cliente,
      productos: productosPedido, // ahora incluye nombre, cantidad y precio
      fecha: new Date(),
      estado: "Pendiente"
    });

    mensaje.style.color = 'green';
    mensaje.textContent = '✅ Pedido guardado con éxito';

    pedidoForm.reset();
    productosPedido = [];
    actualizarTablaProductos();

  } catch (error) {
    mensaje.style.color = 'red';
    mensaje.textContent = '❌ Error al guardar pedido';
    console.error('Error guardando pedido:', error);
  }
});
function generarPdfPedido() {
  if (productosPedido.length === 0) {
    alert("No hay productos en el pedido para generar PDF.");
    return;
  }
  
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  doc.setFontSize(16);
  doc.text("Pedido de Compra", 10, 10);
  
  const vendedor = document.getElementById('vendedor').value || "No definido";
  const cliente = document.getElementById('cliente').value || "No definido";
  const fecha = new Date().toLocaleString();
  
  doc.setFontSize(12);
  doc.text(`Vendedor: ${vendedor}`, 10, 20);
  doc.text(`Cliente: ${cliente}`, 10, 28);
  doc.text(`Fecha: ${fecha}`, 10, 36);
  
  let y = 50;
  doc.setFontSize(14);
  doc.text("Productos:", 10, y);
  y += 8;
  
  doc.setFontSize(12);
  productosPedido.forEach(p => {
    const subtotal = p.cantidad * p.precio;
    const linea = `${p.nombre}  x${p.cantidad}  =  ${subtotal.toLocaleString('es-PY')} Gs`;
    doc.text(linea, 10, y);
    y += 8;
    if (y > 280) { // nueva página si se pasa del margen
      doc.addPage();
      y = 10;
    }
  });
  
  const total = productosPedido.reduce((acc, p) => acc + p.cantidad * p.precio, 0);
  y += 10;
  doc.setFontSize(14);
  doc.text(`Total: ${total.toLocaleString('es-PY')} Gs`, 10, y);
  
  doc.save(`Pedido_${cliente}_${Date.now()}.pdf`);
}
