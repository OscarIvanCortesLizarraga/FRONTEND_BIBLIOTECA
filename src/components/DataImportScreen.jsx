import { useEffect, useRef, useState } from 'react';
import { apiRequest, buildAuthHeaders } from '../utils';
import excelHeaderIcon from '../imagenes/excel-header.png';
import excelUploadIcon from '../imagenes/excel-upload.png';
import './DataImportScreen.css';

// URL base de API para solicitudes de importación de archivos.
const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://107.20.29.134/api').replace(/\/$/, '');

// Iconos SVG (sin dependencias) para mantener el estilo institucional.
function UploadIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 16V4m0 0 4 4m-4-4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function InfoIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
      <path d="M12 11v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="7.75" r="1.15" fill="currentColor" />
    </svg>
  );
}

function UsersIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="9" cy="8" r="3.2" stroke="currentColor" strokeWidth="2" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 19a5.5 5.5 0 0 0-3-4.9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function SearchIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function UserPlusIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="9" cy="8" r="3.2" stroke="currentColor" strokeWidth="2" />
      <path d="M3.5 19a5.5 5.5 0 0 1 10.2-2.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M18 14v6m3-3h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function RefreshIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 11a8 8 0 1 0-.7 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M20 4v5h-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Vista admin para importar personal por Excel y gestionar eliminaciones.
