import React, { useEffect, useMemo, useState } from "react";

/*
  StyleRock Barber System V2
  React + Vite + Tailwind + localStorage
  Sin iconos externos. Código limpio para evitar errores TSX/JSX.
*/

const todayISO = () => new Date().toISOString().slice(0, 10);

const money = (value) =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const initialSettings = {
  businessName: "StyleRock Barbería",
  systemName: "StyleRock Barber System",
  logoUrl: "",
};

const initialClients = [
  { id: 1, name: "Juan Pérez", phone: "+56 9 1111 2222", instagram: "@juanp", notes: "Le gusta Fade bajo", vip: true },
  { id: 2, name: "Matías Rojas", phone: "+56 9 3333 4444", instagram: "@matirock", notes: "Corte cada 15 días", vip: false },
];

const initialServices = [
  { id: 1, name: "Fade Premium", price: 12000, duration: 45, commission: 40, category: "Premium" },
  { id: 2, name: "Corte Clásico", price: 9000, duration: 35, commission: 35, category: "Corte" },
  { id: 3, name: "Corte + Barba", price: 15000, duration: 60, commission: 40, category: "Combo" },
  { id: 4, name: "Perfilado de Barba", price: 7000, duration: 25, commission: 30, category: "Barba" },
];

const initialBarbers = [
  { id: 1, name: "Rock Barber", role: "Barbero Principal", baseSalary: 450000, phone: "+56 9 5555 1111", active: true },
  { id: 2, name: "Junior Barber", role: "Barbero", baseSalary: 350000, phone: "+56 9 5555 2222", active: true },
];

const initialInventory = [
  { id: 1, name: "Cera Matte", category: "Styling", stock: 8, critical: 5, cost: 3500, salePrice: 7000 },
  { id: 2, name: "Navajas", category: "Insumos", stock: 20, critical: 15, cost: 100, salePrice: 0 },
  { id: 3, name: "Alcohol Barber", category: "Limpieza", stock: 3, critical: 4, cost: 2500, salePrice: 0 },
];

const initialSales = [
  { id: 1, clientId: 1, serviceId: 1, barberId: 1, payment: "Débito", tip: 1000, discount: 0, date: todayISO() },
  { id: 2, clientId: 2, serviceId: 3, barberId: 1, payment: "Efectivo", tip: 0, discount: 1000, date: todayISO() },
];

const initialAppointments = [
  { id: 1, clientId: 1, serviceId: 1, barberId: 1, date: todayISO(), time: "13:00", status: "Pendiente" },
  { id: 2, clientId: 2, serviceId: 3, barberId: 2, date: todayISO(), time: "15:30", status: "Confirmada" },
];

const STORAGE_KEYS = [
  "stylerock_settings",
  "stylerock_clients",
  "stylerock_services",
  "stylerock_barbers",
  "stylerock_inventory",
  "stylerock_sales",
  "stylerock_appointments",
];

function loadStorage(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.error("Error loading localStorage", key, error);
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Error saving localStorage", key, error);
  }
}

function findById(list, id) {
  return list.find((item) => Number(item.id) === Number(id));
}

function getClientName(clients, id) {
  const item = findById(clients, id);
  return item ? item.name : "Cliente";
}

function getServiceName(services, id) {
  const item = findById(services, id);
  return item ? item.name : "Servicio";
}

function getBarberName(barbers, id) {
  const item = findById(barbers, id);
  return item ? item.name : "Barbero";
}

function calculateSaleTotal(sale, services) {
  const service = findById(services, sale.serviceId);
  const price = service ? Number(service.price) : 0;
  const tip = Number(sale.tip || 0);
  const discount = Number(sale.discount || 0);
  return Math.max(0, price + tip - discount);
}

function getSalesTotal(sales, services, date) {
  return sales
    .filter((sale) => !date || sale.date === date)
    .reduce((sum, sale) => sum + calculateSaleTotal(sale, services), 0);
}

function getCommissionTotal(sales, services, barberId) {
  return sales.reduce((sum, sale) => {
    if (barberId && Number(sale.barberId) !== Number(barberId)) return sum;
    const service = findById(services, sale.serviceId);
    const commission = service ? Number(service.commission || 0) : 0;
    return sum + (calculateSaleTotal(sale, services) * commission) / 100;
  }, 0);
}

function paymentTotals(sales, services) {
  return sales.reduce((acc, sale) => {
    const key = sale.payment || "Sin método";
    acc[key] = (acc[key] || 0) + calculateSaleTotal(sale, services);
    return acc;
  }, {});
}

