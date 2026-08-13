import React, { useState } from 'react';
import { apiRequest } from '../utils';
import '../styles.css';
import './ExitScreen.css';
import { useLibraryRecords } from '../lib/context';

// Pantalla para registrar salida de una entrada activa.
export default function ExitScreen() {
  const [matricula, setMatricula] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [modal, setModal] = useState({ open: false, type: '', text: '' });
  const { setRecords } = useLibraryRecords();

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedMatricula = matricula.trim();

    if (!trimmedMatricula) {
      setSubmitted(false);
      setModal({ open: true, type: 'error', text: 'Escribe una matrícula para buscar una entrada activa.' });
      return;
    }

    try {
      // Busca la entrada activa y registra su salida en backend.
      const payload = { matricula: trimmedMatricula };

      const response = await apiRequest('/salidas', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (response?.record) {
        // Sincroniza el registro actualizado en el estado compartido.
        setRecords((currentRecords) => {
          const exists = currentRecords.some((record) => record.id === response.record.id);
          return exists
            ? currentRecords.map((record) => (record.id === response.record.id ? response.record : record))
            : [response.record, ...currentRecords];
        });
      }

      setSubmitted(true);
      setMessage('Salida registrada correctamente.');
      setModal({ open: true, type: 'success', text: 'Gracias por visitar la Biblioteca UTSLRC' });
      setMatricula('');
    } catch (requestError) {
      setSubmitted(false);
      const errText = requestError?.message || 'Error al registrar la salida.';
      setMessage('');
      setModal({ open: true, type: 'error', text: errText });
    }
  };

  const closeModalAndReset = () => {
    // Reinicia formulario y mensajes después de cerrar modal.
    setModal({ open: false, type: '', text: '' });
    setMatricula('');
    setSubmitted(false);
    setMessage('');
  };

  return (
    <section className="form-layout">
      <article className="form-card">
        <div className="form-card-header">
          <span className="pill alt">Salida</span>
          <h2>Registro de salida</h2>
          <p>Solo se vuelve a capturar la matrícula para marcar la salida.</p>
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

          <button className="primary-button full-width" type="submit">
            Registrar salida
          </button>
        </form>

        <p className={submitted ? 'feedback success' : 'feedback'}>{message || 'Inserta tu matrícula y pulsa Registrar salida.'}</p>

        {modal.open ? (
          <div className="modal-overlay" onClick={closeModalAndReset}>
            <div className={`modal-box ${modal.type === 'error' ? 'modal-error' : 'modal-success'}`} onClick={(e) => e.stopPropagation()}>
              <p>{modal.text}</p>
              <button type="button" className="modal-close" onClick={closeModalAndReset}>Cerrar</button>
            </div>
          </div>
        ) : null}
      </article>

      <article className="side-note">
        <h3>Instrucciones</h3>
        <p>Registra tu salida usando la misma matrícula con la que entraste:</p>
        <ol className="instruction-steps">
          <li>Introduce tu matrícula en el campo.</li>
          <li>Pulsa el botón <strong>Registrar salida</strong>.</li>
          <li>Espera la confirmación en pantalla.</li>
        </ol>
      </article>
    </section>
  );
}
