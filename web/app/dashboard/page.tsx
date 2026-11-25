"use client";
import { useState } from "react";
import OverviewTab from "./components/OverviewTab";
import RunsTab from "./components/RunsTab";
import SettingsTab from "./components/SettingsTab";
import Sidebar from "./components/Sidebar";
import GraphTab from "./components/GraphTab";
import VerificationTab from "./components/VerificationTab";
import { useLocalLedger } from "./useLocalLedger";
export default function Dashboard() {
  const [tab, setTab] = useState("Overview"),
    [selected, setSelected] = useState(0);
  const { token, initialized, state: ledger, graph } = useLocalLedger();
  const state = ledger.data,
    live = !!token,
    loading = !initialized || (live && !ledger.ready);
  return (
    <div className="dashboard">
      <Sidebar tab={tab} setTab={setTab} />
      <main id="main">
        <div className="dash-top">
          <span>{live ? "LOCAL LEDGER" : "LAB / DETERMINISTIC FIXTURE"}</span>
          <span className="dot" />
          <span>{live ? "Polling every 5 seconds" : "Simulated display"}</span>
        </div>
        <h1>{tab}</h1>
        {ledger.error && (
          <p role="alert" className="notice bad">
            {ledger.error}. Previously loaded data may be stale. Use the token
            URL printed by atlas open.
          </p>
        )}
        {loading ? (
          <p role="status">
            {ledger.error
              ? "No live ledger loaded."
              : "Loading local ledger..."}
          </p>
        ) : (
          <>
            <p className="muted">{state.repository.root}</p>
            {!live && (
              <div className="notice">
                Fixture mode. These examples are not live agent activity. Run{" "}
                <code>atlas open</code> to inspect your ledger.
              </div>
            )}
            {["Overview", "Verification", "Conflicts"].includes(tab) && (
              <OverviewTab
                state={state}
                selected={selected}
                setSelected={setSelected}
              />
            )}
            {tab === "Verification" && live && (
              <VerificationTab token={token} />
            )}
            {tab === "Runs" && <RunsTab state={state} />}
            {tab === "Graph" && (
              <>
                {graph.error && (
                  <p role="alert" className="notice bad">
                    {graph.error}. Previously loaded graph data may be stale.
                  </p>
                )}
                {live && !graph.ready ? (
                  <p role="status">
                    {graph.error
                      ? "No live graph loaded."
                      : "Loading local graph..."}
                  </p>
                ) : (
                  <GraphTab graph={graph.data} fixture={!live} />
                )}
              </>
            )}
            {tab === "Settings" && <SettingsTab state={state} />}
          </>
        )}
      </main>
    </div>
  );
}