function runLogicTests() {
  const testServices = [{ id: 1, name: "Test", price: 10000, commission: 40 }];
  const testSales = [
    { id: 1, serviceId: 1, barberId: 1, payment: "Efectivo", tip: 1000, discount: 500, date: "2026-05-11" },
    { id: 2, serviceId: 1, barberId: 1, payment: "Débito", tip: 0, discount: 15000, date: "2026-05-11" },
    { id: 3, serviceId: 1, barberId: 2, payment: "Efectivo", tip: 0, discount: 0, date: "2026-05-12" },
  ];

  console.assert(calculateSaleTotal(testSales[0], testServices) === 10500, "total con propina/descuento");
  console.assert(calculateSaleTotal(testSales[1], testServices) === 0, "total no negativo");
  console.assert(getSalesTotal(testSales, testServices, "2026-05-11") === 10500, "total por fecha");
  console.assert(getCommissionTotal(testSales, testServices, 1) === 4200, "comisión por barbero");
  console.assert(paymentTotals(testSales, testServices).Efectivo === 20500, "total por método pago");
  console.assert(Array.isArray(initialAppointments), "agenda inicial válida");
}

runLogicTests();

function Icon({ children, size = "text-xl" }) {
  return <span className={size + " leading-none"}>{children}</span>;
}

function Button({ children, onClick, variant = "primary", type = "button" }) {
  let styles = "bg-red-700 text-white hover:bg-red-600 shadow-lg shadow-red-950/30";
  if (variant === "danger") styles = "bg-zinc-900 text-red-400 hover:bg-red-950 border border-red-900/60";
  if (variant === "secondary") styles = "bg-zinc-900 text-zinc-100 hover:bg-zinc-800 border border-zinc-800";

  return (
    <button type={type} onClick={onClick} className={"inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-black transition " + styles}>
      {children}
    </button>
  );
}

function Card({ children, className = "" }) {
  return <div className={"sr-card rounded-3xl border border-red-950/60 bg-zinc-950/80 shadow-xl shadow-black/40 " + className}>{children}</div>;
}

function Header({ title, subtitle }) {
  return (
    <div>
      <h1 className="text-3xl font-black text-white">{title}</h1>
      <p className="mt-1 text-zinc-500">{subtitle}</p>
    </div>
  );
}

function LogoBox({ settings, size = "large" }) {
  const boxSize = size === "small" ? "h-14 w-14" : "h-24 w-24";
  const textSize = size === "small" ? "text-xl" : "text-4xl";

  if (settings.logoUrl) {
    return (
      <div className={boxSize + " overflow-hidden rounded-2xl border border-red-900/70 bg-black p-1 shadow-lg shadow-red-950/40"}>
        <img src={settings.logoUrl} alt="Logo StyleRock" className="h-full w-full object-contain" />
      </div>
    );
  }

  return (
    <div className={boxSize + " flex items-center justify-center rounded-2xl border border-red-900/70 bg-black text-red-500 shadow-lg shadow-red-950/40"}>
      <span className={textSize + " font-black"}>SR</span>
    </div>
  );
}

