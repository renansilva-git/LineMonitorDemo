import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import carImg from "./assets/car.jpg";
import * as signalR from "@microsoft/signalr";

const WORK_STATUSES = ["RUNNING", "OK", "INCOMPLETE", "NOK"];
const LINE_TYPES = ["TRIM", "CHASSIS", "FINAL"];

// ⚠️ Coloque aqui a URL do seu Swagger/API (a mesma base)
// Ex: https://localhost:7270
const API_BASE = "http://localhost:7270";

// ====== DEMO seed (fallback se API falhar) ======
function makeId() {
  const fn = globalThis.crypto?.randomUUID;
  if (typeof fn === "function") return fn.call(globalThis.crypto);
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function mkCar(code, status, qtd) {
  return { code, status, qtd };
}

function mkCard(station, lineType, isLineStop, workStatus, car) {
  return { id: makeId(), station, lineType, isLineStop, workStatus, car };
}

function seed() {
  return [
    {
      lineType: "TRIM",
      cards: [
        mkCard("T1", "TRIM", false, "RUNNING", mkCar("TIGO8SNJFLS01", "OK", 0)),
        mkCard("T2", "TRIM", false, "OK", mkCar("TIGO8SNJFLS02", "OK", 0)),
        mkCard("RT1", "TRIM", false, "INCOMPLETE", mkCar("TIGO8SNJFLS03", "OK", 0)),
        mkCard("T4", "TRIM", true, "NOK", mkCar("TIGO8SNJFLS04", "NOK", 2)),
        mkCard("T5", "TRIM", false, "OK", mkCar("TIGO8SNJFLS05", "OK", 0)),
        mkCard("T6", "TRIM", false, "NOK", mkCar("TIGO8SNJFLS06", "NOK", 1)),
      ],
    },
    {
      lineType: "CHASSIS",
      cards: [
        mkCard("C1", "CHASSIS", false, "OK", mkCar("CHA8SNJFLS01", "OK", 0)),
        mkCard("C2", "CHASSIS", false, "RUNNING", mkCar("CHA8SNJFLS02", "OK", 0)),
        mkCard("C3", "CHASSIS", true, "NOK", mkCar("CHA8SNJFLS03", "NOK", 4)),
        mkCard("C4", "CHASSIS", false, "OK", mkCar("CHA8SNJFLS04", "OK", 0)),
        mkCard("C5", "CHASSIS", false, "OK", mkCar("CHA8SNJFLS05", "OK", 0)),
        mkCard("C6", "CHASSIS", false, "OK", mkCar("CHA8SNJFLS06", "OK", 0)),
      ],
    },
    {
      lineType: "FINAL",
      cards: [
        mkCard("F1", "FINAL", false, "OK", mkCar("FIN8SNJFLS01", "OK", 0)),
        mkCard("F2", "FINAL", false, "OK", mkCar("FIN8SNJFLS02", "OK", 0)),
        mkCard("F3", "FINAL", false, "INCOMPLETE", mkCar("FIN8SNJFLS03", "OK", 0)),
        mkCard("F4", "FINAL", true, "NOK", mkCar("FIN8SNJFLS04", "NOK", 1)),
        mkCard("F5", "FINAL", false, "RUNNING", mkCar("FIN8SNJFLS05", "OK", 0)),
        mkCard("F6", "FINAL", false, "OK", mkCar("FIN8SNJFLS06", "OK", 0)),
      ],
    },
  ];
}

// ====== regras visuais ======
function cardThemeClass(workStatus) {
  const ws = (workStatus || "").toUpperCase();
  if (ws === "RUNNING") return "card-running";
  if (ws === "OK") return "card-ok";
  if (ws === "INCOMPLETE") return "card-incomplete blink";
  if (ws === "NOK") return "card-nok";
  return "card-running";
}

function lineStopDotClass(isLineStop) {
  // YES = linha parada (verde piscando)
  // NO  = linha rodando (vermelho fixo)
  return isLineStop ? "dot dot-stop-yes blink-dot" : "dot dot-stop-no";
}

// ====== Card ======
function Card({ data }) {
  const { station, isLineStop, workStatus, car } = data;

  return (
    <section className={`mcard ${cardThemeClass(workStatus)}`}>
      <div className="mcard-head">
        <div className="top-title">
          {station} - {workStatus}
        </div>

        <div className="stop-indicator">
          <span className="stop-text">line stop</span>
          <span className={lineStopDotClass(isLineStop)} />
        </div>
      </div>

      <div className="mcard-body">
        <div className="left-col">
          <div className="car-status-label">Car status</div>

          <div className={`carstatus-grid ${car.status === "OK" ? "carstatus-ok" : "carstatus-nok"}`}>
            <div className="cell head">Status</div>
            <div className="cell head">QTD</div>

            <div className="cell val">{car.status}</div>
            <div className="cell val">
              {car.status === "NOK" ? (car.qtd === 0 ? "-" : car.qtd) : "-"}
            </div>
          </div>
        </div>

        <div className="right-col">
          <div className={`car-img-wrap ${car.status === "OK" ? "img-ok" : "img-nok"}`}>
            <img className="car-img" src={carImg} alt="car" />
          </div>
          <div className="car-code">{car.code}</div>
        </div>
      </div>
    </section>
  );
}

// ====== App ======
export default function App() {
  const [data, setData] = useState(seed());
  const [lastUpdate, setLastUpdate] = useState("");
  const [apiStatus, setApiStatus] = useState("DEMO");

  const [selected, setSelected] = useState(() => {
    const first = seed()?.[0]?.cards?.[0];
    return first ? { lineType: "TRIM", cardId: first.id } : null;
  });

  const selectedCard = useMemo(() => {
    if (!selected) return null;
    const group = data.find((g) => g.lineType === selected.lineType);
    return group?.cards?.find((c) => c.id === selected.cardId) || null;
  }, [data, selected]);

  function updateSelected(patchFn) {
    if (!selected) return;
    setData((prev) =>
      prev.map((g) => {
        if (g.lineType !== selected.lineType) return g;
        return {
          ...g,
          cards: g.cards.map((c) => (c.id === selected.cardId ? patchFn(c) : c)),
        };
      })
    );
    setLastUpdate(new Date().toLocaleTimeString());
  }

  // ====== carregar do backend (REST) ======
  async function loadDashboardFromApi() {
    try {
      const res = await fetch(`${API_BASE}/api/dashboard`, { method: "GET" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const json = await res.json();
      // API já volta no formato: [{ lineType, cards: [...] }]
      // Só garantir que cada card tenha id (se o backend não manda)
      const normalized = (json || []).map((g) => ({
        lineType: g.lineType,
        cards: (g.cards || []).map((c) => ({ id: c.id ?? makeId(), ...c })),
      }));

      setData(normalized);
      // seta selecionado automaticamente
      const first = normalized?.[0]?.cards?.[0];
      if (first) setSelected({ lineType: normalized[0].lineType, cardId: first.id });

      setApiStatus("API");
      setLastUpdate(new Date().toLocaleTimeString());
    } catch (e) {
      // fica em DEMO se falhar
      setApiStatus("DEMO");
      console.warn("API offline/erro, usando DEMO:", e);
    }
  }

  // ====== SignalR ======
  const connRef = useRef(null);

  async function startSignalR() {
    try {
      const conn = new signalR.HubConnectionBuilder()
        .withUrl(`${API_BASE}/hubs/dashboard`, {
          withCredentials: true,
        })
        .withAutomaticReconnect()
        .configureLogging(signalR.LogLevel.Information)
        .build();

      // evento que o backend dispara (ajuste se seu nome for outro)
      conn.on("dashboardUpdated", (payload) => {
        const normalized = (payload || []).map((g) => ({
          lineType: g.lineType,
          cards: (g.cards || []).map((c) => ({ id: c.id ?? makeId(), ...c })),
        }));

        setData(normalized);
        setApiStatus("API");
        setLastUpdate(new Date().toLocaleTimeString());
      });

      await conn.start();
      connRef.current = conn;
      setApiStatus("API");
      console.log("SignalR conectado ✅");
    } catch (e) {
      console.warn("SignalR não conectou (seguindo sem tempo real):", e);
    }
  }

  useEffect(() => {
    // carga inicial
    loadDashboardFromApi();
    // tenta SignalR
    startSignalR();

    return () => {
      // cleanup
      if (connRef.current) connRef.current.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="page light">
      <header className="header">
        <div>
          <h1>Production Line Monitoring</h1>
          <div className="subtitle">
            Fonte: <b>{apiStatus}</b> &nbsp;•&nbsp; Última atualização: <b>{lastUpdate || "-"}</b>
          </div>
        </div>

        <div className="header-actions">
          <button className="btn btn-refresh" type="button" onClick={loadDashboardFromApi}>
            Recarregar API
          </button>
        </div>
      </header>

      {/* PAINEL EM CIMA */}
      <aside className="panel panel-top">
        <div className="panel-title">Controle do Card</div>

        <div className="field">
          <label>Linha</label>
          <select
            value={selected?.lineType || "TRIM"}
            onChange={(e) => {
              const lt = e.target.value;
              const g = data.find((x) => x.lineType === lt);
              const first = g?.cards?.[0];
              if (first) setSelected({ lineType: lt, cardId: first.id });
            }}
          >
            {LINE_TYPES.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Estação</label>
          <select
            value={selected?.cardId || ""}
            onChange={(e) => setSelected((s) => ({ ...s, cardId: e.target.value }))}
          >
            {(data.find((g) => g.lineType === selected?.lineType)?.cards || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.station} — {c.car?.code}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Status do Tacto</label>
          <select
            value={selectedCard?.workStatus || "RUNNING"}
            onChange={(e) => updateSelected((c) => ({ ...c, workStatus: e.target.value }))}
          >
            {WORK_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Line Stop</label>
          <div className="toggles">
            <button
              className={`btn ${selectedCard?.isLineStop ? "btn-on" : ""}`}
              onClick={() => updateSelected((c) => ({ ...c, isLineStop: true }))}
              type="button"
            >
              YES
            </button>
            <button
              className={`btn ${!selectedCard?.isLineStop ? "btn-on" : ""}`}
              onClick={() => updateSelected((c) => ({ ...c, isLineStop: false }))}
              type="button"
            >
              NO
            </button>
          </div>
        </div>

        <div className="field">
          <label>Car status</label>
          <select
            value={selectedCard?.car?.status || "OK"}
            onChange={(e) =>
              updateSelected((c) => ({
                ...c,
                car: { ...c.car, status: e.target.value },
              }))
            }
          >
            <option>OK</option>
            <option>NOK</option>
          </select>
        </div>

        <div className="field">
          <label>QTD</label>
          <input
            type="number"
            min="0"
            value={selectedCard?.car?.qtd ?? 0}
            onChange={(e) =>
              updateSelected((c) => ({
                ...c,
                car: { ...c.car, qtd: Number(e.target.value) },
              }))
            }
          />
        </div>
      </aside>

      {/* CONTEÚDO */}
      <main className="content">
        {data.map((group) => (
          <div key={group.lineType} className="section">
            <div className="section-title">{group.lineType}</div>
            <div className="grid">
              {group.cards.map((c) => (
                <button
                  key={c.id}
                  className={`card-button ${
                    selected?.cardId === c.id && selected?.lineType === group.lineType ? "selected" : ""
                  }`}
                  onClick={() => setSelected({ lineType: group.lineType, cardId: c.id })}
                  type="button"
                >
                  <Card data={c} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}
