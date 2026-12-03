"use client";
import { useEffect, useState } from "react";
import InspectionTab from "./components/InspectionTab";
import PolicyView from "./components/PolicyView";
import ReceiptLookup from "./components/ReceiptLookup";
import OverviewTab from "./components/OverviewTab";
import RunsTab from "./components/RunsTab";
import SettingsTab from "./components/SettingsTab";
import Sidebar from "./components/Sidebar";
import GraphTab from "./components/GraphTab";
import VerificationTab from "./components/VerificationTab";
import { useLocalLedger } from "./useLocalLedger";
export default function Dashboard() {
  const [tab, setTab] = useState("Overview"),
    [selected, setSelected] = useState("");
  const {
    token,
    disconnect,
    initialized,
    localConnectionAllowed,
    state: ledger,
    graph,
  } = useLocalLedger();
  useEffect(() => {
    if (new URLSearchParams(location.search).has("receipt"))
      setTab("Verification");
  }, []);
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
        {initialized && !localConnectionAllowed && (
          <p className="notice">
            Public demo only. Local API credentials are ignored here. Open the
            private loopback URL printed by <code>atlas open</code> to connect.
          </p>
        )}
        {live && (
          <div className="notice">
            <span>
              Last ledger refresh: {ledger.refreshed || "not yet loaded"}
            </span>
            <button
              className="theme"
              onClick={() => {
                ledger.retry();
                graph.retry();
              }}
            >
              Retry connection
            </button>
            <button className="theme" onClick={disconnect}>
              Disconnect local API
            </button>
          </div>
        )}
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
            {["Overview", "Verification"].includes(tab) && (
              <OverviewTab
                state={state}
                selected={selected}
                setSelected={setSelected}
              />
            )}
            {live && (
              <div hidden={tab !== "Verification"}>
                <VerificationTab
                  token={token}
                  repository={state.repository.root}
                />
                <ReceiptLookup token={token} />
              </div>
            )}
            {live && (
              <div hidden={tab !== "Conflicts"}>
                <InspectionTab token={token} />
              </div>
            )}
            {tab === "Conflicts" && !live && (
              <OverviewTab
                state={{
                  ...state,
                  receipts: state.receipts.filter((r) => r.verdict === "FAIL"),
                }}
                selected={selected}
                setSelected={setSelected}
              />
            )}
            {tab === "Runs" && (
              <RunsTab
                state={state}
                graph={graph.ready || !live ? graph.data : undefined}
              />
            )}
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
                  <GraphTab graph={graph.data} fixture={!live} token={token} />
                )}
              </>
            )}
            {tab === "Settings" && (
              <>
                <SettingsTab state={state} />
                {live && <PolicyView token={token} />}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
