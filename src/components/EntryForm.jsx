import React, { useEffect, useState } from 'react';
import { useLibraryRecords } from '../lib/context';
import { apiRequest as apiRequestFromUtils } from '../utils';
import '../styles.css';
import './EntryForm.css';

// Formulario para registrar entradas de alumnos/profesores por matrícula.
export default function EntryForm({ onCreated }) {
  const [matricula, setMatricula] = useState('');
  const [reasonId, setReasonId] = useState('');
  const [motives, setMotives] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [modal, setModal] = useState({ open: false, type: '', text: '' });
  const [reasonError, setReasonError] = useState('');
  const { records } = useLibraryRecords();

  useEffect(() => {
    // Carga el catálogo de motivos para poblar el select inicial.
    async function loadOptions() {
      try {
        const motivesData = await apiRequestFromUtils('/motivos');
        setMotives(motivesData || []);
        // Default to empty so user must pick a motivo explicitly
        setReasonId('');
      } catch (requestError) {
        setMessage(requestError.message || String(requestError));
      }
    }

    loadOptions();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedMatricula = matricula.trim();

    if (!trimmedMatricula) {
      setSubmitted(false);
      setModal({ open: true, type: 'error', text: 'Escribe una matricula para continuar.' });
      return;
    }

    if (!reasonId) {
      setSubmitted(false);
      setReasonError('Debes seleccionar un motivo de visita');
      setModal({ open: true, type: 'error', text: 'Selecciona un motivo de visita antes de continuar.' });
      return;
    }

    // Evita doble entrada activa para la misma persona en el día actual.
    const existingActive = records?.find((r) => {
      if (String(r.matricula).trim().toUpperCase() !== String(trimmedMatricula).trim().toUpperCase() || r.exitTime) {
        return false;
      }
      const entryDate = new Date(r.entryTime);
      const now = new Date();
      return (
        entryDate.getFullYear() === now.getFullYear() &&
        entryDate.getMonth() === now.getMonth() &&
        entryDate.getDate() === now.getDate()
      );
    });

    if (existingActive) {
      setSubmitted(false);
      setModal({ open: true, type: 'error', text: 'Ya hay una entrada activa hoy con esa matricula. Marca la salida antes de registrar otra entrada.' });
      return;
    }

    try {
      // Envía la nueva entrada al backend.
      const payload = {
        matricula: trimmedMatricula,
        id_motivo: reasonId ? Number(reasonId) : null,
      };

      const createdRecord = await apiRequestFromUtils('/entradas', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setSubmitted(true);
      setMessage('Entrada registrada correctamente.');
      setModal({ open: true, type: 'success', text: `Bienvenido ${createdRecord?.type || 'Usuario'}` });
      setMatricula('');

      if (onCreated) onCreated(createdRecord);
    } catch (requestError) {
      setSubmitted(false);
      const errText = requestError?.message || 'No fue posible registrar la entrada en este momento.';
      setMessage('');
      setModal({ open: true, type: 'error', text: errText });
    }
  };

  const closeModalAndReset = () => {
    // Limpia estado visual del modal y prepara el formulario para un nuevo registro.
    setModal({ open: false, type: '', text: '' });
    setMatricula('');
    setSubmitted(false);
    setMessage('');
    // reset reasonId to empty so user must pick motivo again
    setReasonId('');
    setReasonError('');
  };

  return (
    <article className="form-card">
      <div className="form-card-header">
        <span className="pill">Entrada</span>
        <h2>Registro de ingreso</h2>
        <p>Captura la matricula y el sistema detectara automaticamente si es alumno o profesor.</p>
      </div>

      <form className="entry-form" onSubmit={handleSubmit}>
        <label>
          Matricula/No.Empleado
          <input
            value={matricula}
            onChange={(event) => setMatricula(event.target.value)}
            placeholder="Escribe tu matricula o No. de empleado"
          />
        </label>

        {reasonError ? <p className="feedback error">{reasonError}</p> : null}

        <label>
          Motivo de visita
          <select value={reasonId} onChange={(event) => { setReasonId(event.target.value); setReasonError(''); }}>
            {motives.length === 0 ? (
              <option value="">No hay motivos disponibles</option>
            ) : (
              <>
                <option value="" disabled>Selecciona un motivo...</option>
                {motives.map((motivo) => {
              const id = motivo.Id_motivo ?? motivo.id;

              return (
                <option key={id} value={id}>
                  {motivo.Descripcion ?? motivo.descripcion ?? `Motivo ${id}`}
                </option>
              );
                })}
              </>
            )}
          </select>
        </label>

        <button className="primary-button full-width" type="submit">
          Registrar entrada
        </button>
      </form>

      {submitted ? (
        <div className="feedback success-box">
          <p>{message}</p>
        </div>
      ) : (
        <p className="feedback">{message || 'Completa el formulario para guardar tu registro.'}</p>
      )}

      {modal.open ? (
        <div className="modal-overlay" onClick={closeModalAndReset}>
          <div className={`modal-box ${modal.type === 'error' ? 'modal-error' : 'modal-success'}`} onClick={(e) => e.stopPropagation()}>
            <p>{modal.text}</p>
            <button type="button" className="modal-close" onClick={closeModalAndReset}>Cerrar</button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
