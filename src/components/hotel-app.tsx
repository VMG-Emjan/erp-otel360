"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight, Bell, BedDouble, BrainCircuit, Camera, CarFront, Check, ChefHat, ChevronRight,
  CircleParking, Clock3, ConciergeBell, CookingPot, CreditCard, DoorOpen,
  Hotel, ImageUp, KeyRound, LayoutDashboard, ListChecks, LogIn, LogOut, MapPin,
  MessageSquareText, Minus, PackageCheck, Plus, RefreshCw, RotateCcw, ScanLine,
  ShieldCheck, Sparkles, Smartphone, Soup, UtensilsCrossed, Warehouse, X,
} from "lucide-react";
import type { Section } from "@/app/[section]/page";
import type { DashboardData } from "@/lib/dashboard";

const navItems = [
  { slug: "genel-bakis", label: "Genel Bakış", icon: LayoutDashboard },
  { slug: "adisyon-stok", label: "Adisyon & Stok", icon: UtensilsCrossed },
  { slug: "resepsiyon", label: "Resepsiyon", icon: ConciergeBell },
  { slug: "mobil", label: "Misafir Mobil", icon: Smartphone },
  { slug: "otopark", label: "Akıllı Otopark", icon: CircleParking },
] as const;

const pageMeta: Record<Section, { eyebrow: string; title: string; description: string }> = {
  "genel-bakis": { eyebrow: "OPERASYON MERKEZİ", title: "Günaydın, Otel360", description: "Otelinizin bugünkü operasyon akışı tek ekranda." },
  "adisyon-stok": { eyebrow: "YİYECEK & İÇECEK", title: "Adisyon ve Stok", description: "Teslim edilen her sipariş reçetesine göre stoktan düşer." },
  resepsiyon: { eyebrow: "MİSAFİR OPERASYONLARI", title: "Resepsiyon Merkezi", description: "Konaklama, talepler ve dijital anahtarlar birlikte ilerler." },
  mobil: { eyebrow: "MİSAFİR DENEYİMİ", title: "Otel360 Mobil", description: "Check-in, oda anahtarı ve talepler tek telefon görünümünde." },
  otopark: { eyebrow: "KAMERA DESTEKLİ TAKİP", title: "Akıllı Otopark", description: "Araç, plaka ve park konumu otomatik kayıt altında." },
};

const money = (value: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(value);
const time = (value: string) => new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
const date = (value: string) => new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "short" }).format(new Date(value));

function statusText(status: string) {
  const labels: Record<string, string> = {
    RESERVED: "Giriş bekliyor", CHECKED_IN: "Konaklıyor", CHECKED_OUT: "Çıkış yaptı",
    ACTIVE: "Aktif", REVOKED: "İptal", PREPARING: "Hazırlanıyor", DELIVERED: "Teslim edildi",
    NEW: "Yeni", IN_PROGRESS: "İşleme alındı", COMPLETED: "Tamamlandı", OCCUPIED: "Dolu", AVAILABLE: "Müsait",
    SUCCESS: "Başarılı", RECORDED: "Kaydedildi", ENTRY: "Giriş", EXIT: "Çıkış",
  };
  return labels[status] ?? status.replaceAll("_", " ");
}

function badgeTone(status: string) {
  if (/SUCCESS|ACTIVE|DELIVERED|COMPLETED|CHECKED_IN|GRANTED|AVAILABLE/.test(status)) return "success";
  if (/NEW|PREPARING|RESERVED|IN_PROGRESS|ENTRY/.test(status)) return "warning";
  if (/REVOKED|DENIED|FAILED|CRITICAL/.test(status)) return "danger";
  return "neutral";
}

function Badge({ status, children }: { status: string; children?: React.ReactNode }) {
  return <span className={`badge badge-${badgeTone(status)}`}>{children ?? statusText(status)}</span>;
}

function SimulationBadge({ label }: { label: string }) {
  return <span className="simulation-badge"><Sparkles size={11} />{label} • SİMÜLASYON</span>;
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>;
}

function CardHeader({ title, copy, action }: { title: string; copy?: string; action?: React.ReactNode }) {
  return <div className="card-header"><div><h2>{title}</h2>{copy && <p>{copy}</p>}</div>{action}</div>;
}

function Metric({ icon: Icon, label, value, detail, tone = "navy" }: { icon: typeof Hotel; label: string; value: string; detail: string; tone?: string }) {
  return <Card className="metric"><div className={`metric-icon metric-${tone}`}><Icon size={18} /></div><div className="metric-copy"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></Card>;
}

type ApiResult = { replyText?: string; error?: string; [key: string]: unknown };

