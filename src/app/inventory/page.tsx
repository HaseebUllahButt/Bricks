"use client";

import { useEffect, useState } from "react";
import { useDb } from "@/components/DBProvider";

export default function InventoryPage() {
  const db = useDb();
  const [stock, setStock] = useState({ kacha: 0, awwal: 0, doyum: 0, soyum: 0, khenger: 0, tota: 0, kharaba: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const prodSub = db.production.find().$.subscribe((prodDocs: any[]) => {
      const salesSub = db.sales.find().$.subscribe((salesDocs: any[]) => {
        let kacha = 0, awwal = 0, doyum = 0, soyum = 0, khenger = 0, tota = 0, kharaba = 0;
        prodDocs.forEach((d: any) => {
          if (d.voided) return;
          if (d.process === "Pathair") kacha += d.quantityKacha;
          if (d.process === "Bharai")  kacha -= d.quantityKacha;
          if (d.process === "Kharaba") { kacha -= d.quantityKharaba; kharaba += d.quantityKharaba; }
          if (d.process === "Nikasi") {
            awwal += d.quantityAwwal; doyum += d.quantityDoyum;
            soyum += d.quantitySoyum; khenger += d.quantityKhenger; tota += d.quantityTota;
          }
          if (d.process === "Opening_Balance") {
            kacha += d.quantityKacha; awwal += d.quantityAwwal; doyum += d.quantityDoyum;
            soyum += d.quantitySoyum; khenger += d.quantityKhenger; tota += d.quantityTota;
          }
        });
        salesDocs.forEach((s: any) => {
          if (s.voided) return;
          if (s.grade === "Awwal")   awwal   -= s.quantity;
          if (s.grade === "Doyum")   doyum   -= s.quantity;
          if (s.grade === "Soyum")   soyum   -= s.quantity;
          if (s.grade === "Khenger") khenger -= s.quantity;
        });
        setStock({ kacha, awwal, doyum, soyum, khenger, tota, kharaba });
        setLoading(false);
      });
    });
  }, [db]);

  const totalCooked = stock.awwal + stock.doyum + stock.soyum + stock.khenger;

  if (loading) return <div className="page"><p className="text-muted">Calculating stock...</p></div>;

  type CardProps = { label: string; value: number; color?: string; desc?: string; accent?: string };
  const StockCard = ({ label, value, color, desc, accent }: CardProps) => (
    <div className="stat-card" style={accent ? { borderLeft: `4px solid ${accent}` } : {}}>
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={color ? { color } : {}}>
        {value.toLocaleString()}
        <span className="stat-unit">bricks</span>
      </div>
      {desc && <div className="stat-desc">{desc}</div>}
    </div>
  );

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Inventory</h1>
        <p className="page-subtitle">Real-time brick stock across all stages and grades.</p>
      </div>

      <div className="section-heading">Raw Stock</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
        <StockCard label="Kacha (Raw)" value={stock.kacha} accent="var(--fg-muted)" desc="On Phadda, ready to load into kiln" />
      </div>

      <div className="section-heading">Cooked Stock</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
        <StockCard label="Awwal — Grade 1" value={stock.awwal} color="var(--success)" accent="var(--success)" desc="Premium bricks" />
        <StockCard label="Doyum — Grade 2" value={stock.doyum} color="var(--primary)" accent="var(--primary)" desc="Standard quality" />
        <StockCard label="Soyum — Grade 3" value={stock.soyum} color="var(--warning)" accent="var(--warning)" desc="Under-burnt" />
        <StockCard label="Khenger" value={stock.khenger} accent="#6b7280" desc="Over-burnt, for foundations" />
        <div className="stat-card" style={{ borderLeft: "4px solid var(--border)", background: "var(--surface-2)" }}>
          <div className="stat-label">Total Cooked</div>
          <div className="stat-value">{totalCooked.toLocaleString()}<span className="stat-unit">bricks</span></div>
          <div className="stat-desc">All grades combined</div>
        </div>
      </div>

      <div className="section-heading">Losses &amp; Waste</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
        <StockCard label="Tota (Broken)" value={stock.tota} color="var(--danger)" accent="var(--danger)" desc="Post-cooking breakage, sold for fill" />
        <StockCard label="Kharaba (Rain)" value={stock.kharaba} color="var(--danger)" accent="var(--warning)" desc="Pre-cooking rain loss — total write-off" />
      </div>

      <div className="card" style={{ marginTop: "1.75rem" }}>
        <div className="card-title" style={{ marginBottom: "0.75rem" }}>Inventory Logic</div>
        <ul style={{ paddingLeft: "1.25rem", display: "flex", flexDirection: "column", gap: "0.25rem" }}>
          <li className="text-sm text-muted"><strong>Kacha</strong> +Pathair  −Bharai  −Kharaba</li>
          <li className="text-sm text-muted"><strong>Cooked grades</strong> +Nikasi  −Sales (Khori)</li>
          <li className="text-sm text-muted"><strong>All brick counts</strong> are integers only.</li>
        </ul>
      </div>
    </div>
  );
}
