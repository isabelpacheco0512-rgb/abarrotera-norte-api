// Revisa si la API responde y lo muestra en el encabezado
const estado = document.getElementById("estado");

async function revisarEstado() {
  try {
    const respuesta = await fetch("/api/v1");
    if (!respuesta.ok) throw new Error("La API no respondió bien");

    estado.textContent = "● En línea";
    estado.classList.add("en-linea");
  } catch (error) {
    estado.textContent = "● Fuera de línea";
    estado.classList.add("fuera-de-linea");
  }
}

revisarEstado();