export function HotelApp({ initialData, section }: { initialData: DashboardData; section: Section }) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [working, setWorking] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const meta = pageMeta[section];

  async function refresh() {
    const response = await fetch("/api/dashboard", { cache: "no-store" });
    if (!response.ok) throw new Error("Veriler yenilenemedi.");
    setData(await response.json());
  }

  async function call(label: string, url: string, options: RequestInit = {}) {
    setWorking(label);
    try {
      const response = await fetch(url, options);
      const result = await response.json() as ApiResult;
      if (!response.ok) throw new Error(result.error || "İşlem tamamlanamadı.");
      setToast({ message: result.replyText || `${label} tamamlandı.` });
      await refresh();
      return result;
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "İşlem tamamlanamadı.", error: true });
      return null;
    } finally {
      setWorking(null);
      window.setTimeout(() => setToast(null), 5000);
    }
  }

  async function resetDemo() {
    setWorking("Demo sıfırlanıyor");
    try {
      const response = await fetch("/api/demo/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmation: "RESET_DEMO" }) });
      const result = await response.json() as ApiResult;
      if (!response.ok) throw new Error(result.error || "Demo sıfırlanamadı.");
      router.push("/genel-bakis");
      router.refresh();
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "Demo sıfırlanamadı.", error: true });
      setWorking(null);
      setResetOpen(false);
    }
  }

  const contentProps = { data, working, call };

  return <div className="app-shell">
    <aside className="sidebar">
      <Link href="/genel-bakis" className="brand" aria-label="Otel360 ana sayfa">
        <span className="brand-mark"><Hotel size={21} /></span>
        <span><strong>Otel360</strong><small>AKILLI OTEL PLATFORMU</small></span>
      </Link>
      <div className="nav-caption">YÖNETİM</div>
      <nav>
        {navItems.map((item) => { const Icon = item.icon; return <Link key={item.slug} href={`/${item.slug}`} className={item.slug === section ? "active" : ""}><Icon size={17} /><span>{item.label}</span><ChevronRight size={14} className="nav-arrow" /></Link>; })}
      </nav>
      <div className="sidebar-bottom">
        <div className="system-live"><span />Yerel sistem aktif</div>
        <strong>Sunum güvenlik modu</strong>
        <p>NFC ve OPERA simülasyondur. Kamera Gemini Vision ve güvenli demo yedeğiyle çalışır.</p>
      </div>
    </aside>

    <main>
      <header className="topbar">
        <div><span className="eyebrow">{meta.eyebrow}</span><h1>{meta.title}</h1><p>{meta.description}</p></div>
        <div className="top-actions">
          <span className="today"><Clock3 size={14} />17 Ağustos 2026</span>
          <button className="icon-button" onClick={() => refresh()} aria-label="Verileri yenile"><RefreshCw size={16} /></button>
          <button className="icon-button" aria-label="Bildirimler"><Bell size={16} /><i /></button>
          <button className="button button-reset" onClick={() => setResetOpen(true)}><RotateCcw size={15} />Demoyu sıfırla</button>
        </div>
      </header>

      <div className="page-content">
        {section === "genel-bakis" && <OverviewScreen {...contentProps} />}
        {section === "adisyon-stok" && <RestaurantScreen {...contentProps} />}
        {section === "resepsiyon" && <ReceptionScreen {...contentProps} />}
        {section === "mobil" && <MobileScreen {...contentProps} />}
        {section === "otopark" && <ParkingScreen {...contentProps} />}
      </div>
    </main>

    {toast && <div className={`toast ${toast.error ? "toast-error" : ""}`} role="status"><span>{toast.error ? <X size={16} /> : <Check size={16} />}</span>{toast.message}</div>}
    {resetOpen && <div className="modal-backdrop" role="presentation"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="reset-title"><div className="modal-icon"><RotateCcw size={22} /></div><h2 id="reset-title">Demo başa alınsın mı?</h2><p>Sunum sırasında oluşturulan adisyonlar, talepler, giriş kayıtları ve park hareketleri silinerek başlangıç senaryosu yeniden kurulacak.</p><div className="modal-actions"><button className="button button-ghost" onClick={() => setResetOpen(false)}>Vazgeç</button><button className="button button-primary" disabled={Boolean(working)} onClick={resetDemo}>Evet, sıfırla</button></div></div></div>}
  </div>;
}

type ScreenProps = { data: DashboardData; working: string | null; call: (label: string, url: string, options?: RequestInit) => Promise<ApiResult | null> };

type ParkingAnalysis = {
  vehicleDetected: boolean;
  plateText: string | null;
  brand: string | null;
  model: string | null;
  color: string | null;
  warnings: string[];
  needsHumanReview: boolean;
  provider: "GEMINI_VISION" | "SIMULATION";
};

