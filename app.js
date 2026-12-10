/* =========================================================
   ESTADO INICIAL Y PERSISTENCIA (LOCALSTORAGE)
   ========================================================= */
const STORAGE_KEY = "salud_cerca_state_v1";

const DEFAULT_STATE = {
  citas: [
    {
      id: "c1",
      especialidad: "Medicina General",
      ubicacion: "Centro de Salud San Isidro — Av. Arequipa 1420",
      hora: "Mañana • 08:30 AM",
      turno: "Mañana",
      oculta: false,
      agendada: false
    },
    {
      id: "c2",
      especialidad: "Cardiología",
      ubicacion: "Policlínico Miraflores — Calle Schell 310",
      hora: "Mañana • 10:15 AM",
      turno: "Mañana",
      oculta: false,
      agendada: false
    },
    {
      id: "c3",
      especialidad: "Geriatría",
      ubicacion: "Posta Médica Lince — Jr. Risso 450",
      hora: "Jueves • 03:00 PM",
      turno: "Tarde",
      oculta: false,
      agendada: false
    },
    {
      id: "c4",
      especialidad: "Oftalmología",
      ubicacion: "Centro de Salud San Isidro — Av. Arequipa 1420",
      hora: "Viernes • 09:00 AM",
      turno: "Mañana",
      oculta: false,
      agendada: false
    }
  ],
  filtros: {
    especialidad: "Todas",
    ubicacion: "Todas",
    turno: "Todos"
  },
  documentos: [
    {
      id: "d1",
      titulo: "Receta Control Hipertensión — Dr. Mendoza",
      fechaSubida: "05 Dic 2026",
      items: [
        "Losartán 50 mg: 1 tableta cada 24 horas en ayunas.",
        "Ácido Acetilsalicílico 100 mg: 1 tableta después del almuerzo.",
        "Control de presión arterial dos veces por semana.",
        "Reducir consumo de sal y evitar embutidos.",
        "Próximo control cardiológico en 30 días con análisis de sangre."
      ]
    },
    {
      id: "d2",
      titulo: "Indicaciones Post-Consulta Oftalmología",
      fechaSubida: "28 Nov 2026",
      items: [
        "Lágrimas artificiales: 1 gota en cada ojo cada 6 horas.",
        "Usar lentes con filtro UV al salir a la calle."
      ]
    }
  ],
  borradorIA: null,
  campana: {
    id: "camp1",
    titulo: "Campaña Preventiva de Vacunación y Despistaje de Hipertensión",
    descripcion:
      "Jornada comunitaria gratuita dirigida a adultos mayores y familias del distrito. Incluye vacunación contra influenza y neumococo, medición de presión arterial, control de glucosa y orientación nutricional personalizada.",
    registrados: 68,
    meta: 100,
    eliminada: false
  }
};

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : structuredClone(DEFAULT_STATE);
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/* =========================================================
   UTILIDADES DE UI (MODAL Y TOAST ACCESIBLE)
   ========================================================= */
const modalEl = document.getElementById("app-modal");
const modalTitleEl = document.getElementById("modal-title");
const modalBodyEl = document.getElementById("modal-body");
const modalFooterEl = document.getElementById("modal-footer");