function DataImportScreen() {
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [staff, setStaff] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffError, setStaffError] = useState('');
  const [staffPage, setStaffPage] = useState(1);
  const STAFF_PAGE_SIZE = 20;
  const [deletingKey, setDeletingKey] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [manualFormOpen, setManualFormOpen] = useState(false);
  const [manualType, setManualType] = useState('Alumno');
  const [manualName, setManualName] = useState('');
  const [manualIdentifier, setManualIdentifier] = useState('');
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualError, setManualError] = useState('');
  const [manualSuccess, setManualSuccess] = useState('');
  const manualNameInputRef = useRef(null);
  const manualIdentifierInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const isSearchActive = searchTerm.trim().length > 0;

  const normalizeSearchValue = (value) => String(value || '').trim().toUpperCase().replace(/[\s-]/g, '');

  const filteredStaff = (() => {
    // Prioriza coincidencias exactas, luego prefijo y después coincidencias parciales.
    const query = normalizeSearchValue(searchTerm);

    if (!query) {
      return [];
    }

    const exactMatches = staff.filter((item) => normalizeSearchValue(item.matricula) === query);
    if (exactMatches.length > 0) {
      return exactMatches;
    }

    const prefixMatches = staff.filter((item) => normalizeSearchValue(item.matricula).startsWith(query));
    if (prefixMatches.length > 0) {
      return prefixMatches;
    }

    return staff.filter((item) => normalizeSearchValue(item.matricula).includes(query));
  })();

  const loadStaff = async () => {
    // Consulta listado actual de personal (alumnos y profesores).
    try {
      setStaffLoading(true);
      setStaffError('');

      const payload = await apiRequest('/personal');

      setStaff(Array.isArray(payload) ? payload : []);
    } catch (requestError) {
      setStaffError(requestError.message || 'No se pudo cargar el personal');
    } finally {
      setStaffLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  useEffect(() => {
    if (!manualFormOpen) {
      return;
    }

    manualNameInputRef.current?.focus();
  }, [manualFormOpen]);

  // Resetear la página cuando cambie la búsqueda o la lista de personal
  useEffect(() => {
    setStaffPage(1);
  }, [searchTerm, staff]);

  // Valida y asigna un archivo (usado por selección manual y arrastrar/soltar).
  const acceptFile = (candidate) => {
    if (!candidate) {
      return;
    }
    const isExcel = /\.(xlsx|xls)$/i.test(candidate.name);
    if (!isExcel) {
      setError('Formato no válido. Usa un archivo .xlsx o .xls.');
      return;
    }
    setError('');
    setFile(candidate);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    // Solo desactiva cuando el cursor sale realmente del recuadro.
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const dropped = event.dataTransfer?.files?.[0];
    acceptFile(dropped);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!file) {
      setError('Selecciona un archivo Excel primero.');
      return;
    }

    try {
      // Envía archivo Excel como multipart/form-data al backend.
      setLoading(true);
      setError('');
      setResult(null);

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_BASE_URL}/importar-excel`, {
        method: 'POST',
        headers: buildAuthHeaders(),
        body: formData,
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(payload?.message || `Error ${response.status}`);
      }

      setResult(payload?.summary || null);
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await loadStaff();
    } catch (requestError) {
      setError(requestError.message || 'No se pudo importar el archivo');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) {
      return;
    }

    const staffKey = `${pendingDelete.tipo}-${pendingDelete.matricula}`;

    try {
      // Elimina persona seleccionada. El backend ahora evita borrar registros asociados a menos que se indique ?cascade=true.
      setDeletingKey(staffKey);
      setStaffError('');

      // Llamada por defecto sin cascade: si tiene registros asociados, el backend responderá 409.
      await apiRequest(`/personal`, {
        method: 'DELETE',
        body: JSON.stringify({
          tipo: pendingDelete.tipo,
          matricula: pendingDelete.matricula,
        }),
      });

      await loadStaff();
      setPendingDelete(null);
    } catch (requestError) {
      setStaffError(requestError.message || 'No se pudo eliminar el personal');
    } finally {
      setDeletingKey('');
    }
  };

  const openManualForm = () => {
    setManualError('');
    setManualSuccess('');
    setPendingDelete(null);
    setManualFormOpen(true);
  };

  const closeManualForm = () => {
    setManualFormOpen(false);
    setManualError('');
    setManualSuccess('');
    setManualName('');
    setManualIdentifier('');
    setManualType('Alumno');
  };

  const handleManualContinue = () => {
    setManualSuccess('');
    setManualError('');
    setManualName('');
    setManualIdentifier('');
    manualNameInputRef.current?.focus();
  };

  const handleManualSubmit = async (event) => {
    event.preventDefault();

    const cleanName = manualName.trim().replace(/\s+/g, ' ');
    const cleanIdentifier = manualIdentifier.trim();

    if (!cleanName) {
      setManualError('Ingresa el nombre completo.');
      manualNameInputRef.current?.focus();
      return;
    }

    if (!cleanIdentifier) {
      setManualError(manualType === 'Alumno'
        ? 'Ingresa la matricula del alumno.'
        : 'Ingresa el no. empleado del profesor.');
      manualIdentifierInputRef.current?.focus();
      return;
    }

    try {
      setManualSubmitting(true);
      setManualError('');
      setManualSuccess('');

      const payload = await apiRequest('/personal', {
        method: 'POST',
        body: JSON.stringify({
          tipo: manualType,
          nombre: cleanName,
          matricula: cleanIdentifier,
        }),
      });

      setManualSuccess(payload?.message || 'Registro guardado correctamente.');
      setManualName('');
      setManualIdentifier('');
      await loadStaff();
    } catch (requestError) {
      setManualError(requestError.message || 'No se pudo registrar el personal');
    } finally {
      setManualSubmitting(false);
    }
  };

  // Mostrar solo insertados/actualizados: no mostrarmos eliminados en el resumen
  const studentChanges = (Number(result?.studentsInserted) || 0) + (Number(result?.studentsUpdated) || 0);
  const teacherChanges = (Number(result?.teachersInserted) || 0) + (Number(result?.teachersUpdated) || 0);
  const showStudentStats = studentChanges > 0;
  const showTeacherStats = teacherChanges > 0;

  return (
    <section className="import-page">
      <article className="overview-panel import-card">
        <div className="import-header">
          <span className="pill soft">Administrador</span>
          <div className="import-header-main">
            <span className="import-header-icon" aria-hidden="true">
              <img src={excelHeaderIcon} alt="" className="import-header-excel" />
            </span>
            <div className="import-header-text">
              <h2>Carga de personal desde Excel</h2>
              <p>Actualiza la lista de alumnos y profesores de forma rápida y segura.</p>
            </div>
          </div>
        </div>

        <form className="import-form" onSubmit={handleSubmit}>
          <div
            className={`import-dropzone${file ? ' has-file' : ''}${isDragging ? ' is-dragging' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragEnter={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="import-file-input"
              onChange={(event) => acceptFile(event.target.files?.[0] || null)}
            />

            <span className="dropzone-icon" aria-hidden="true">
              <img src={excelUploadIcon} alt="" className="dropzone-excel" />
            </span>

            <p className="dropzone-title">
              {isDragging
                ? 'Suelta el archivo aquí'
                : file
                  ? file.name
                  : 'Selecciona o arrastra un archivo Excel para importar'}
            </p>
            <p className="dropzone-sub">Formatos soportados: .xlsx, .xls</p>

            <button
              type="submit"
              className="primary-button dropzone-submit"
              disabled={loading}
              onClick={(event) => event.stopPropagation()}
            >
              <UploadIcon className="button-icon" />
              {loading ? 'Importando...' : 'Subir e importar'}
            </button>
          </div>
        </form>

        <div className="import-info-bar">
          <span className="import-info-icon" aria-hidden="true">
            <InfoIcon className="import-info-svg" />
          </span>
          <div className="import-info-content">
            <p>
              <strong>Encabezados esperados:</strong>
              <span className="info-group">
                Alumnos: <span className="info-chip">EXPEDIENTE, ESTUDIANTE</span>
              </span>
              <span className="info-divider" aria-hidden="true" />
              <span className="info-group">
                Profesores: <span className="info-chip">NO. EMPLEADO, NOMBRE</span>
              </span>
            </p>
            <p>
              También se aceptan:
              <span className="info-chip subtle">tipo_usuario</span>
              <span className="info-chip subtle">matricula</span>
              <span className="info-chip subtle">no_empleado</span>
            </p>
          </div>
        </div>

        {error ? <p className="feedback error">{error}</p> : null}

        {result ? (
          <div className="import-result">
            <h3>Resultado de importación</h3>
            <div className="import-stats">
              <span>Filas leídas: {result.processed}</span>
              {showStudentStats ? <span>Alumnos nuevos: {result.studentsInserted}</span> : null}
              {showStudentStats ? <span>Alumnos actualizados: {result.studentsUpdated}</span> : null}
              {showTeacherStats ? <span>Profesores nuevos: {result.teachersInserted}</span> : null}
              {showTeacherStats ? <span>Profesores actualizados: {result.teachersUpdated}</span> : null}
              <span>Filas omitidas: {result.skipped}</span>
            </div>

            {Array.isArray(result.errors) && result.errors.length > 0 ? (
              <div className="import-errors">
                <h4>Observaciones</h4>
                <ul>
                  {result.errors.map((item, index) => (
                    <li key={`${item}-${index}`}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="staff-section">
          <div className="staff-section-header">
            <h3 className="staff-section-title">
              
              Personal registrado
            </h3>
            <div className="staff-tools">
              <div className="staff-search-wrap">
                <SearchIcon className="staff-search-icon" />
                <input
                  type="text"
                  className="staff-search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Buscar por matrícula o no. empleado..."
                />
              </div>
              <button type="button" className="secondary-button" onClick={openManualForm}>
                <UserPlusIcon className="button-icon" />
                Agregar manualmente
              </button>
              <button type="button" className="secondary-button" onClick={loadStaff} disabled={staffLoading}>
                <RefreshIcon className="button-icon" />
                {staffLoading ? 'Actualizando...' : ''}
              </button>
            </div>
          </div>

          {staffError ? <p className="feedback error">{staffError}</p> : null}

          {!isSearchActive ? (
            <div className="staff-empty-state">
              <span className="staff-empty-icon" aria-hidden="true">
                <UsersIcon className="staff-empty-svg" />
              </span>
              <p className="staff-empty-title">Escribe una matrícula o no. empleado para desplegar resultados</p>
              <p className="staff-empty-sub">Aquí aparecerá el personal registrado.</p>
            </div>
          ) : (
            <div>
              <div className="staff-table-wrapper">
                <table className="staff-table">
                  <thead>
                    <tr>
                      <th>Tipo</th>
                      <th>Nombre</th>
                      <th>Matricula / No. empleado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStaff.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="table-empty">
                          {staffLoading
                            ? 'Cargando personal...'
                            : 'No hay coincidencias para la matricula capturada.'}
                        </td>
                      </tr>
                    ) : (
                      (() => {
                        const total = filteredStaff.length;
                        const totalPages = Math.max(1, Math.ceil(total / STAFF_PAGE_SIZE));
                        const page = Math.min(Math.max(1, staffPage), totalPages);
                        const start = (page - 1) * STAFF_PAGE_SIZE;
                        const paged = filteredStaff.slice(start, start + STAFF_PAGE_SIZE);

                        return paged.map((item) => {
                          const staffKey = `${item.tipo}-${item.matricula}`;
                          return (
                            <tr key={staffKey}>
                              <td data-label="Tipo">{item.tipo}</td>
                              <td data-label="Nombre">{item.nombre}</td>
                              <td data-label="Matricula / No. empleado">{item.matricula}</td>
                              <td data-label="Acciones" className="staff-actions-cell">
                                <button
                                  type="button"
                                  className="danger-button"
                                  onClick={() => setPendingDelete(item)}
                                  disabled={deletingKey === staffKey}
                                >
                                  {deletingKey === staffKey ? 'Eliminando...' : 'Eliminar'}
                                </button>
                              </td>
                            </tr>
                          );
                        });
                      })()
                    )}
                  </tbody>
                </table>
              </div>
              {filteredStaff.length > STAFF_PAGE_SIZE ? (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12, alignItems: 'center' }}>
                  <button className="secondary-button" type="button" disabled={staffPage === 1} onClick={() => setStaffPage((p) => Math.max(1, p - 1))}>Anterior</button>
                  <div style={{ color: '#4d5771' }}>Página {Math.min(Math.max(1, staffPage), Math.ceil(filteredStaff.length / STAFF_PAGE_SIZE))} de {Math.ceil(filteredStaff.length / STAFF_PAGE_SIZE)}</div>
                  <button className="secondary-button" type="button" disabled={staffPage >= Math.ceil(filteredStaff.length / STAFF_PAGE_SIZE)} onClick={() => setStaffPage((p) => p + 1)}>Siguiente</button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {pendingDelete ? (
          <div className="confirm-overlay" onClick={() => setPendingDelete(null)}>
            <div className="confirm-modal" onClick={(event) => event.stopPropagation()}>
              <p className="confirm-message">Eliminar registro de personal</p>
              <p className="confirm-person">{pendingDelete.nombre} ({pendingDelete.tipo} - {pendingDelete.matricula})</p>
              <p className="confirm-note">Se eliminará su información personal, pero sus registros de entrada/salida se conservarán en el historial.</p>
              <div className="confirm-actions">
                <button type="button" className="secondary-button" onClick={() => setPendingDelete(null)}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="danger-button"
                  onClick={handleDelete}
                  disabled={deletingKey === `${pendingDelete.tipo}-${pendingDelete.matricula}`}
                >
                  {deletingKey === `${pendingDelete.tipo}-${pendingDelete.matricula}` ? 'Eliminando...' : 'Si, eliminar'}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {manualFormOpen ? (
          <div className="confirm-overlay" onClick={closeManualForm}>
            <div className="confirm-modal manual-form-modal" onClick={(event) => event.stopPropagation()}>
              <p className="confirm-message">Registrar personal manualmente</p>

              {manualSuccess ? (
                <div className="manual-success-state" role="status" aria-live="polite">
                  <div className="manual-success-icon" aria-hidden="true">✓</div>
                  <h4>Registro guardado</h4>
                  <p>{manualSuccess}</p>
                  <div className="confirm-actions">
                    <button type="button" className="secondary-button" onClick={closeManualForm}>
                      Cerrar
                    </button>
                    <button type="button" className="primary-button" onClick={handleManualContinue}>
                      Seguir registrando
                    </button>
                  </div>
                </div>
              ) : (
                <form className="manual-form" onSubmit={handleManualSubmit}>
                  <p className="manual-form-intro">
                    Completa los datos para registrar personal sin usar archivo Excel.
                  </p>

                  <label className="manual-field">
                    <span>Tipo de usuario</span>
                    <select
                      value={manualType}
                      onChange={(event) => setManualType(event.target.value)}
                      disabled={manualSubmitting}
                    >
                      <option value="Alumno">Alumno</option>
                      <option value="Profesor">Profesor</option>
                    </select>
                  </label>

                  <label className="manual-field">
                    <span>Nombre completo</span>
                    <input
                      ref={manualNameInputRef}
                      type="text"
                      value={manualName}
                      onChange={(event) => setManualName(event.target.value.toUpperCase())}
                      placeholder={manualType === 'Alumno'
                        ? 'Ej. PEREZ LOPEZ JUAN'
                        : 'Ej. RODRIGUEZ MEJIA MARIA'}
                      disabled={manualSubmitting}
                    />
                  </label>

                  <label className="manual-field">
                    <span>{manualType === 'Alumno' ? 'Matricula' : 'No. empleado'}</span>
                    <input
                      ref={manualIdentifierInputRef}
                      type="text"
                      value={manualIdentifier}
                      onChange={(event) => setManualIdentifier(event.target.value)}
                      placeholder={manualType === 'Alumno' ? 'Ej. 2023001234' : 'Ej. 145'}
                      disabled={manualSubmitting}
                    />
                  </label>

                  {manualError ? <p className="feedback error">{manualError}</p> : null}

                  <div className="confirm-actions">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={closeManualForm}
                      disabled={manualSubmitting}
                    >
                      Cerrar
                    </button>
                    <button type="submit" className="primary-button" disabled={manualSubmitting}>
                      {manualSubmitting ? 'Guardando...' : 'Guardar registro'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        ) : null}
      </article>
    </section>
  );
}

export default DataImportScreen;