function OverviewScreen({ data }: ScreenProps) {
  const journey = [
    { number: "01", title: "Mobil check-in", copy: "Misafir girişini beyan eder; OPERA kaydı ve dijital anahtar oluşur.", href: "/mobil", icon: Smartphone },
    { number: "02", title: "Adisyon teslimi", copy: "İki porsiyon köfte teslim edilir; dört reçete kalemi stoktan düşer.", href: "/adisyon-stok", icon: ChefHat },
    { number: "03", title: "Talep yönetimi", copy: "Mobil talep resepsiyona düşer, işleme alınır ve tamamlanır.", href: "/resepsiyon", icon: ListChecks },
    { number: "04", title: "Araç tanıma", copy: "Kamera plakayı ve modeli tanır; araca boş park yeri atanır.", href: "/otopark", icon: CarFront },
  ];
  return <div className="stack">
    <div className="hero">
      <div className="hero-content"><span className="hero-kicker"><Sparkles size={13} />BUGÜN OTELİNİZDE</span><h2>Operasyonun tamamı<br /><em>tek akışta.</em></h2><p>Restorandan resepsiyona, dijital anahtardan otoparka kadar her işlem aynı veriyi güncelliyor.</p><Link className="button button-gold" href="/mobil">Sunum akışını başlat<ArrowRight size={15} /></Link></div>
      <div className="hero-orbit" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-center"><Hotel size={32} /></div><span className="orbit-node node-one"><UtensilsCrossed size={17} /></span><span className="orbit-node node-two"><KeyRound size={17} /></span><span className="orbit-node node-three"><CarFront size={17} /></span></div>
    </div>
    <div className="metric-grid">
      <Metric icon={BedDouble} label="Oda doluluğu" value={`%${data.summary.occupancyRate}`} detail={`${data.summary.occupiedRooms} / ${data.summary.totalRooms} oda`} tone="gold" />
      <Metric icon={MessageSquareText} label="Açık misafir talebi" value={String(data.summary.openRequests)} detail="Resepsiyon kuyruğu" tone="blue" />
      <Metric icon={Warehouse} label="Kritik stok" value={String(data.summary.criticalStocks)} detail={data.summary.criticalStocks ? "Kontrol gerekli" : "Tüm stoklar yeterli"} tone="green" />
      <Metric icon={CircleParking} label="Otopark doluluğu" value={`%${data.summary.parkingRate}`} detail={`${data.summary.parkingOccupied} / ${data.summary.parkingTotal} araç`} tone="purple" />
    </div>
    <div className="content-grid wide-left">
      <Card className="card-pad"><CardHeader title="7–10 dakikalık sunum akışı" copy="Her adım bir sonraki ekranın verisini otomatik günceller." />
        <div className="journey-grid">{journey.map((item) => { const Icon = item.icon; return <Link href={item.href} className="journey" key={item.number}><span className="journey-number">{item.number}</span><span className="journey-icon"><Icon size={18} /></span><strong>{item.title}</strong><p>{item.copy}</p><span className="journey-link">Ekranı aç <ArrowRight size={13} /></span></Link>; })}</div>
      </Card>
      <Card className="card-pad"><CardHeader title="Canlı operasyon akışı" copy="Son entegrasyon ve kullanıcı olayları" action={<span className="live-pill"><i />CANLI</span>} /><EventFeed events={data.recentEvents.slice(0, 7)} /></Card>
    </div>
  </div>;
}

function EventFeed({ events }: { events: DashboardData["recentEvents"] }) {
  return <div className="event-feed">{events.map((event) => <div className="event-row" key={event.id}><span className={`event-dot ${event.kind}`} /><div><strong>{event.title}</strong><p>{event.detail}</p></div><time>{time(event.createdAt)}</time></div>)}</div>;
}