function openModal({ title, bodyHTML, footerButtons = [] }) {
  modalTitleEl.textContent = title;
  modalBodyEl.innerHTML = bodyHTML;
  modalFooterEl.innerHTML = "";

  footerButtons.forEach((btnConfig) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn ${btnConfig.className || "btn-secondary"}`;
    btn.textContent = btnConfig.label;
    btn.addEventListener("click", () => {
      if (btnConfig.onClick) btnConfig.onClick();
      closeModal();
    });
    modalFooterEl.appendChild(btn);
  });

  modalEl.hidden = false;
  document.getElementById("modal-close-btn").focus();
}

function closeModal() {
  modalEl.hidden = true;
}

document.getElementById("modal-close-btn").addEventListener("click", closeModal);
modalEl.addEventListener("click", (e) => {
  if (e.target === modalEl) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modalEl.hidden) closeModal();
});

let toastTimer = null;
function showToast(message, undoCallback = null) {
  const container = document.getElementById("toast-container");
  clearTimeout(toastTimer);

  container.innerHTML = `
    <div class="toast">
      <span>${message}</span>
      ${undoCallback ? '<button type="button" class="toast-undo-btn" id="toast-undo">Deshacer</button>' : ""}
    </div>
  `;

  if (undoCallback) {
    document.getElementById("toast-undo").addEventListener("click", () => {
      undoCallback();
      container.innerHTML = "";
    });
  }

  toastTimer = setTimeout(() => {
    container.innerHTML = "";
  }, 5000);
}

/* =========================================================
   PANTALLA 1: CITAS (ADULTOS MAYORES)
   ========================================================= */
function renderCitasView(container) {
  const especialidades = ["Todas", ...new Set(state.citas.map((c) => c.especialidad))];
  const ubicaciones = ["Todas", ...new Set(state.citas.map((c) => c.ubicacion.split(" — ")[0]))];

  const citasVisibles = state.citas.filter((cita) => {
    if (cita.oculta) return false;
    const matchEsp = state.filtros.especialidad === "Todas" || cita.especialidad === state.filtros.especialidad;
    const matchUbi = state.filtros.ubicacion === "Todas" || cita.ubicacion.startsWith(state.filtros.ubicacion);
    const matchTurno = state.filtros.turno === "Todos" || cita.turno === state.filtros.turno;
    return matchEsp && matchUbi && matchTurno;
  });

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Citas</h1>
        <p class="page-subtitle">Elige una cita disponible cerca de ti y presiona el botón amarillo para agendar.</p>
      </div>
    </div>

    <!-- Filtros rápidos -->
    <section class="filters-panel" aria-label="Filtros de citas">
      <div class="filter-group">
        <label for="filter-esp">Especialidad</label>
        <select id="filter-esp" class="filter-select">
          ${especialidades
            .map((e) => `<option value="${e}" ${state.filtros.especialidad === e ? "selected" : ""}>${e}</option>`)
            .join("")}
        </select>
      </div>

      <div class="filter-group">
        <label for="filter-ubi">Centro Médico</label>
        <select id="filter-ubi" class="filter-select">
          ${ubicaciones
            .map((u) => `<option value="${u}" ${state.filtros.ubicacion === u ? "selected" : ""}>${u}</option>`)
            .join("")}
        </select>
      </div>

      <div class="filter-group">
        <label for="filter-turno">Horario</label>
        <select id="filter-turno" class="filter-select">
          <option value="Todos" ${state.filtros.turno === "Todos" ? "selected" : ""}>Todos los horarios</option>
          <option value="Mañana" ${state.filtros.turno === "Mañana" ? "selected" : ""}>Mañana</option>
          <option value="Tarde" ${state.filtros.turno === "Tarde" ? "selected" : ""}>Tarde</option>
        </select>
      </div>
    </section>

    <!-- Listado de Cards de Citas -->
    <section class="cards-grid citas-grid" aria-label="Citas disponibles">
      ${
        citasVisibles.length === 0
          ? `<div class="card"><p>No hay citas disponibles con estos filtros. Prueba cambiando las opciones arriba.</p></div>`
          : citasVisibles
              .map(
                (cita) => `
          <article class="card" data-id="${cita.id}">
            <div>
              <div class="cita-card-top">
                <span class="cita-specialty">${cita.especialidad}</span>
                <!-- Minidiv verde arriba a la derecha con check a la izquierda y "Disponible" -->
                <div class="badge-disponible">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  <span>Disponible</span>
                </div>
              </div>

              <div class="cita-details" style="margin-top: 0.85rem;">
                <div class="cita-info-row">
                  <span aria-hidden="true">📍</span>
                  <span><strong>Ubicación:</strong> ${cita.ubicacion}</span>
                </div>
                <div class="cita-info-row">
                  <span aria-hidden="true">🕒</span>
                  <span><strong>Hora:</strong> ${cita.hora}</span>
                </div>
              </div>
            </div>

            <div class="cita-actions">
              <button type="button" class="btn btn-ghost" data-action="ocultar" data-id="${cita.id}">
                No mostrar
              </button>
              <button type="button" class="btn btn-primary" data-action="agendar" data-id="${cita.id}">
                ${cita.agendada ? "✓ Agendada" : "Agendar"}
              </button>
            </div>
          </article>
        `
              )
              .join("")
      }
    </section>
  `;

  // Eventos de filtros
  document.getElementById("filter-esp").addEventListener("change", (e) => {
    state.filtros.especialidad = e.target.value;
    saveState();
    renderCitasView(container);
  });
  document.getElementById("filter-ubi").addEventListener("change", (e) => {
    state.filtros.ubicacion = e.target.value;
    saveState();
    renderCitasView(container);
  });
  document.getElementById("filter-turno").addEventListener("change", (e) => {
    state.filtros.turno = e.target.value;
    saveState();
    renderCitasView(container);
  });

  // Eventos de tarjetas (No mostrar / Agendar)
  container.querySelectorAll("[data-action='ocultar']").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const cita = state.citas.find((c) => c.id === id);
      if (!cita) return;
      cita.oculta = true;
      saveState();
      renderCitasView(container);

      showToast("Cita ocultada de tu lista.", () => {
        cita.oculta = false;
        saveState();
        renderCitasView(container);
      });
    });
  });

  container.querySelectorAll("[data-action='agendar']").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const cita = state.citas.find((c) => c.id === id);
      if (!cita) return;

      openModal({
        title: "Confirmar Cita Médica",
        bodyHTML: `
          <p>¿Deseas agendar tu atención en <strong>${cita.especialidad}</strong>?</p>
          <p style="margin-top:0.5rem;"><strong>Lugar:</strong> ${cita.ubicacion}</p>
          <p><strong>Horario:</strong> ${cita.hora}</p>
        `,
        footerButtons: [
          { label: "Cancelar", className: "btn-secondary" },
          {
            label: "Sí, confirmar cita",
            className: "btn-primary",
            onClick: () => {
              cita.agendada = true;
              saveState();
              renderCitasView(container);
              showToast(`¡Cita de ${cita.especialidad} agendada con éxito!`);
            }
          }
        ]
      });
    });
  });
}

