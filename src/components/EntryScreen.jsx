import React from 'react';
import EntryForm from './EntryForm';
import '../styles.css';
import './EntryScreen.css';
import { useLibraryRecords } from '../lib/context';

// Contenedor de la pantalla de entradas: muestra formulario e instrucciones.
export default function EntryScreenWrapper() {
  const { setRecords } = useLibraryRecords();

  return (
    <section className="form-layout">
      <EntryForm onCreated={(created) => {
        // Inserta o actualiza el registro recién creado en el estado compartido.
        if (!created) return;
        setRecords((current) => {
          const exists = current.some((r) => r.id === created.id);
          return exists ? current.map((r) => (r.id === created.id ? created : r)) : [created, ...current];
        });
      }} />

      <article className="side-note">
        <h3>Instrucciones</h3>
        <p>Sigue estos pasos simples para registrar tu entrada a la biblioteca:</p>
        <ol className="instruction-steps">
          <li>Introduce tu matricula o numero de identificacion.</li>
          <li>El sistema detecta automaticamente si corresponde a alumno o profesor.</li>
          <li>Revisa los datos y pulsa el botón <strong>Registrar entrada</strong>.</li>
          <li>Espera la confirmación en pantalla; tu registro quedará guardado con fecha y hora.</li>
        </ol>
      </article>
    </section>
  );
}