function Sidebar({ view, setView, settings }) {
  const items = [
    { key: "dashboard", label: "Dashboard", icon: "🏠" },
    { key: "sales", label: "Caja / Ventas", icon: "💰" },
    { key: "clients", label: "Clientes", icon: "👥" },
    { key: "services", label: "Servicios", icon: "✂️" },
    { key: "agenda", label: "Agenda", icon: "📅" },
    { key: "inventory", label: "Inventario", icon: "📦" },
    { key: "barbers", label: "Personal", icon: "💈" },
    { key: "reports", label: "Reportes", icon: "📊" },
    { key: "settings", label: "Configuración", icon: "⚙️" },
  ];

  return (
    <aside className="w-72 shrink-0 min-h-screen border-r border-red-950/50 bg-black/90 p-5 text-zinc-100">
      <div className="mb-6 rounded-2xl border border-red-900/60 bg-zinc-950 p-4 shadow-lg shadow-red-950/30">
        <div className="flex items-center gap-3">
          <LogoBox settings={settings} size="small" />
          <div>
            <div className="text-xs uppercase tracking-[0.25em] text-red-500">StyleRock</div>
            <div className="mt-1 text-xl font-black tracking-tight">Barber System</div>
            <div className="mt-1 text-xs text-zinc-500">V2 · Gestión Pro</div>
          </div>
        </div>
      </div>

      <nav className="space-y-2">
        {items.map((item) => {
          const active = view === item.key;
          const activeClass = active ? "bg-red-700 text-white shadow-lg shadow-red-950/50" : "text-zinc-400 hover:bg-zinc-900 hover:text-white";
          return (
            <button key={item.key} onClick={() => setView(item.key)} className={"flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition " + activeClass}>
              <Icon>{item.icon}</Icon>
              <span className="font-semibold">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

function StatCard({ title, value, icon, note }) {
  return (
    <Card className="sr-stat-card min-h-[150px]">
      <div className="sr-stat-inner flex h-full items-center justify-between p-7">
        <div>
          <p className="text-sm text-zinc-500">{title}</p>
          <h3 className="mt-3 text-3xl font-black text-white">{value}</h3>
          {note ? <p className="mt-3 text-xs text-zinc-500">{note}</p> : null}
        </div>
        <div className="rounded-2xl bg-red-700/20 p-4 text-red-500">
          <Icon size="text-3xl">{icon}</Icon>
        </div>
      </div>
    </Card>
  );
}

function Panel({ title, children }) {
  return (
    <Card className="sr-panel-card min-h-[210px]">
      <div className="sr-panel-inner p-7">
        <h2 className="mb-6 text-xl font-black text-white">{title}</h2>
        <div className="space-y-4">{children}</div>
      </div>
    </Card>
  );
}

function Row({ left, right, action }) {
  return (
    <div className="sr-row flex items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-black/40 px-5 py-4">
      <span className="min-w-0 flex-1 truncate text-sm text-zinc-300">{left}</span>
      <span className="text-sm font-bold text-red-400">{right}</span>
      {action ? action : null}
    </div>
  );
}

function EmptyState({ text }) {
  return <div className="rounded-xl border border-zinc-800 bg-black/40 px-4 py-6 text-center text-sm text-zinc-500">{text}</div>;
}

function Input({ label, value, onChange, type = "text" }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">{label}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-2xl border border-zinc-800 bg-black px-4 py-3 text-sm text-white outline-none transition focus:border-red-700" />
    </label>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-2xl border border-zinc-800 bg-black px-4 py-3 text-sm text-white outline-none transition focus:border-red-700">
        {options.length === 0 ? <option value="">Sin datos</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

function Dashboard({ sales, services, clients, appointments, inventory, settings }) {
  const today = todayISO();
  const salesToday = sales.filter((sale) => sale.date === today);
  const totalToday = getSalesTotal(sales, services, today);
  const pendingAppointments = appointments.filter((appointment) => appointment.date === today && appointment.status !== "Cancelada");
  const lowStock = inventory.filter((product) => Number(product.stock) <= Number(product.critical));
  const todayCommissions = getCommissionTotal(salesToday, services);

  return (
    <section className="sr-section space-y-8">
      <div className="flex items-center justify-between gap-4">
        <Header title="Dashboard V2" subtitle={"Vista rápida de " + settings.businessName} />
        <LogoBox settings={settings} />
      </div>

      <div className="sr-stats-grid grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Ventas Hoy" value={money(totalToday)} icon="💰" note="Caja del día" />
        <StatCard title="Clientes" value={clients.length} icon="👥" note="Base registrada" />
        <StatCard title="Comisiones Hoy" value={money(todayCommissions)} icon="💈" note="Personal" />
        <StatCard title="Stock Crítico" value={lowStock.length} icon="📦" note="Inventario" />
      </div>

      <div className="sr-panels-grid grid gap-6 xl:grid-cols-3">
        <Panel title="Últimas ventas">
          {sales.length === 0 ? <EmptyState text="No existen ventas registradas." /> : null}
          {sales.slice(0, 5).map((sale) => (
            <Row key={sale.id} left={getClientName(clients, sale.clientId) + " · " + getServiceName(services, sale.serviceId)} right={money(calculateSaleTotal(sale, services))} />
          ))}
        </Panel>

        <Panel title="Próximas reservas">
          {pendingAppointments.length === 0 ? <EmptyState text="No hay reservas para hoy." /> : null}
          {pendingAppointments.map((appointment) => (
            <Row key={appointment.id} left={appointment.time + " · " + getClientName(clients, appointment.clientId)} right={getServiceName(services, appointment.serviceId)} />
          ))}
        </Panel>

        <Panel title="Alertas de inventario">
          {lowStock.length === 0 ? <EmptyState text="Inventario sin alertas." /> : null}
          {lowStock.map((product) => (
            <Row key={product.id} left={product.name + " · Stock " + product.stock} right={"Mín. " + product.critical} />
          ))}
        </Panel>
      </div>
    </section>
  );
}

function Sales({ sales, setSales, clients, services, barbers }) {
  const [form, setForm] = useState({
    clientId: clients[0] ? clients[0].id : "",
    serviceId: services[0] ? services[0].id : "",
    barberId: barbers[0] ? barbers[0].id : "",
    payment: "Efectivo",
    tip: 0,
    discount: 0,
  });

  const selectedService = findById(services, form.serviceId);
  const total = calculateSaleTotal(form, services);

  function addSale() {
    if (!form.clientId || !form.serviceId || !form.barberId) return;
    const newSale = {
      id: Date.now(),
      clientId: Number(form.clientId),
      serviceId: Number(form.serviceId),
      barberId: Number(form.barberId),
      payment: form.payment,
      tip: Number(form.tip || 0),
      discount: Number(form.discount || 0),
      date: todayISO(),
    };
    setSales([newSale].concat(sales));
  }

  return (
    <section className="sr-section space-y-8">
      <Header title="Caja / Ventas" subtitle="Registra servicios, pagos, descuentos, propinas y barbero" />
      <div className="sr-panels-grid grid gap-6 xl:grid-cols-3">
        <Panel title="Nueva venta">
          <Select label="Cliente" value={form.clientId} onChange={(value) => setForm({ ...form, clientId: value })} options={clients.map((client) => ({ value: client.id, label: client.name }))} />
          <Select label="Servicio" value={form.serviceId} onChange={(value) => setForm({ ...form, serviceId: value })} options={services.map((service) => ({ value: service.id, label: service.name + " · " + money(service.price) }))} />
          <Select label="Barbero" value={form.barberId} onChange={(value) => setForm({ ...form, barberId: value })} options={barbers.map((barber) => ({ value: barber.id, label: barber.name }))} />
          <Select label="Método de pago" value={form.payment} onChange={(value) => setForm({ ...form, payment: value })} options={["Efectivo", "Débito", "Crédito", "Transferencia"].map((payment) => ({ value: payment, label: payment }))} />
          <Input label="Propina" type="number" value={form.tip} onChange={(value) => setForm({ ...form, tip: value })} />
          <Input label="Descuento" type="number" value={form.discount} onChange={(value) => setForm({ ...form, discount: value })} />
          <div className="rounded-2xl bg-red-700/20 p-4 text-center text-2xl font-black text-white">TOTAL {money(total)}</div>
          <Button onClick={addSale}><Icon>➕</Icon> Cobrar</Button>
          {selectedService ? <p className="text-center text-xs text-zinc-500">Duración {selectedService.duration} min · Comisión {selectedService.commission}%</p> : null}
        </Panel>

        <div className="xl:col-span-2">
          <Panel title="Historial de ventas">
            {sales.length === 0 ? <EmptyState text="Aún no existen ventas." /> : null}
            {sales.map((sale) => (
              <Row
                key={sale.id}
                left={sale.date + " · " + getClientName(clients, sale.clientId) + " · " + getServiceName(services, sale.serviceId) + " · " + getBarberName(barbers, sale.barberId) + " · " + sale.payment}
                right={money(calculateSaleTotal(sale, services))}
                action={<Button variant="danger" onClick={() => setSales(sales.filter((item) => item.id !== sale.id))}>🗑️</Button>}
              />
            ))}
          </Panel>
        </div>
      </div>
    </section>
  );
}

function Clients({ clients, setClients }) {
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ name: "", phone: "", instagram: "", notes: "", vip: false });

  const filtered = clients.filter((client) => {
    const text = (client.name + " " + client.phone + " " + client.instagram).toLowerCase();
    return text.includes(query.toLowerCase());
  });

  function addClient() {
    if (!form.name.trim()) return;
    setClients([{ id: Date.now(), ...form }].concat(clients));
    setForm({ name: "", phone: "", instagram: "", notes: "", vip: false });
  }

  return (
    <section className="sr-section space-y-8">
      <Header title="Clientes" subtitle="Base de datos y clientes VIP" />
      <div className="sr-panels-grid grid gap-6 xl:grid-cols-3">
        <Panel title="Nuevo cliente">
          <Input label="Nombre" value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
          <Input label="Teléfono" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} />
          <Input label="Instagram" value={form.instagram} onChange={(value) => setForm({ ...form, instagram: value })} />
          <Input label="Observación" value={form.notes} onChange={(value) => setForm({ ...form, notes: value })} />
          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input type="checkbox" checked={form.vip} onChange={(event) => setForm({ ...form, vip: event.target.checked })} /> Cliente VIP
          </label>
          <Button onClick={addClient}><Icon>➕</Icon> Guardar cliente</Button>
        </Panel>

        <div className="xl:col-span-2">
          <Panel title="Listado de clientes">
            <div className="mb-3 flex items-center gap-2 rounded-2xl border border-zinc-800 bg-black px-3 py-2">
              <Icon>🔎</Icon>
              <input className="w-full bg-transparent text-sm text-white outline-none" placeholder="Buscar cliente..." value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            {filtered.length === 0 ? <EmptyState text="No se encontraron clientes." /> : null}
            {filtered.map((client) => (
              <Row
                key={client.id}
                left={(client.vip ? "⭐ " : "") + client.name + " · " + client.phone + " · " + client.instagram}
                right={client.notes || "Sin nota"}
                action={<Button variant="danger" onClick={() => setClients(clients.filter((item) => item.id !== client.id))}>🗑️</Button>}
              />
            ))}
          </Panel>
        </div>
      </div>
    </section>
  );
}

function Services({ services, setServices }) {
  const [form, setForm] = useState({ name: "", price: 0, duration: 30, commission: 35, category: "Corte" });

  function addService() {
    if (!form.name.trim()) return;
    const newService = {
      id: Date.now(),
      ...form,
      price: Number(form.price || 0),
      duration: Number(form.duration || 0),
      commission: Number(form.commission || 0),
    };
    setServices([newService].concat(services));
    setForm({ name: "", price: 0, duration: 30, commission: 35, category: "Corte" });
  }

  return (
    <section className="sr-section space-y-8">
      <Header title="Servicios" subtitle="Catálogo de cortes, barba, combos y comisiones" />
      <div className="sr-panels-grid grid gap-6 xl:grid-cols-3">
        <Panel title="Nuevo servicio">
          <Input label="Nombre" value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
          <Input label="Precio" type="number" value={form.price} onChange={(value) => setForm({ ...form, price: value })} />
          <Input label="Duración min." type="number" value={form.duration} onChange={(value) => setForm({ ...form, duration: value })} />
          <Input label="Comisión %" type="number" value={form.commission} onChange={(value) => setForm({ ...form, commission: value })} />
          <Input label="Categoría" value={form.category} onChange={(value) => setForm({ ...form, category: value })} />
          <Button onClick={addService}><Icon>➕</Icon> Guardar servicio</Button>
        </Panel>

        <div className="xl:col-span-2">
          <Panel title="Servicios disponibles">
            {services.length === 0 ? <EmptyState text="No hay servicios registrados." /> : null}
            {services.map((service) => (
              <Row
                key={service.id}
                left={service.name + " · " + service.duration + " min · Comisión " + service.commission + "% · " + service.category}
                right={money(service.price)}
                action={<Button variant="danger" onClick={() => setServices(services.filter((item) => item.id !== service.id))}>🗑️</Button>}
              />
            ))}
          </Panel>
        </div>
      </div>
    </section>
  );
}

function Agenda({ appointments, setAppointments, clients, services, barbers }) {
  const [form, setForm] = useState({
    clientId: clients[0] ? clients[0].id : "",
    serviceId: services[0] ? services[0].id : "",
    barberId: barbers[0] ? barbers[0].id : "",
    date: todayISO(),
    time: "10:00",
    status: "Pendiente",
  });

  const sortedAppointments = [...appointments].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  function addAppointment() {
    if (!form.clientId || !form.serviceId || !form.barberId) return;
    const newAppointment = {
      id: Date.now(),
      ...form,
      clientId: Number(form.clientId),
      serviceId: Number(form.serviceId),
      barberId: Number(form.barberId),
    };
    setAppointments([newAppointment].concat(appointments));
  }

  return (
    <section className="sr-section space-y-8">
      <Header title="Agenda" subtitle="Reservas, horarios, barberos y estado de atención" />
      <div className="sr-panels-grid grid gap-6 xl:grid-cols-3">
        <Panel title="Nueva reserva">
          <Select label="Cliente" value={form.clientId} onChange={(value) => setForm({ ...form, clientId: value })} options={clients.map((client) => ({ value: client.id, label: client.name }))} />
          <Select label="Servicio" value={form.serviceId} onChange={(value) => setForm({ ...form, serviceId: value })} options={services.map((service) => ({ value: service.id, label: service.name }))} />
          <Select label="Barbero" value={form.barberId} onChange={(value) => setForm({ ...form, barberId: value })} options={barbers.map((barber) => ({ value: barber.id, label: barber.name }))} />
          <Input label="Fecha" type="date" value={form.date} onChange={(value) => setForm({ ...form, date: value })} />
          <Input label="Hora" type="time" value={form.time} onChange={(value) => setForm({ ...form, time: value })} />
          <Select label="Estado" value={form.status} onChange={(value) => setForm({ ...form, status: value })} options={["Pendiente", "Confirmada", "Cancelada", "Atendida"].map((status) => ({ value: status, label: status }))} />
          <Button onClick={addAppointment}><Icon>➕</Icon> Crear reserva</Button>
        </Panel>

        <div className="xl:col-span-2">
          <Panel title="Reservas">
            {sortedAppointments.length === 0 ? <EmptyState text="No hay reservas creadas." /> : null}
            {sortedAppointments.map((appointment) => (
              <Row
                key={appointment.id}
                left={appointment.date + " · " + appointment.time + " · " + getClientName(clients, appointment.clientId) + " · " + getServiceName(services, appointment.serviceId) + " · " + getBarberName(barbers, appointment.barberId)}
                right={appointment.status}
                action={<Button variant="danger" onClick={() => setAppointments(appointments.filter((item) => item.id !== appointment.id))}>🗑️</Button>}
              />
            ))}
          </Panel>
        </div>
      </div>
    </section>
  );
}

function Inventory({ inventory, setInventory }) {
  const [form, setForm] = useState({ name: "", category: "Insumos", stock: 0, critical: 5, cost: 0, salePrice: 0 });

  function addProduct() {
    if (!form.name.trim()) return;
    const newProduct = {
      id: Date.now(),
      ...form,
      stock: Number(form.stock || 0),
      critical: Number(form.critical || 0),
      cost: Number(form.cost || 0),
      salePrice: Number(form.salePrice || 0),
    };
    setInventory([newProduct].concat(inventory));
    setForm({ name: "", category: "Insumos", stock: 0, critical: 5, cost: 0, salePrice: 0 });
  }

  function updateStock(productId, amount) {
    setInventory(
      inventory.map((product) => {
        if (product.id !== productId) return product;
        return { ...product, stock: Math.max(0, Number(product.stock) + amount) };
      })
    );
  }

  return (
    <section className="sr-section space-y-8">
      <Header title="Inventario" subtitle="Productos, insumos y alertas de stock crítico" />
      <div className="sr-panels-grid grid gap-6 xl:grid-cols-3">
        <Panel title="Nuevo producto">
          <Input label="Producto" value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
          <Input label="Categoría" value={form.category} onChange={(value) => setForm({ ...form, category: value })} />
          <Input label="Stock" type="number" value={form.stock} onChange={(value) => setForm({ ...form, stock: value })} />
          <Input label="Stock crítico" type="number" value={form.critical} onChange={(value) => setForm({ ...form, critical: value })} />
          <Input label="Costo" type="number" value={form.cost} onChange={(value) => setForm({ ...form, cost: value })} />
          <Input label="Precio venta" type="number" value={form.salePrice} onChange={(value) => setForm({ ...form, salePrice: value })} />
          <Button onClick={addProduct}><Icon>➕</Icon> Guardar producto</Button>
        </Panel>

        <div className="xl:col-span-2">
          <Panel title="Productos registrados">
            {inventory.length === 0 ? <EmptyState text="No hay productos registrados." /> : null}
            {inventory.map((product) => {
              const alert = Number(product.stock) <= Number(product.critical) ? "⚠️ " : "✅ ";
              const price = Number(product.salePrice) > 0 ? money(product.salePrice) : "Insumo";
              return (
                <Row
                  key={product.id}
                  left={alert + product.name + " · " + product.category + " · Stock " + product.stock + " / Crítico " + product.critical}
                  right={price}
                  action={
                    <div className="flex gap-2">
                      <Button variant="secondary" onClick={() => updateStock(product.id, -1)}>-1</Button>
                      <Button variant="secondary" onClick={() => updateStock(product.id, 1)}>+1</Button>
                      <Button variant="danger" onClick={() => setInventory(inventory.filter((item) => item.id !== product.id))}>🗑️</Button>
                    </div>
                  }
                />
              );
            })}
          </Panel>
        </div>
      </div>
    </section>
  );
}

function Barbers({ barbers, setBarbers, sales, services }) {
  const [form, setForm] = useState({ name: "", role: "Barbero", baseSalary: 0, phone: "", active: true });

  function addBarber() {
    if (!form.name.trim()) return;
    setBarbers([{ id: Date.now(), ...form, baseSalary: Number(form.baseSalary || 0) }].concat(barbers));
    setForm({ name: "", role: "Barbero", baseSalary: 0, phone: "", active: true });
  }

  return (
    <section className="sr-section space-y-8">
      <Header title="Personal / Barberos" subtitle="Equipo, sueldos base y comisiones generadas" />
      <div className="sr-panels-grid grid gap-6 xl:grid-cols-3">
        <Panel title="Nuevo barbero">
          <Input label="Nombre" value={form.name} onChange={(value) => setForm({ ...form, name: value })} />
          <Input label="Cargo" value={form.role} onChange={(value) => setForm({ ...form, role: value })} />
          <Input label="Sueldo base" type="number" value={form.baseSalary} onChange={(value) => setForm({ ...form, baseSalary: value })} />
          <Input label="Teléfono" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} />
          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} /> Activo
          </label>
          <Button onClick={addBarber}><Icon>➕</Icon> Guardar barbero</Button>
        </Panel>

        <div className="xl:col-span-2">
          <Panel title="Equipo registrado">
            {barbers.length === 0 ? <EmptyState text="No hay personal registrado." /> : null}
            {barbers.map((barber) => (
              <Row
                key={barber.id}
                left={(barber.active ? "✅ " : "⛔ ") + barber.name + " · " + barber.role + " · " + barber.phone}
                right={"Comisión: " + money(getCommissionTotal(sales, services, barber.id))}
                action={<Button variant="danger" onClick={() => setBarbers(barbers.filter((item) => item.id !== barber.id))}>🗑️</Button>}
              />
            ))}
          </Panel>
        </div>
      </div>
    </section>
  );
}

function Reports({ sales, services, clients, barbers, inventory }) {
  const totalToday = getSalesTotal(sales, services, todayISO());
  const totalAll = getSalesTotal(sales, services);
  const totalsByPayment = paymentTotals(sales, services);
  const lowStock = inventory.filter((product) => Number(product.stock) <= Number(product.critical));
  const averageTicket = sales.length ? totalAll / sales.length : 0;

  return (
    <section className="sr-section space-y-8">
      <Header title="Reportes" subtitle="Resumen financiero básico de la barbería" />
      <div className="sr-stats-grid grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Hoy" value={money(totalToday)} icon="💰" />
        <StatCard title="Total General" value={money(totalAll)} icon="📊" />
        <StatCard title="Ticket Promedio" value={money(averageTicket)} icon="🧾" />
        <StatCard title="Stock Crítico" value={lowStock.length} icon="📦" />
      </div>

      <div className="sr-panels-grid grid gap-6 xl:grid-cols-3">
        <Panel title="Ventas por método de pago">
          {Object.keys(totalsByPayment).length === 0 ? <EmptyState text="Sin ventas registradas." /> : null}
          {Object.entries(totalsByPayment).map(([payment, total]) => (
            <Row key={payment} left={payment} right={money(total)} />
          ))}
        </Panel>

        <Panel title="Comisiones por barbero">
          {barbers.map((barber) => (
            <Row key={barber.id} left={barber.name} right={money(getCommissionTotal(sales, services, barber.id))} />
          ))}
        </Panel>

        <Panel title="Indicadores rápidos">
          <Row left="Clientes registrados" right={clients.length} />
          <Row left="Servicios activos" right={services.length} />
          <Row left="Ventas registradas" right={sales.length} />
          <Row left="Productos inventario" right={inventory.length} />
        </Panel>
      </div>
    </section>
  );
}

function Settings({ settings, setSettings, resetSystem }) {
  return (
    <section className="sr-section space-y-8">
      <Header title="Configuración" subtitle="Datos visuales y generales del sistema" />
      <div className="sr-panels-grid grid gap-6 xl:grid-cols-3">
        <Panel title="Logo actual">
          <div className="flex justify-center"><LogoBox settings={settings} /></div>
          <p className="text-center text-xs text-zinc-500">Para usar archivo local: guárdalo en public/logo-stylerock.png y escribe /logo-stylerock.png</p>
        </Panel>

        <div className="xl:col-span-2">
          <Panel title="Datos del negocio">
            <Input label="Nombre del negocio" value={settings.businessName} onChange={(value) => setSettings({ ...settings, businessName: value })} />
            <Input label="Nombre del sistema" value={settings.systemName} onChange={(value) => setSettings({ ...settings, systemName: value })} />
            <Input label="URL o ruta del logo" value={settings.logoUrl} onChange={(value) => setSettings({ ...settings, logoUrl: value })} />
            <div className="rounded-2xl border border-zinc-800 bg-black/40 p-4 text-sm text-zinc-400">
              Ejemplo recomendado para tu logo: <span className="font-bold text-red-400">/logo-stylerock.png</span>
            </div>
            <div className="mt-4 flex justify-end">
              <Button variant="danger" onClick={resetSystem}>🗑️ Resetear sistema</Button>
            </div>
          </Panel>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [view, setView] = useState("dashboard");
  const [settings, setSettings] = useState(() => loadStorage("stylerock_settings", initialSettings));
  const [clients, setClients] = useState(() => loadStorage("stylerock_clients", initialClients));
  const [services, setServices] = useState(() => loadStorage("stylerock_services", initialServices));
  const [barbers, setBarbers] = useState(() => loadStorage("stylerock_barbers", initialBarbers));
  const [inventory, setInventory] = useState(() => loadStorage("stylerock_inventory", initialInventory));
  const [sales, setSales] = useState(() => loadStorage("stylerock_sales", initialSales));
  const [appointments, setAppointments] = useState(() => loadStorage("stylerock_appointments", initialAppointments));

  useEffect(() => saveStorage("stylerock_settings", settings), [settings]);
  useEffect(() => saveStorage("stylerock_clients", clients), [clients]);
  useEffect(() => saveStorage("stylerock_services", services), [services]);
  useEffect(() => saveStorage("stylerock_barbers", barbers), [barbers]);
  useEffect(() => saveStorage("stylerock_inventory", inventory), [inventory]);
  useEffect(() => saveStorage("stylerock_sales", sales), [sales]);
  useEffect(() => saveStorage("stylerock_appointments", appointments), [appointments]);

  function resetSystem() {
    STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
    window.location.reload();
  }

  const screen = useMemo(() => {
    if (view === "sales") return <Sales sales={sales} setSales={setSales} clients={clients} services={services} barbers={barbers} />;
    if (view === "clients") return <Clients clients={clients} setClients={setClients} />;
    if (view === "services") return <Services services={services} setServices={setServices} />;
    if (view === "agenda") return <Agenda appointments={appointments} setAppointments={setAppointments} clients={clients} services={services} barbers={barbers} />;
    if (view === "inventory") return <Inventory inventory={inventory} setInventory={setInventory} />;
    if (view === "barbers") return <Barbers barbers={barbers} setBarbers={setBarbers} sales={sales} services={services} />;
    if (view === "reports") return <Reports sales={sales} services={services} clients={clients} barbers={barbers} inventory={inventory} />;
    if (view === "settings") return <Settings settings={settings} setSettings={setSettings} resetSystem={resetSystem} />;
    return <Dashboard sales={sales} services={services} clients={clients} appointments={appointments} inventory={inventory} settings={settings} />;
  }, [view, sales, clients, services, appointments, inventory, barbers, settings]);

  return (
    <div className="flex min-h-screen bg-black text-zinc-100" style={{ background: "radial-gradient(circle at top, #2a080b 0%, #050505 42%, #000 100%)" }}>
      <style>{`
        .sr-main {
          padding: 40px 48px !important;
        }

        .sr-container {
          max-width: 1280px !important;
          margin-left: auto !important;
          margin-right: auto !important;
        }

        .sr-section {
          display: flex !important;
          flex-direction: column !important;
          gap: 32px !important;
        }

        .sr-stats-grid {
          display: grid !important;
          grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
          gap: 24px !important;
        }

        .sr-panels-grid {
          display: grid !important;
          grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
          gap: 24px !important;
        }

        .sr-card {
          border-radius: 24px !important;
          border: 1px solid rgba(127, 29, 29, 0.6) !important;
          background: rgba(9, 9, 11, 0.82) !important;
          box-shadow: 0 20px 45px rgba(0, 0, 0, 0.45) !important;
        }

        .sr-stat-card {
          min-height: 150px !important;
        }

        .sr-stat-inner {
          min-height: 150px !important;
          padding: 28px !important;
        }

        .sr-panel-card {
          min-height: 210px !important;
        }

        .sr-panel-inner {
          padding: 28px !important;
        }

        .sr-row {
          padding: 16px 20px !important;
          border-radius: 16px !important;
          margin-bottom: 0 !important;
        }

        @media (max-width: 1200px) {
          .sr-stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }
          .sr-panels-grid {
            grid-template-columns: 1fr !important;
          }
        }

        @media (max-width: 768px) {
          .sr-main {
            padding: 24px !important;
          }
          .sr-stats-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
      <Sidebar view={view} setView={setView} settings={settings} />
      <main className="sr-main flex-1 overflow-x-hidden px-10 py-8 lg:px-12 lg:py-10">
        <div className="sr-container mx-auto max-w-7xl">
          {screen}
        </div>
      </main>
    </div>
  );
}