/* =========================================================
   PANTALLA 2: DOCUMENTOS / RECETAS (CUIDADORES DE FAMILIA)
   ========================================================= */
function renderDocumentosView(container) {
  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Documentos y Recetas</h1>
        <p class="page-subtitle">Sube recetas médicas para que la IA resuma las indicaciones importantes.</p>
      </div>
    </div>

    <!-- Zona de subida de archivo -->
    <section class="upload-box" aria-label="Subir receta médica">
      <strong>Subir nueva receta o indicación médica</strong>
      <div class="upload-controls">
        <input type="text" id="doc-title-input" class="input-text" placeholder="Ej. Receta Geriatría — Mamá" aria-label="Título de la receta">
        <input type="file" id="doc-file-input" accept="image/*,.pdf" class="input-text" aria-label="Seleccionar archivo de receta">
        <button type="button" id="analyze-ai-btn" class="btn btn-primary">
          Analizar con IA
        </button>
      </div>
    </section>

    <!-- Resultado preliminar de IA pendiente de aprobación -->
    ${
      state.borradorIA
        ? `
      <section class="ai-preview-card" aria-label="Resumen generado por IA">
        <span class="ai-badge">✨ Resumen generado por IA — Pendiente de aprobación</span>
        <h2 style="font-size: 1.2rem; margin-bottom: 0.4rem;">${state.borradorIA.titulo}</h2>
        <p class="doc-date" style="margin-bottom: 0.65rem;">Archivo: ${state.borradorIA.archivo} • Fecha: ${state.borradorIA.fechaSubida}</p>
        <ul class="doc-list" style="margin-bottom: 1rem;">
          ${state.borradorIA.items.map((item) => `<li>${item}</li>`).join("")}
        </ul>
        <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
          <button type="button" id="approve-ai-btn" class="btn btn-primary">✓ Aprobar y guardar receta</button>
          <button type="button" id="discard-ai-btn" class="btn btn-secondary">Descartar</button>
        </div>
      </section>
    `
        : ""
    }

    <!-- Cards de Documentos Aprobados -->
    <section class="cards-grid" aria-label="Recetas aprobadas">
      ${state.documentos
        .map((doc) => {
          const previewItems = doc.items.slice(0, 2);
          const hasMore = doc.items.length > 2;
          return `
            <article class="card">
              <div>
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem;">
                  <h2 style="font-size: 1.15rem; font-weight: 800;">${doc.titulo}</h2>
                </div>
                <p class="doc-date" style="margin: 0.3rem 0 0.75rem;">Subido el: ${doc.fechaSubida}</p>
                <ul class="doc-list">
                  ${previewItems.map((item) => `<li>${item}</li>`).join("")}
                </ul>
              </div>
              ${
                hasMore
                  ? `<button type="button" class="ver-mas-btn" data-doc-id="${doc.id}">Ver más...</button>`
                  : ""
              }
            </article>
          `;
        })
        .join("")}
    </section>
  `;

  // Simular análisis de IA al subir archivo
  document.getElementById("analyze-ai-btn").addEventListener("click", () => {
    const titleInput = document.getElementById("doc-title-input").value.trim();
    const fileInput = document.getElementById("doc-file-input");
    const fileName = fileInput.files[0] ? fileInput.files[0].name : "receta_medica_escaneada.pdf";

    const hoy = new Date().toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

    state.borradorIA = {
      id: "doc_" + Date.now(),
      titulo: titleInput || "Receta Médica Analizada",
      archivo: fileName,
      fechaSubida: hoy,
      items: [
        "Atorvastatina 20 mg: 1 tableta por las noches después de cenar.",
        "Vitamina D3 1000 UI: 1 cápsula diaria con el desayuno.",
        "Caminata suave de 20 minutos diarios por la mañana.",
        "Evitar comidas altas en grasas saturadas y frituras."
      ]
    };
    saveState();
    renderDocumentosView(container);
  });

  if (state.borradorIA) {
    document.getElementById("approve-ai-btn").addEventListener("click", () => {
      state.documentos.unshift(state.borradorIA);
      state.borradorIA = null;
      saveState();
      renderDocumentosView(container);
      showToast("Receta aprobada y guardada en el historial.");
    });

    document.getElementById("discard-ai-btn").addEventListener("click", () => {
      state.borradorIA = null;
      saveState();
      renderDocumentosView(container);
    });
  }

  // Modal "Ver más..." con detalle completo de la receta y fecha subida
  container.querySelectorAll(".ver-mas-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const doc = state.documentos.find((d) => d.id === btn.dataset.docId);
      if (!doc) return;

      openModal({
        title: doc.titulo,
        bodyHTML: `
          <p class="doc-date" style="margin-bottom: 0.85rem;">📅 Fecha de subida: <strong>${doc.fechaSubida}</strong></p>
          <p style="font-weight: 700; margin-bottom: 0.5rem;">Indicaciones médicas completas:</p>
          <ul class="doc-list">
            ${doc.items.map((item) => `<li>${item}</li>`).join("")}
          </ul>
        `,
        footerButtons: [{ label: "Cerrar", className: "btn-primary" }]
      });
    });
  });
}

/* =========================================================
   PANTALLA 3: CAMPAÑAS (PROMOTORA DE SALUD)
   ========================================================= */
function renderCampanasView(container) {
  const c = state.campana;

  if (c.eliminada) {
    container.innerHTML = `
      <div class="page-header">
        <h1 class="page-title">Campañas</h1>
      </div>
      <div class="card">
        <p>La campaña preventiva ha sido eliminada.</p>
        <button type="button" id="restore-campaign-btn" class="btn btn-primary" style="align-self: flex-start;">
          Restaurar campaña de demostración
        </button>
      </div>
    `;
    document.getElementById("restore-campaign-btn").addEventListener("click", () => {
      state.campana.eliminada = false;
      saveState();
      renderCampanasView(container);
    });
    return;
  }

  const porcentaje = Math.min(100, Math.round((c.registrados / c.meta) * 100));

  container.innerHTML = `
    <!-- Arriba izquierda: "Campañas" | Arriba derecha: Botón rojo con tachito "Eliminar campaña" -->
    <div class="page-header">
      <h1 class="page-title">Campañas</h1>
      <button type="button" id="delete-campaign-btn" class="btn btn-danger">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          <line x1="10" y1="11" x2="10" y2="17"></line>
          <line x1="14" y1="11" x2="14" y2="17"></line>
        </svg>
        <span>Eliminar campaña</span>
      </button>
    </div>

    <div class="campaign-layout">
      <!-- Información de la campaña subida por la promotora -->
      <article class="campaign-desc-card">
        <h2 class="campaign-name">${c.titulo}</h2>
        <p>${c.descripcion}</p>
      </article>

      <!-- Card de seguimiento con barra de progreso -->
      <aside class="tracking-card" aria-label="Seguimiento de campaña">
        <h3 style="font-size: 1.15rem; font-weight: 800;">Seguimiento de Campaña</h3>

        <div class="progress-stats">
          <span>Pacientes registrados</span>
          <span class="progress-big-num">${c.registrados} / ${c.meta}</span>
        </div>

        <div class="progress-track" role="progressbar" aria-valuenow="${c.registrados}" aria-valuemin="0" aria-valuemax="${c.meta}" aria-label="Progreso de pacientes registrados">
          <div class="progress-fill ${porcentaje >= 85 ? "near-goal" : ""}" style="width: ${porcentaje}%;"></div>
        </div>

        <p style="font-size: 0.92rem; color: var(--text-muted);">
          Avance actual: <strong>${porcentaje}%</strong> de la meta comunitaria alcanzada.
        </p>

        <button type="button" id="add-patient-btn" class="btn btn-primary" ${c.registrados >= c.meta ? "disabled" : ""}>
          + Registrar nuevo paciente
        </button>
      </aside>
    </div>
  `;

  document.getElementById("add-patient-btn").addEventListener("click", () => {
    if (state.campana.registrados < state.campana.meta) {
      state.campana.registrados += 1;
      saveState();
      renderCampanasView(container);
      showToast("Paciente registrado en la campaña.");
    }
  });

  document.getElementById("delete-campaign-btn").addEventListener("click", () => {
    openModal({
      title: "Eliminar campaña",
      bodyHTML: `<p>¿Estás segura de que deseas eliminar <strong>"${c.titulo}"</strong>? Esta acción quitará la campaña de la vista pública.</p>`,
      footerButtons: [
        { label: "Cancelar", className: "btn-secondary" },
        {
          label: "Sí, eliminar campaña",
          className: "btn-danger",
          onClick: () => {
            state.campana.eliminada = true;
            saveState();
            renderCampanasView(container);
            showToast("Campaña eliminada.");
          }
        }
      ]
    });
  });
}

/* =========================================================
   PANTALLA 4: PERFIL Y ACCESIBILIDAD
   ========================================================= */
function renderPerfilView(container) {
  const isLarge = document.documentElement.classList.contains("large-text");
  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Mi Perfil</h1>
    </div>
    <div class="card" style="max-width: 600px;">
      <h2 style="font-size: 1.25rem;">Preferencias de Lectura e Inclusión</h2>
      <p>Ajusta el tamaño del texto para facilitar la lectura en toda la plataforma Salud Cerca.</p>
      <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
        <button type="button" id="perfil-font-btn" class="btn btn-primary">
          ${isLarge ? "Usar tamaño de letra normal" : "Activar letra grande (Adulto Mayor)"}
        </button>
        <button type="button" id="perfil-reset-btn" class="btn btn-secondary">
          Reiniciar datos de demostración
        </button>
      </div>
    </div>
  `;

  document.getElementById("perfil-font-btn").addEventListener("click", () => {
    document.documentElement.classList.toggle("large-text");
    renderPerfilView(container);
  });

  document.getElementById("perfil-reset-btn").addEventListener("click", () => {
    state = structuredClone(DEFAULT_STATE);
    saveState();
    showToast("Datos restaurados al estado inicial.");
  });
}