function RestaurantScreen({ data, working, call }: ScreenProps) {
  const defaultItem = data.menuItems.find((item) => item.name === "Izgara Köfte") ?? data.menuItems[0];
  const [menuItemId, setMenuItemId] = useState(defaultItem?.id ?? "");
  const [quantity, setQuantity] = useState(2);
  const [location, setLocation] = useState("Oda 305");
  const selected = data.menuItems.find((item) => item.id === menuItemId) ?? defaultItem;
  const total = selected ? selected.unitPrice * quantity : 0;

  async function createOrder() {
    await call("Adisyon oluşturma", "/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ menuItemId, quantity, locationLabel: location }) });
  }

  return <div className="stack">
    <div className="metric-grid">
      <Metric icon={CookingPot} label="Aktif adisyon" value={String(data.summary.activeOrders)} detail="Mutfak kuyruğu" tone="gold" />
      <Metric icon={PackageCheck} label="Teslim edilen" value={String(data.orders.filter((order) => order.status === "DELIVERED").length)} detail="Stok hareketi oluştu" tone="green" />
      <Metric icon={Soup} label="Tanımlı reçete" value={String(data.menuItems.length)} detail={`${data.menuItems.reduce((sum, item) => sum + item.recipe.length, 0)} malzeme bağı`} tone="blue" />
      <Metric icon={Warehouse} label="Kritik stok" value={String(data.summary.criticalStocks)} detail="Eşik altındaki kalem" tone="purple" />
    </div>
    <div className="content-grid restaurant-grid">
      <Card className="card-pad order-builder"><CardHeader title="Yeni adisyon" copy="Sipariş teslim edilene kadar stok değişmez." action={<Badge status="PREPARING">CANLI DEMO</Badge>} />
        <label className="field-label">Menü ürünü</label><select value={menuItemId} onChange={(event) => setMenuItemId(event.target.value)} aria-label="Menü ürünü">{data.menuItems.map((item) => <option value={item.id} key={item.id}>{item.name} • {money(item.unitPrice)}</option>)}</select>
        <label className="field-label">Teslim noktası</label><select value={location} onChange={(event) => setLocation(event.target.value)} aria-label="Teslim noktası"><option>Oda 305</option><option>Teras Restoran • Masa 07</option><option>Lobi Lounge • Masa 03</option></select>
        <div className="quantity-row"><div><span className="field-label">Porsiyon</span><div className="stepper"><button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Porsiyon azalt"><Minus size={14} /></button><strong>{quantity}</strong><button onClick={() => setQuantity(Math.min(20, quantity + 1))} aria-label="Porsiyon artır"><Plus size={14} /></button></div></div><div className="order-total"><span>Adisyon toplamı</span><strong>{money(total)}</strong></div></div>
        <button className="button button-primary button-block" disabled={!menuItemId || Boolean(working)} onClick={createOrder}><ChefHat size={15} />Siparişi mutfağa gönder</button>
      </Card>
      <Card className="card-pad recipe-card"><CardHeader title="Porsiyon reçetesi" copy={`${selected?.name ?? "—"} • gramajlar yönetim tarafından belirlenir`} action={<SimulationBadge label="REÇETE" />} />
        <div className="recipe-visual"><div className="plate"><UtensilsCrossed size={30} /></div><div><span>Porsiyon başına</span><strong>{selected?.recipe.length ?? 0} stok kalemi</strong><small>Teslim anında birlikte işlenir</small></div></div>
        <div className="recipe-list">{selected?.recipe.map((item) => <div key={item.ingredient}><span><i />{item.ingredient}</span><strong>{item.displayQuantity}</strong></div>)}</div>
        <div className="recipe-result"><ShieldCheck size={16} /><span>{quantity} porsiyon teslim edilirse</span><strong>{selected?.recipe.map((item) => `${item.ingredient}: ${item.quantityPerPortion * quantity}${item.baseUnit === "GRAM" ? " g" : " adet"}`).join(" • ")}</strong></div>
      </Card>
    </div>
    <Card><div className="card-pad"><CardHeader title="Adisyon akışı" copy="Teslim butonu reçeteyi aynı veritabanı işlemi içinde stoktan düşürür." /></div>
      <div className="table-wrap"><table><thead><tr><th>Adisyon</th><th>Nokta / misafir</th><th>Sipariş</th><th>Tutar</th><th>Durum</th><th>Stok sonucu</th><th>İşlem</th></tr></thead><tbody>{data.orders.length ? data.orders.map((order) => <tr key={order.id} data-testid={`order-${order.code}`}><td><strong>{order.code}</strong><small>{time(order.createdAt)}</small></td><td><strong>{order.locationLabel}</strong><small>{order.guestName ?? "Restoran misafiri"}</small></td><td>{order.lines.map((line) => <div key={line.item}><strong>{line.quantity} × {line.item}</strong></div>)}</td><td><strong>{money(order.totalAmount)}</strong></td><td><Badge status={order.status} /></td><td>{order.stockMovements.length ? <div className="movement-mini">{order.stockMovements.map((movement) => <span key={movement.ingredient}>{movement.ingredient} <strong>−{movement.displayQuantity}</strong></span>)}</div> : <span className="muted">Henüz stok düşmedi</span>}</td><td><button className="button button-small button-primary" disabled={order.status === "DELIVERED" || Boolean(working)} onClick={() => call("Sipariş teslimi", `/api/orders/${order.id}/deliver`, { method: "POST" })}>{order.status === "DELIVERED" ? <><Check size={13} />Teslim edildi</> : <><PackageCheck size={13} />Teslim et</>}</button></td></tr>) : <tr><td colSpan={7}><div className="empty-state"><ChefHat size={24} /><strong>Henüz adisyon yok</strong><span>İlk örnek siparişi yukarıdaki formdan oluşturun.</span></div></td></tr>}</tbody></table></div>
    </Card>
    <div className="content-grid wide-left">
      <Card><div className="card-pad"><CardHeader title="Mutfak stokları" copy="Temel birimde saklanır, ekranda okunabilir ölçüye çevrilir." /></div><div className="table-wrap"><table><thead><tr><th>Malzeme</th><th>Depo</th><th>Mevcut</th><th>Durum</th></tr></thead><tbody>{data.inventories.map((row) => <tr key={row.id}><td><strong>{row.ingredient}</strong></td><td>{row.location}</td><td><strong>{row.displayQuantity}</strong></td><td><Badge status={row.critical ? "CRITICAL" : "ACTIVE"}>{row.critical ? "Kritik" : "Yeterli"}</Badge></td></tr>)}</tbody></table></div></Card>
      <Card className="card-pad"><CardHeader title="Son stok hareketleri" copy="Adisyon referansı ile denetlenebilir kayıt" />{data.stockMovements.length ? <div className="stock-feed">{data.stockMovements.slice(0, 8).map((movement) => <div key={movement.id}><span className="stock-icon"><ArrowRight size={13} /></span><div><strong>{movement.ingredient}</strong><small>{movement.reference} • {movement.location}</small></div><b>−{movement.displayQuantity}</b></div>)}</div> : <div className="empty-state compact"><Warehouse size={22} /><strong>Hareket bekleniyor</strong><span>Bir sipariş teslim edildiğinde burada görünecek.</span></div>}</Card>
    </div>
  </div>;
}

function ReceptionScreen({ data, working, call }: ScreenProps) {
  return <div className="stack">
    <div className="metric-grid">
      <Metric icon={BedDouble} label="Konaklayan" value={String(data.summary.occupiedRooms)} detail={`${data.summary.totalRooms} oda kapasitesi`} tone="gold" />
      <Metric icon={LogIn} label="Giriş bekleyen" value={String(data.reservations.filter((r) => r.status === "RESERVED").length)} detail="Mobil beyan hazır" tone="blue" />
      <Metric icon={KeyRound} label="Aktif dijital anahtar" value={String(data.reservations.filter((r) => r.digitalKey?.status === "ACTIVE").length)} detail="NFC simülasyonu" tone="green" />
      <Metric icon={MessageSquareText} label="Açık talep" value={String(data.summary.openRequests)} detail="Resepsiyon kuyruğu" tone="purple" />
    </div>
    <Card><div className="card-pad"><CardHeader title="Konaklama ve dijital anahtarlar" copy="Mobil beyanlar OPERA PMS simülasyonuna otomatik işlenir." action={<SimulationBadge label="OPERA PMS" />} /></div>
      <div className="table-wrap"><table><thead><tr><th>Misafir</th><th>Oda</th><th>Rezervasyon</th><th>Konaklama</th><th>Dijital anahtar</th><th>İşlem</th></tr></thead><tbody>{data.reservations.map((reservation) => <tr key={reservation.id}><td><strong>{reservation.guest.name}</strong><small>{reservation.guest.phoneMasked}</small></td><td><span className="room-chip">{reservation.roomNumber}</span></td><td><strong>{reservation.code}</strong><small>{date(reservation.checkInDate)} – {date(reservation.checkOutDate)}</small></td><td><Badge status={reservation.status} /></td><td>{reservation.digitalKey ? <div><Badge status={reservation.digitalKey.status} /><small>Son erişim: {reservation.digitalKey.lastAccess ? time(reservation.digitalKey.lastAccess.createdAt) : "—"}</small></div> : <span className="muted">Henüz üretilmedi</span>}</td><td>{reservation.status === "RESERVED" ? <button className="button button-small button-primary" disabled={Boolean(working)} onClick={() => call("Check-in", `/api/stays/${reservation.id}/check-in`, { method: "POST" })}><LogIn size={13} />Check-in</button> : reservation.status === "CHECKED_IN" ? <button className="button button-small button-ghost" disabled={Boolean(working)} onClick={() => call("Check-out", `/api/stays/${reservation.id}/check-out`, { method: "POST" })}><LogOut size={13} />Check-out</button> : <Badge status="COMPLETED">Tamamlandı</Badge>}</td></tr>)}</tbody></table></div>
    </Card>
    <div className="content-grid wide-left">
      <Card><div className="card-pad"><CardHeader title="Misafir ihtiyaç takip sistemi" copy="Telefonla arama yerine uygulamadan açılan talepler" /></div><RequestTable requests={data.requests} working={working} call={call} /></Card>
      <Card className="card-pad"><CardHeader title="OPERA işlem akışı" copy="Dış bağlantı yerine deterministik sunum kayıtları" action={<span className="live-pill"><i />AKTİF</span>} /><div className="integration-feed">{data.integrations.filter((event) => event.provider.includes("OPERA")).slice(0, 7).map((event) => <div key={event.id}><span className="integration-logo">OP</span><div><strong>{event.operation.replaceAll("_", " ")}</strong><p>{event.detail}</p><small>{event.provider} • {time(event.createdAt)}</small></div><Badge status={event.outcome} /></div>)}</div></Card>
    </div>
  </div>;
}

function RequestTable({ requests, working, call }: { requests: DashboardData["requests"]; working: string | null; call: ScreenProps["call"] }) {
  return <div className="table-wrap"><table><thead><tr><th>Talep</th><th>Misafir / oda</th><th>İhtiyaç</th><th>Öncelik</th><th>Durum</th><th>İşlem</th></tr></thead><tbody>{requests.map((request) => <tr key={request.id}><td><strong>{request.code}</strong><small>{time(request.createdAt)}</small></td><td><strong>{request.guest}</strong><small>Oda {request.roomNumber}</small></td><td><strong>{request.type}</strong><small>{request.detail}</small></td><td><Badge status={request.priority === "HIGH" ? "CRITICAL" : "ACTIVE"}>{request.priority === "HIGH" ? "Yüksek" : "Normal"}</Badge></td><td><Badge status={request.status} /></td><td>{request.status === "NEW" ? <button className="button button-small button-primary" disabled={Boolean(working)} onClick={() => call("Talebi işleme alma", `/api/guest-requests/${request.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "IN_PROGRESS" }) })}>İşleme al</button> : request.status === "IN_PROGRESS" ? <button className="button button-small button-success" disabled={Boolean(working)} onClick={() => call("Talep tamamlama", `/api/guest-requests/${request.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "COMPLETED" }) })}><Check size={13} />Tamamla</button> : <span className="completed-text"><Check size={13} />Kapandı</span>}</td></tr>)}</tbody></table></div>;
}

