import { Logo, Theme } from "../../components";
export default function Sidebar({
  tab,
  setTab,
}: {
  tab: string;
  setTab: (tab: string) => void;
}) {
  return (
    <aside>
      <Logo />
      <span className="eyebrow">INTEGRATION CONTROL</span>
      <nav aria-label="Dashboard sections">
        {[
          "Overview",
          "Runs",
          "Conflicts",
          "Graph",
          "Verification",
          "Settings",
        ].map((t, i) => (
          <button
            key={t}
            aria-current={tab === t ? "page" : undefined}
            onClick={() => setTab(t)}
          >
            <span>0{i + 1}</span>
            {t}
          </button>
        ))}
      </nav>
      <div className="aside-bottom">
        <a href="/docs/">Documentation ↗</a>
        <Theme />
      </div>
    </aside>
  );
}
