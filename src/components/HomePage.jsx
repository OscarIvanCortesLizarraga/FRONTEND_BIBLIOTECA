import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import logo1 from "../imagenes/UTSLRC.png";
import logo2 from "../imagenes/BIS.png";
import "../styles.css";
import "./HomePage.css";
import { apiRequest } from "../utils";

// Pantalla de bienvenida con resumen rápido de actividad de biblioteca.
export default function HomePage({ isAdminAuthenticated = false }) {
  const [entries, setEntries] = useState(0);
  const [exits, setExits] = useState(0);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    // Consulta registros para construir estadísticas visibles en el hero.
    async function loadStats() {
      try {
        setLoading(true);
        const data = await apiRequest("/entradas");

        if (cancelled) return;

        const total = Array.isArray(data) ? data.length : 0;
        const exited = Array.isArray(data)
          ? data.filter((r) => r.status === "outside").length
          : 0;
        const inside = Array.isArray(data)
          ? data.filter((r) => r.status === "inside").length
          : 0;

        setEntries(total);
        setExits(exited);
        setActive(inside);
      } catch (err) {
        console.warn("No se pudieron cargar estadísticas:", err.message || err);
        setEntries(0);
        setExits(0);
        setActive(0);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadStats();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="home-page">
      <header className="top-brand-bar">
        <div className="brand-group">
          <div className="brand-mark">
            <Link to="/" className="brand-link">
              <img src={logo1} alt="Logo1" className="brand-logo" />
            </Link>
            <img
              src={logo2}
              alt="Logo2"
              className="brand-logo brand-logo-secondary"
            />
          </div>
          <div className="brand-title">
            <Link to="/" className="brand-text">
              Biblioteca UTSLRC
            </Link>
          </div>
        </div>

        <div className="home-actions">
          <Link className="ghost-button" to={isAdminAuthenticated ? '/admin/lista' : '/login'}>
            {isAdminAuthenticated ? 'Panel admin' : 'Iniciar sesión admin'}
          </Link>
        </div>
      </header>

      <section className="home-hero">
        <div className="hero-copy">
          <h2>BIENVENIDO A LA BIBLIOTECA </h2>
          <p>
            Desde aquí puedes acceder al control de ingreso y salida de
            biblioteca. Selecciona la opción que necesites para continuar.
          </p>
          <Link className="primary-button" to="/biblioteca">
            Ir a inicio
          </Link>
        </div>

        <div className="hero-stats">
          <div className="mini-stat">
            <span className="stat-number">{loading ? "..." : entries}</span>
            <span className="stat-label">Entradas</span>
          </div>

          <div className="mini-stat">
            <span className="stat-number">{loading ? "..." : exits}</span>
            <span className="stat-label">Salidas</span>
          </div>

          
        </div>
      </section>
    </main>
  );
}