/* =========================================================
   ENRUTADOR HASH (COMPATIBLE CON GITHUB PAGES)
   ========================================================= */
const ROUTES = {
  citas: renderCitasView,
  documentos: renderDocumentosView,
  campanas: renderCampanasView,
  perfil: renderPerfilView
};

function router() {
  const rawHash = window.location.hash.replace("#", "").toLowerCase();
  const routeName = ROUTES[rawHash] ? rawHash : "citas";

  // Actualizar estado activo en enlaces de navegación (Desktop y Mobile)
  document.querySelectorAll("[data-route]").forEach((link) => {
    if (link.dataset.route === routeName) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  // Cerrar menú hamburguesa móvil si estaba abierto
  const drawer = document.getElementById("mobile-drawer");
  const menuBtn = document.getElementById("mobile-menu-btn");
  drawer.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");

  // Renderizar vista
  const mainContainer = document.getElementById("app-content");
  ROUTES[routeName](mainContainer);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Eventos globales de Header Mobile
document.getElementById("mobile-menu-btn").addEventListener("click", (e) => {
  const drawer = document.getElementById("mobile-drawer");
  const isHidden = drawer.hidden;
  drawer.hidden = !isHidden;
  e.currentTarget.setAttribute("aria-expanded", String(isHidden));
});

document.getElementById("toggle-font-btn").addEventListener("click", () => {
  document.documentElement.classList.toggle("large-text");
});

document.getElementById("reset-demo-btn").addEventListener("click", () => {
  state = structuredClone(DEFAULT_STATE);
  saveState();
  router();
  showToast("Datos de prueba restaurados.");
});

window.addEventListener("hashchange", router);
window.addEventListener("DOMContentLoaded", router);