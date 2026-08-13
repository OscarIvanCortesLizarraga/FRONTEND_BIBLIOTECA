import React, { useMemo, useState } from 'react';
import { useLibraryRecords } from '../lib/context';
import {
  groupRecordsByDate,
  groupRecordsByWeek,
  groupRecordsByMonth,
  formatDisplayDate,
  formatWeekDisplay,
  formatMonthDisplay,
  formatTime,
  formatShortDateTime,
} from '../utils';
import '../styles.css';
import './ListScreen.css';

// Vista de consulta histórica con agrupación por día, semana o mes.
export default function ListScreen() {
  const { records, loading, error } = useLibraryRecords();
  console.log('Records:', records);

  const [viewMode, setViewMode] = useState('day'); // 'day' | 'week' | 'month'

  // Agrupa registros dinámicamente según el modo seleccionado por el usuario.
  const groupedRecords = useMemo(() => {
    if (viewMode === 'week') return groupRecordsByWeek(records);
    if (viewMode === 'month') return groupRecordsByMonth(records);
    return groupRecordsByDate(records);
  }, [records, viewMode]);

  const getTodayKey = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getCurrentMonthKey = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };

  const getPreviousMonthKey = (monthKey = getCurrentMonthKey()) => {
    const [year, month] = monthKey.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    date.setMonth(date.getMonth() - 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  };

  const getRecordsForMonthKey = (monthKey, sourceRecords = records) => {
    if (!monthKey) return [];

    return sourceRecords.filter((record) => {
      const candidate = record.entryTime || record.exitTime || record.dateKey || '';
      if (!candidate) return false;

      const date = new Date(candidate);
      if (!Number.isNaN(date.getTime())) {
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        return key === monthKey;
      }

      return String(record.dateKey || '').startsWith(monthKey);
    });
  };

  const getCurrentWeekKey = () => {
    const now = new Date();
    const utcDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const dayNum = utcDate.getUTCDay() || 7;
    utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((utcDate - yearStart) / 86400000 + 1) / 7);
    return `${utcDate.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  };

  const dayKeys = useMemo(() => {
    const keys = Object.keys(groupedRecords).sort((left, right) => right.localeCompare(left));

    if (viewMode === 'day') {
      const todayKey = getTodayKey();
      return keys.filter((k) => k === todayKey);
    }

    if (viewMode === 'week') {
      const currentWeekKey = getCurrentWeekKey();
      return keys.filter((k) => k === currentWeekKey);
    }

    return keys;
  }, [groupedRecords, viewMode]);

  const todayKey = getTodayKey();
  const totalInside = records.filter((record) => record.dateKey === todayKey && record.status === 'inside').length;
  const totalExited = records.filter((record) => {
    if (!record.exitTime) return false;
    const exitDate = new Date(record.exitTime);
    const today = new Date();
    return (
      exitDate.getFullYear() === today.getFullYear() &&
      exitDate.getMonth() === today.getMonth() &&
      exitDate.getDate() === today.getDate() &&
      record.status === 'outside'
    );
  }).length;
  const summaryTotal = records.filter((record) => record.dateKey === todayKey).length;

  // Pagination state for UI only (does not affect PDF output)
  const [pageMap, setPageMap] = useState({});
  const PAGE_SIZE = 20;

  const getPage = (key) => {
    const p = pageMap[key];
    return p && Number.isInteger(p) && p > 0 ? p : 1;
  };

  const setPage = (key, value) => {
    setPageMap((prev) => ({ ...prev, [key]: value }));
  };

  const toPdfSafeText = (text) => {
    if (!text) return '';
    return text
      .replace(/[—–]/g, '-')
      .replace(/→/g, '->')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\x20-\x7E]/g, '');
  };

  const renderPreviousMonthSection = () => {
    const previousMonthKey = getPreviousMonthKey();
    const previousMonthData = getRecordsForMonthKey(previousMonthKey);

    if (!previousMonthData.length || previousMonthKey === getCurrentMonthKey()) return null;

    return (
      <>
        <div style={{ margin: '40px 0 20px 0', borderTop: '2px solid #ddd', paddingTop: '20px' }}>
          <h2 style={{ fontSize: '1.2em', color: '#333', marginBottom: '20px' }}>Mes anterior</h2>
        </div>
        <article key={previousMonthKey} className="day-group" style={{ padding: '16px', marginBottom: '12px', backgroundColor: '#f9f9f9', borderRadius: '8px' }}>
          <header className="day-group-header" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>{formatMonthDisplay(previousMonthKey)}</h3>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span className="day-count">{previousMonthData.length} registros</span>
              <button className="secondary-button" type="button" onClick={() => handleDownload(previousMonthKey)}>
                Descargar PDF
              </button>
            </div>
          </header>
        </article>
      </>
    );
  };

  async function handleDownload(dayKey) {
    const recordsForKey = groupedRecords[dayKey] || getRecordsForMonthKey(dayKey, records);

    // Prepara filas tabulares para exportarlas en PDF.
    const rows = (recordsForKey || []).map((r) => [
      formatTime(r.entryTime),
      r.exitTime ? formatShortDateTime(r.exitTime) : 'Salida no registrada',
      r.userLabel || r.type,
      r.type,
      r.matricula || '',
      r.reason || '',
    ]);

    // Try to use jspdf from the global (CDN) if module isn't installed.
    function loadScript(url) {
      return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${url}"]`)) return resolve();
        const s = document.createElement('script');
        s.src = url;
        s.async = true;
        s.onload = () => resolve();
        s.onerror = (e) => reject(e);
        document.head.appendChild(s);
      });
    }

    try {
      // Prefer global UMD loaded from CDN so Vite doesn't need to resolve 'jspdf'
      if (!window.jspdf && !window.jsPDF) {
        // Load a specific, stable UMD build
        await loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js');
        await loadScript('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.5.25/dist/jspdf.plugin.autotable.js');
      }

      // jsPDF constructor may be at window.jspdf.jsPDF or window.jsPDF
      const jsPDFCtor = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;

      if (!jsPDFCtor) {
        throw new Error('jsPDF no disponible. Instala jspdf o revisa el CDN.');
      }

      const doc = new jsPDFCtor({ unit: 'pt', format: 'a4' });
      const headerDate = dayKey.includes('-W')
        ? formatWeekDisplay(dayKey)
        : dayKey.length === 7
          ? formatMonthDisplay(dayKey)
          : formatDisplayDate(dayKey);
      const headerDatePdf = toPdfSafeText(headerDate);

      doc.setFontSize(12);
      doc.text(`Registros - ${headerDatePdf}`, 40, 40);

      if (typeof doc.autoTable !== 'function') {
        console.warn('jspdf-autotable no encontrado. La tabla no será formateada.');
      }

      // If autoTable exists use it, otherwise fallback to a simple text dump
      if (typeof doc.autoTable === 'function') {
        doc.autoTable({
          startY: 60,
          head: [["Entrada", "Salida", "Nombre", "Tipo", "Matrícula", "Motivo"]],
          body: rows,
          styles: { fontSize: 9 },
          headStyles: { fillColor: [6, 61, 165] },
          margin: { left: 20, right: 20 },
        });
      } else {
        let y = 60;
        rows.forEach((r) => {
          doc.text(r.join(' | '), 40, y);
          y += 14;
          if (y > 760) { doc.addPage(); y = 40; }
        });
      }

      doc.save(`registros-${dayKey}.pdf`);
    } catch (err) {
      console.error(err);
      alert('Error al generar PDF. Puedes instalar localmente con:\nnpm install jspdf jspdf-autotable\no habilitar acceso a CDN en tu red.');
    }
  }

  return (
    <section className="list-page">
      <article className="overview-panel list-summary-panel">
        <span className="pill soft">Lista</span>
        <h2>Registros guardados por día</h2>
        {/* view mode buttons moved below the summary so they sit above the table list */}
        <p>
          Aquí puedes consultar entradas y salidas registradas. Cada día se
          organiza por separado y cada salida se refleja cuando la matrícula ya
          tenía una entrada activa.
        </p>
        {loading ? <p className="feedback">Cargando registros...</p> : null}
        {!loading && error ? <p className="feedback error">No se pudieron cargar los datos: {error}</p> : null}
        <div className="summary-badges">
          <span>Estancia en biblioteca: {totalInside}</span>
          <span>Entradas: {summaryTotal}</span>
          <span>Salidas: {totalExited}</span>
        </div>
      </article>

      {/* View mode controls - always visible */}
      <div style={{ display: 'flex', gap: 6, marginBottom: '24px' }}>
        <button className={`segment ${viewMode === 'day' ? 'active' : ''}`} onClick={() => setViewMode('day')}>Día</button>
        <button className={`segment ${viewMode === 'week' ? 'active' : ''}`} onClick={() => setViewMode('week')}>Semana</button>
        <button className={`segment ${viewMode === 'month' ? 'active' : ''}`} onClick={() => setViewMode('month')}>Mes</button>
      </div>

      {records.length === 0 ? (
        <article className="overview-panel empty-state">
          <h3>No hay registros todavía</h3>
          <p>Cuando hagas una entrada o una salida, aparecerá aquí por día.</p>
        </article>
      ) : dayKeys.length === 0 && viewMode === 'day' ? (
        <>
          <article className="overview-panel empty-state">
            <h3>Sin registros hoy</h3>
            <p>Aún no hay entradas o salidas para hoy. Prueba con la vista de Semana o Mes.</p>
          </article>
          {renderPreviousMonthSection()}
        </>
      ) : dayKeys.length === 0 && viewMode === 'week' ? (
        <>
          <article className="overview-panel empty-state">
            <h3>Sin registros esta semana</h3>
            <p>Aún no hay entradas o salidas en la semana actual. Puedes revisar la vista de Mes.</p>
          </article>
          {renderPreviousMonthSection()}
        </>
      ) : viewMode === 'month' ? (
        <div className="day-list">
          {(() => {
            const currentMonthKey = getCurrentMonthKey();
            const currentMonthData = groupedRecords[currentMonthKey];

            if (!currentMonthData) {
              return (
                <article className="overview-panel empty-state" style={{ marginBottom: '20px' }}>
                  <h3>Sin registros este mes</h3>
                  <p>Aún no hay entradas o salidas en el mes actual. Puedes revisar el mes anterior o registrar una nueva entrada.</p>
                </article>
              );
            }

            return (
              <article key={currentMonthKey} className="day-group">
                <header className="day-group-header">
                  <div>
                    <h3>{formatMonthDisplay(currentMonthKey)} <span style={{ fontSize: '0.8em', color: '#666' }}>(Mes actual)</span></h3>
                  </div>
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                          <span className="day-count">{currentMonthData.length} registros</span>
                          <button className="secondary-button" type="button" onClick={() => handleDownload(currentMonthKey)}>
                            Descargar PDF
                          </button>
                        </div>
                </header>

                      <div className="table-wrap" style={{ maxHeight: '380px', overflowY: 'auto' }}>
                        <table className="records-table">
                    <thead>
                      <tr>
                        <th>Entrada</th>
                        <th>Salida</th>
                        <th>Nombre</th>
                        <th>Tipo</th>
                        <th>Matrícula</th>
                        <th>Motivo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const sorted = (currentMonthData || []).slice().sort((left, right) => right.entryTime.localeCompare(left.entryTime));
                        const key = currentMonthKey;
                        const page = getPage(key);
                        const start = (page - 1) * PAGE_SIZE;
                        const paged = sorted.slice(start, start + PAGE_SIZE);

                        return paged.map((record) => (
                          <tr key={record.id}>
                            <td>{formatTime(record.entryTime)}</td>
                            <td>
                              {record.exitTime ? (
                                formatShortDateTime(record.exitTime)
                              ) : (
                                <span className="missing-exit">Salida no registrada</span>
                              )}
                            </td>
                            <td>{record.userLabel || record.type}</td>
                            <td>{record.type}</td>
                            <td>{record.matricula || ''}</td>
                            <td>{record.reason}</td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
                {currentMonthData && currentMonthData.length > PAGE_SIZE ? (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                    <button className="secondary-button" type="button" disabled={getPage(currentMonthKey) === 1} onClick={() => setPage(currentMonthKey, getPage(currentMonthKey) - 1)}>Anterior</button>
                    <div style={{ alignSelf: 'center', color: '#4d5771' }}>Página {getPage(currentMonthKey)} de {Math.ceil(currentMonthData.length / PAGE_SIZE)}</div>
                    <button className="secondary-button" type="button" disabled={getPage(currentMonthKey) >= Math.ceil(currentMonthData.length / PAGE_SIZE)} onClick={() => setPage(currentMonthKey, getPage(currentMonthKey) + 1)}>Siguiente</button>
                  </div>
                ) : null}
              </article>
            );
          })()}

          {renderPreviousMonthSection()}
        </div>
      ) : (
        <div className="day-list">
          {dayKeys.map((dayKey) => (
            <article key={dayKey} className="day-group">
              <header className="day-group-header">
                <div>
                  <h3>{viewMode === 'day' ? formatDisplayDate(dayKey) : viewMode === 'week' ? formatWeekDisplay(dayKey) : formatMonthDisplay(dayKey)}</h3>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <span className="day-count">{groupedRecords[dayKey].length} registros</span>
                  <button className="secondary-button" type="button" onClick={() => handleDownload(dayKey)}>
                    Descargar PDF
                  </button>
                </div>
              </header>

              <div className="table-wrap" style={{ maxHeight: '380px', overflowY: 'auto' }}>
                <table className="records-table">
                  <thead>
                    <tr>
                      <th>Entrada</th>
                      <th>Salida</th>
                      <th>Nombre</th>
                      <th>Tipo</th>
                      <th>Matrícula</th>
                      <th>Motivo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const group = groupedRecords[dayKey] || [];
                      const sorted = group.slice().sort((left, right) => right.entryTime.localeCompare(left.entryTime));
                      const key = dayKey;
                      const page = getPage(key);
                      const start = (page - 1) * PAGE_SIZE;
                      const paged = sorted.slice(start, start + PAGE_SIZE);

                      return paged.map((record) => (
                        <tr key={record.id}>
                          <td data-label="Entrada">{formatTime(record.entryTime)}</td>
                          <td data-label="Salida">
                            {record.exitTime ? (
                              formatShortDateTime(record.exitTime)
                            ) : (
                              <span className="missing-exit">Salida no registrada</span>
                            )}
                          </td>
                          <td data-label="Nombre">{record.userLabel || record.type}</td>
                          <td data-label="Tipo">{record.type}</td>
                          <td data-label="Matrícula">{record.matricula || ''}</td>
                          <td data-label="Motivo">{record.reason}</td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
              {groupedRecords[dayKey] && groupedRecords[dayKey].length > PAGE_SIZE ? (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                  <button className="secondary-button" type="button" disabled={getPage(dayKey) === 1} onClick={() => setPage(dayKey, getPage(dayKey) - 1)}>Anterior</button>
                  <div style={{ alignSelf: 'center', color: '#4d5771' }}>Página {getPage(dayKey)} de {Math.ceil(groupedRecords[dayKey].length / PAGE_SIZE)}</div>
                  <button className="secondary-button" type="button" disabled={getPage(dayKey) >= Math.ceil(groupedRecords[dayKey].length / PAGE_SIZE)} onClick={() => setPage(dayKey, getPage(dayKey) + 1)}>Siguiente</button>
                </div>
              ) : null}
            </article>
          ))}
          {renderPreviousMonthSection()}
        </div>
      )}
    </section>
  );
}
