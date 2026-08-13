import React from 'react';
import { useLibraryRecords } from '../lib/context';
import '../styles.css';
import './Overview.css';

// Panel de resumen rápido con métricas del día actual.
export default function Overview() {
  const { records = [], loading } = useLibraryRecords();

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const entriesToday = records.filter((r) => r.dateKey === todayKey).length;
  const exitsCount = records.filter((r) => {
    if (!r.exitTime) return false;

    const exitDate = new Date(r.exitTime);
    return (
      exitDate.getFullYear() === today.getFullYear() &&
      exitDate.getMonth() === today.getMonth() &&
      exitDate.getDate() === today.getDate()
    );
  }).length;

  return (
    <section className="home-dashboard">
      <article className="overview-panel intro-panel">
        <span className="pill soft">Inicio</span>
        <h2>Control de acceso para biblioteca</h2>
      
        <p className="intro-text">
          Bienvenido al control de acceso.
          aquí puedes consultar de manera rápida el estado actual de la biblioteca y cómo
          registrar tu entrada o salida. Para marcar tu ingreso o egreso, utiliza las
          opciones <strong>Entradas</strong> o <strong>Salidas</strong> en el menú lateral.
        </p>

        <div className="quick-steps">
          <h4>Pasos rápidos</h4>
          <ul>
            <li>Escribe tu matrícula en el campo correspondiente.</li>
            <li>Selecciona el motivo de tu visita.</li>
            <li>Presiona <em>Registrar entrada</em> o <em>Registrar salida</em> según corresponda.</li>
          </ul>
          <p style={{ marginTop: 8, fontSize: '0.95rem', color: '#4d5771' }}>
            Tus datos se usan únicamente para control de acceso y estadística interna; no se comparten públicamente.
          </p>
        </div>
      </article>

      <div className="overview-cards">
        <article className="overview-panel stat-card">
          <h3>Horario</h3>
          <p>Lunes a viernes</p>
          <strong>7:00 - 22:00</strong>
        </article>
        <article className="overview-panel stat-card">
          <h3>Entradas a biblioteca</h3>
          <p>Entradas hoy</p>
          <strong>Entradas: {loading ? '...' : entriesToday}</strong>
        </article>
        <article className="overview-panel stat-card">
          <h3>Salidas de biblioteca</h3>
          <p>Salidas hoy</p>
          <strong>Salidas: {loading ? '...' : exitsCount}</strong>
        </article>
      </div>
    </section>
  );
}
