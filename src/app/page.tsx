"use client";

import { useEffect, useState } from "react";
import { useDb } from "@/components/DBProvider";
import { CloudRain, AlertTriangle, Navigation } from "lucide-react";
import Link from "next/link";

export default function Home() {
  const db = useDb();
  const [stats, setStats] = useState({
    workers: 0, attendance: 0,
    kacha: 0, awwal: 0, doyum: 0, soyum: 0, khenger: 0, tota: 0,
    coalBalance: 0, dieselBalance: 0, petrolBalance: 0, fuelCost: 0,
    totalRevenue: 0,
  });
  const [weatherAlert, setWeatherAlert] = useState<{ prob: number; time: string } | null>(null);
  const [locationName, setLocationName] = useState<string | null>(null);

  useEffect(() => {
    const subs: any[] = [];

    subs.push(db.workers.find({ selector: { active: true } }).$.subscribe((d: any[]) =>
      setStats(p => ({ ...p, workers: d.length }))));

    const today = new Date().toISOString().split("T")[0];
    subs.push(db.attendance.find({ selector: { date: today, status: "Present" } }).$.subscribe((d: any[]) =>
      setStats(p => ({ ...p, attendance: d.length }))));

    subs.push(db.production.find().$.subscribe((prodDocs: any[]) => {
      db.sales.find().$.subscribe((salesDocs: any[]) => {
        let kacha = 0, awwal = 0, doyum = 0, soyum = 0, khenger = 0, tota = 0;
        prodDocs.forEach((d: any) => {
          if (d.voided) return;
          if (d.process === "Pathair") kacha += d.quantityKacha;
          if (d.process === "Bharai")  kacha -= d.quantityKacha;
          if (d.process === "Kharaba") kacha -= d.quantityKharaba;
          if (d.process === "Nikasi") {
            awwal += d.quantityAwwal; doyum += d.quantityDoyum;
            soyum += d.quantitySoyum; khenger += d.quantityKhenger;
            tota  += d.quantityTota;
          }
        });
        salesDocs.forEach((s: any) => {
          if (s.voided) return;
          if (s.grade === "Awwal")   awwal   -= s.quantity;
          if (s.grade === "Doyum")   doyum   -= s.quantity;
          if (s.grade === "Soyum")   soyum   -= s.quantity;
          if (s.grade === "Khenger") khenger -= s.quantity;
        });
        setStats(p => ({ ...p, kacha, awwal, doyum, soyum, khenger, tota }));
      });
    }));

    subs.push(db.sales.find().$.subscribe((d: any[]) => {
      const totalRevenue = d.filter(s => !s.voided).reduce((acc: number, s: any) => acc + (s.totalAmount || 0), 0);
      setStats(p => ({ ...p, totalRevenue }));
    }));

    subs.push(db.fuel.find().$.subscribe((docs: any[]) => {
      let coal = 0, diesel = 0, petrol = 0, fuelCost = 0;
      docs.forEach((d: any) => {
        if (d.voided) return;
        const q = d.quantity;
        if (d.entryType === "Purchase" || d.entryType === "Opening_Balance") {
          if (d.fuelType === "Coal")   { coal   += q; fuelCost += d.totalCost || 0; }
          if (d.fuelType === "Diesel") { diesel += q; fuelCost += d.totalCost || 0; }
          if (d.fuelType === "Petrol") { petrol += q; fuelCost += d.totalCost || 0; }
        } else {
          if (d.fuelType === "Coal")   coal   -= q;
          if (d.fuelType === "Diesel") diesel -= q;
          if (d.fuelType === "Petrol") petrol -= q;
        }
      });
      setStats(p => ({ ...p, coalBalance: coal, dieselBalance: diesel, petrolBalance: petrol, fuelCost }));
    }));

    subs.push(
      db.settings.findOne("weather_location").$.subscribe(async (doc) => {
        if (doc) {
          setLocationName(doc.value.name);
          try {
            const resp = await fetch(
              `https://api.open-meteo.com/v1/forecast?latitude=${doc.value.lat}&longitude=${doc.value.lng}&hourly=precipitation_probability&timezone=auto`
            );
            const data = await resp.json();
            const next6h = data.hourly.precipitation_probability.slice(0, 6);
            const maxProb = Math.max(...next6h);
            const maxIdx = next6h.indexOf(maxProb);
            if (maxProb > 30) {
              setWeatherAlert({ prob: maxProb, time: `${maxIdx}h` });
            } else {
              setWeatherAlert(null);
            }
          } catch (e) {
            console.error("Dashboard weather fetch failed", e);
          }
        }
      })
    );

    return () => subs.forEach(s => s.unsubscribe?.());
  }, [db]);

  const StatCard = ({
    label, value, unit, color, desc
  }: { label: string; value: number; unit?: string; color?: string; desc?: string }) => (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={color ? { color } : {}}>
        {value.toLocaleString()}
        {unit && <span className="stat-unit">{unit}</span>}
      </div>
      {desc && <div className="stat-desc">{desc}</div>}
    </div>
  );

  return (
    <div className="page">
      <div className="page-header flex justify-between items-start flex-wrap gap-4">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Live snapshot of kiln operations.</p>
        </div>
      </div>
      {weatherAlert && (
        <Link href="/weather" className="alert alert-warning mb-6 flex items-center justify-between hover:opacity-90 transition-opacity">
          <div className="flex items-center gap-3">
            <div style={{ background: "var(--warning)", color: "white", padding: "8px", borderRadius: "8px" }}>
              <CloudRain size={20} />
            </div>
            <div>
              <div className="font-bold">High rain risk soon! ({weatherAlert.prob}%)</div>
              <div className="text-xs">Incoming rain detected in the next {weatherAlert.time}. Tap to see details.</div>
            </div>
          </div>
          <AlertTriangle size={20} />
        </Link>
      )}

      <div className="section-heading">Labor</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
        <StatCard label="Active Workers"  value={stats.workers}    desc="Registered this season" />
        <StatCard label="Present Today"   value={stats.attendance} color="var(--success)" desc="Marked present" />
      </div>

      <div className="section-heading">Brick Inventory</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "1rem" }}>
        <StatCard label="Kacha (Raw)"      value={stats.kacha}   desc="On Phadda, ready to load" />
        <StatCard label="Awwal — Grade 1"  value={stats.awwal}   color="var(--success)" desc="Premium — ready for sale" />
        <StatCard label="Doyum — Grade 2"  value={stats.doyum}   color="var(--primary)" desc="Standard quality" />
        <StatCard label="Soyum — Grade 3"  value={stats.soyum}   color="var(--warning)" desc="Under-burnt" />
        <StatCard label="Khenger"          value={stats.khenger} color="var(--fg-muted)" desc="Over-burnt" />
        <StatCard label="Tota (Waste)"     value={stats.tota}    color="var(--danger)"  desc="Broken pieces" />
      </div>

      <div className="section-heading">Fuel &amp; Energy</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
        <StatCard label="Coal Balance"    value={stats.coalBalance}    unit="Tons"   desc="In stock" />
        <StatCard label="Diesel Balance"  value={stats.dieselBalance}  unit="Ltrs"   desc="In stock" />
        <StatCard label="Petrol Balance"  value={stats.petrolBalance}  unit="Ltrs"   desc="In stock" />
        <StatCard label="Total Fuel Cost" value={stats.fuelCost}       unit="PKR"    color="var(--danger)" desc="Season to date" />
      </div>

      <div className="section-heading">Revenue</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
        <StatCard label="Total Sales Revenue" value={stats.totalRevenue} unit="PKR" color="var(--success)" desc="All gate passes" />
      </div>
    </div>
  );
}