function MobileScreen({ data, working, call }: ScreenProps) {
  const reservation = data.reservations.find((item) => item.guest.name === "Deniz Yılmaz") ?? data.reservations[0];
  const [requestType, setRequestType] = useState("HAVLU");
  const [doorOpen, setDoorOpen] = useState(false);
  const detailByType: Record<string, string> = { HAVLU: "2 adet temiz havlu rica ediyorum", TEMİZLİK: "Oda temizliği rica ediyorum", TEKNİK: "Teknik destek rica ediyorum", "ODA SERVİSİ": "Oda servisi ile görüşmek istiyorum" };
  const guestRequests = data.requests.filter((request) => request.roomNumber === reservation?.roomNumber);

  async function tapKey() {
    if (!reservation?.digitalKey) return;
    const result = await call("NFC kapı erişimi", `/api/digital-keys/${reservation.digitalKey.id}/tap`, { method: "POST" });
    if (result) { setDoorOpen(true); window.setTimeout(() => setDoorOpen(false), 3200); }
  }

  if (!reservation) return null;
  return <div className="mobile-stage">
    <div className="mobile-copy">
      <SimulationBadge label="MOBİL UYGULAMA" />
      <h2>Misafir, resepsiyonu<br />aramadan ilerler.</h2>
      <p>Giriş ve çıkış beyanı, NFC dijital anahtar ve ihtiyaç talepleri tek uygulama içinden yönetilir.</p>
      <div className="mobile-feature"><span><LogIn size={17} /></span><div><strong>Otomatik giriş</strong><p>OPERA PMS kaydı ve oda durumu anında güncellenir.</p></div></div>
      <div className="mobile-feature"><span><KeyRound size={17} /></span><div><strong>Kartsız oda erişimi</strong><p>Aktif konaklamaya bağlı süreli dijital anahtar.</p></div></div>
      <div className="mobile-feature"><span><MessageSquareText size={17} /></span><div><strong>Takip edilebilir talepler</strong><p>Misafir talebinin durumunu telefonundan izler.</p></div></div>
    </div>
    <div className={`phone ${doorOpen ? "phone-unlocked" : ""}`}>
      <div className="phone-notch"><span /></div>
      <div className="phone-screen">
        <div className="phone-top"><div><small>HOŞ GELDİNİZ</small><strong>{reservation.guest.name}</strong></div><span className="phone-avatar">DY</span></div>
        <div className="stay-card"><div className="stay-card-top"><span>OTEL360</span><SimulationBadge label="DEMO" /></div><div className="room-number"><span>ODA</span><strong>{reservation.roomNumber}</strong></div><div className="stay-meta"><div><small>GİRİŞ</small><strong>{date(reservation.checkInDate)}</strong></div><div><small>ÇIKIŞ</small><strong>{date(reservation.checkOutDate)}</strong></div><div><small>DURUM</small><Badge status={reservation.status} /></div></div></div>
        {reservation.status === "RESERVED" && <button className="phone-primary" disabled={Boolean(working)} onClick={() => call("Mobil check-in", `/api/stays/${reservation.id}/check-in`, { method: "POST" })}><LogIn size={17} /><span><strong>Mobil check-in yap</strong><small>OPERA PMS’e otomatik işle</small></span><ChevronRight size={16} /></button>}
        {reservation.status === "CHECKED_IN" && <>
          <button className="digital-key" disabled={Boolean(working)} onClick={tapKey}><div className="key-signal"><ScanLine size={26} /></div><div><span>DİJİTAL ODA ANAHTARI</span><strong>NFC ile kapıyı aç</strong><small>Telefonu kilide yaklaştırın</small></div><KeyRound size={21} /></button>
          <div className="phone-section"><div className="phone-section-head"><strong>Bir ihtiyacınız mı var?</strong><span>Resepsiyon</span></div><div className="request-chips">{["HAVLU", "TEMİZLİK", "TEKNİK", "ODA SERVİSİ"].map((type) => <button key={type} className={requestType === type ? "active" : ""} onClick={() => setRequestType(type)}>{type === "HAVLU" ? "2 Havlu" : type === "TEMİZLİK" ? "Temizlik" : type === "TEKNİK" ? "Teknik" : "Oda Servisi"}</button>)}</div><button className="request-send" disabled={Boolean(working)} onClick={() => call("Misafir talebi", "/api/guest-requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reservationId: reservation.id, type: requestType, detail: detailByType[requestType] }) })}><MessageSquareText size={15} />Talebi resepsiyona gönder</button></div>
          {guestRequests.length > 0 && <div className="phone-section request-status"><div className="phone-section-head"><strong>Son talebim</strong><Badge status={guestRequests[0].status} /></div><p>{guestRequests[0].detail}</p><small>{guestRequests[0].code}</small></div>}
          <button className="checkout-link" disabled={Boolean(working)} onClick={() => call("Mobil check-out", `/api/stays/${reservation.id}/check-out`, { method: "POST" })}>Konaklamayı tamamla ve check-out yap</button>
        </>}
        {reservation.status === "CHECKED_OUT" && <div className="phone-complete"><Check size={23} /><strong>Check-out tamamlandı</strong><p>Dijital anahtarınız güvenli biçimde iptal edildi.</p></div>}
        <div className="phone-nav"><span className="active"><Hotel size={16} />Ana sayfa</span><span><ConciergeBell size={16} />Hizmetler</span><span><CreditCard size={16} />Hesabım</span></div>
      </div>
      {doorOpen && <div className="unlock-overlay"><span><DoorOpen size={28} /></span><strong>Kapı açıldı</strong><small>NFC • SİMÜLASYON</small></div>}
    </div>
  </div>;
}

function ParkingScreen({ data, working, call }: ScreenProps) {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("/demo/otel-giris-araci.png");
  const [analysis, setAnalysis] = useState<ParkingAnalysis | null>(null);
  const latest = data.detections[0];
  const displayedPlate = analysis ? analysis.plateText : (latest?.plate ?? "34 OTL 360");
  const displayedBrand = analysis ? analysis.brand : (latest?.brand ?? "Araç");
  const displayedModel = analysis ? analysis.model : (latest?.model ?? "analiz bekliyor");
  const displayedProvider = analysis?.provider ?? latest?.provider ?? (data.config.geminiConfigured ? "GEMINI_VISION" : "SIMULATION");
  const activeTrackedVehicle = data.parkingSpots.find((spot) => spot.vehicle?.plate === displayedPlate);

  useEffect(() => () => {
    if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function selectImage(file: File | null) {
    if (!file) return;
    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setAnalysis(null);
  }

  async function analyzeImage() {
    let image = selectedImage;
    if (!image) {
      const response = await fetch("/demo/otel-giris-araci.png");
      if (!response.ok) return;
      image = new File([await response.blob()], "otel-giris-araci.png", { type: "image/png" });
    }
    const form = new FormData();
    form.set("image", image);
    const result = await call("Gemini Vision analizi", "/api/parking/vision", { method: "POST", body: form });
    if (result?.analysis) setAnalysis(result.analysis as ParkingAnalysis);
  }

  function verificationText(provider: string, score: number | null | undefined, subject: string) {
    if (provider === "GEMINI_VISION") return `${subject} şeması doğrulandı`;
    return score == null ? "Sunum simülasyonu" : `Simülasyon güveni %${score}`;
  }

  return <div className="stack">
    <div className="metric-grid">
      <Metric icon={CircleParking} label="Toplam kapasite" value={String(data.summary.parkingTotal)} detail="A ve B bölgeleri" tone="gold" />
      <Metric icon={CarFront} label="Park hâlindeki araç" value={String(data.summary.parkingOccupied)} detail={`%${data.summary.parkingRate} doluluk`} tone="blue" />
      <Metric icon={MapPin} label="Müsait yer" value={String(data.summary.parkingTotal - data.summary.parkingOccupied)} detail="Otomatik atamaya hazır" tone="green" />
      <Metric icon={Camera} label="Bugünkü AI olayı" value={String(data.detections.length)} detail="Plaka ve model kaydı" tone="purple" />
    </div>
    <div className="parking-grid">
      <Card className="camera-card">
        <div className="camera-toolbar"><div><span className="camera-live"><i />GÖRSEL ANALİZ</span><strong>KAMERA-01 • OTEL GİRİŞİ</strong></div><span className={`vision-badge ${data.config.geminiConfigured ? "live" : "fallback"}`}><BrainCircuit size={11} />{data.config.geminiConfigured ? "GEMINI VISION • CANLI" : "GEMINI YEDEKLİ • DEMO"}</span></div>
        <div className="camera-view has-image" style={{ backgroundImage: `linear-gradient(180deg, rgba(7,17,31,.04), rgba(7,17,31,.26)), url("${previewUrl}")` }}><div className="camera-grid-lines" /><div className="scan-box"><span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" /><small>GEMINI ARAÇ ALGILAMA ALANI</small></div><div className="camera-time">YÜKLENEN KARE • DOSYA SAKLANMAZ</div></div>
        <div className="camera-upload"><label className="file-picker"><ImageUp size={16} /><span><strong>{selectedImage?.name ?? "Örnek kamera karesi hazır"}</strong><small>JPEG, PNG veya WEBP • en fazla 8 MB</small></span><input aria-label="Araç görseli seç" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => selectImage(event.target.files?.[0] ?? null)} /></label><p><ShieldCheck size={14} />Görsel yalnız analiz sırasında bellekte işlenir; dosya olarak saklanmaz.</p></div>
        {analysis?.warnings.length ? <div className={`vision-warning ${analysis.needsHumanReview ? "review" : ""}`}><ShieldCheck size={14} /><span><strong>{analysis.needsHumanReview ? "İnsan doğrulaması gerekli" : "Analiz notu"}</strong>{analysis.warnings[0]}</span></div> : null}
        <div className="recognition"><div><span>PLAKA</span><strong>{displayedPlate ?? "Okunamadı"}</strong><small>{verificationText(displayedProvider, latest?.plateConfidence, "Plaka")}</small></div><div><span>MARKA / MODEL</span><strong>{[displayedBrand, displayedModel].filter(Boolean).join(" ") || "Belirsiz"}</strong><small>{verificationText(displayedProvider, latest?.modelConfidence, "Araç")}</small></div><div><span>ATANAN YER</span><strong>{activeTrackedVehicle?.code ?? latest?.spot ?? "Bekliyor"}</strong><small>{activeTrackedVehicle ? "Araç park hâlinde" : analysis?.needsHumanReview ? "Atama yapılmadı" : "Analiz sonrası otomatik"}</small></div></div>
        <div className="camera-actions"><button className="button button-primary" disabled={Boolean(working) || Boolean(activeTrackedVehicle)} onClick={analyzeImage}><BrainCircuit size={15} />Gemini ile analiz et</button><button className="button button-ghost" disabled={Boolean(working) || Boolean(activeTrackedVehicle)} onClick={() => call("Simülasyonla araç girişi", "/api/parking/simulate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ direction: "ENTRY" }) })}><LogIn size={15} />Simülasyonla giriş</button><button className="button button-ghost" disabled={Boolean(working) || !activeTrackedVehicle} onClick={() => call("Araç çıkışı", "/api/parking/simulate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ direction: "EXIT", plate: activeTrackedVehicle?.vehicle?.plate }) })}><LogOut size={15} />Araç çıkışı</button></div>
      </Card>
      <Card className="card-pad parking-map-card"><CardHeader title="Park yeri haritası" copy="Araçların konumu anlık izlenir." action={<span className="live-pill"><i />{data.summary.parkingTotal - data.summary.parkingOccupied} MÜSAİT</span>} /><div className="parking-legend"><span><i className="available" />Müsait</span><span><i className="occupied" />Dolu</span><span><i className="demo" />Son tanınan araç</span></div><div className="parking-map"><div className="parking-lane">GİRİŞ <ArrowRight size={14} /></div>{data.parkingSpots.map((spot) => <div className={`parking-spot ${spot.status.toLowerCase()} ${spot.vehicle?.plate === displayedPlate ? "demo-car" : ""}`} key={spot.id}><span>{spot.code}</span>{spot.vehicle ? <><CarFront size={24} /><strong>{spot.vehicle.plate}</strong><small>{spot.vehicle.brand} {spot.vehicle.model}</small></> : <><CircleParking size={23} /><strong>MÜSAİT</strong><small>{spot.zone}</small></>}</div>)}</div></Card>
    </div>
    <Card><div className="card-pad"><CardHeader title="Kamera olay geçmişi" copy="Yapılandırılmış sonuç saklanır; yüklenen görsel saklanmaz." action={<span className="vision-badge live"><BrainCircuit size={11} />GEMINI VISION + FALLBACK</span>} /></div><div className="table-wrap"><table><thead><tr><th>Zaman</th><th>Kamera</th><th>Yön</th><th>Plaka</th><th>Araç</th><th>Doğrulama</th><th>Park yeri</th></tr></thead><tbody>{data.detections.length ? data.detections.map((detection) => <tr key={detection.id}><td><strong>{time(detection.createdAt)}</strong><small>{date(detection.createdAt)}</small></td><td>{detection.camera}</td><td><Badge status={detection.direction} /></td><td><span className="plate">{detection.plate}</span></td><td><strong>{detection.brand} {detection.model}</strong></td><td><strong>{detection.provider === "GEMINI_VISION" ? "Gemini şeması" : `Simülasyon %${detection.plateConfidence ?? "—"}`}</strong><small>{detection.needsHumanReview ? "İnceleme gerekli" : detection.provider === "GEMINI_VISION" ? "Canlı analiz" : `Model %${detection.modelConfidence ?? "—"}`}</small></td><td><span className="room-chip">{detection.spot ?? "—"}</span></td></tr>) : <tr><td colSpan={7}><div className="empty-state"><Camera size={24} /><strong>Yeni kamera olayı bekleniyor</strong><span>Örnek kareyi Gemini ile analiz edin veya sunum simülasyonunu çalıştırın.</span></div></td></tr>}</tbody></table></div></Card>
  </div>;
}
