// admin.js — Master logic for all Admin Dashboard Modules

(function () {
    const DATA_KEY = 'logistics_data';
    const DECIMAL_FORMAT = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

    // --- UI ELEMENT REFERENCES (All necessary elements) ---
    const shipmentsTableBody = document.querySelector('#shipments-table tbody');
    const containersTableBody = document.querySelector('#containers-table tbody');
    const inventoryTableBody = document.querySelector('#inventory-table tbody');
    const financialsSummaryEl = document.getElementById('financials-summary');
    const reportsSummaryEl = document.getElementById('reports-summary');
    const inventoryAlertEl = document.getElementById('inventory-alert');
    const fleetTableBody = document.querySelector('#fleet-table tbody');
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    // Action Buttons
    const btnOptimize = document.getElementById('btn-run-optimization');
    const btnRefresh = document.getElementById('btn-refresh-shipments');
    const btnGenerateReports = document.getElementById('btn-generate-reports');

    // Fleet Module Elements
    const btnCalcTrip = document.getElementById('btn-calc-trip-expense');
    const tripOutputEl = document.getElementById('trip-output');
    const tripVehicleEl = document.getElementById('trip-vehicle');
    const tripDistanceEl = document.getElementById('trip-distance');
    const btnAssignFleet = document.getElementById('btn-assign-fleet');
    const assignShipmentSelect = document.getElementById('assign-shipment-select');
    const assignVehicleSelect = document.getElementById('assign-vehicle-select');
    const assignOutputEl = document.getElementById('assign-output');

    let appData;

    // --- DATA MANAGEMENT ---
    function getAppData() {
        let data = localStorage.getItem(DATA_KEY);
        if (!data) {
            // CRITICAL: Initialize the full structure when localStorage is empty
            const initialData = {
                "base_location": "Mugla, Turkey",
                "rateMap": {
                    "Small": { "capacity": 2000, "rate": 5 },
                    "Medium": { "capacity": 5000, "rate": 8 },
                    "Large": { "capacity": 10000, "rate": 12 }
                },
                "distanceMap": {
                    "Berlin, Germany": 3000, "Amsterdam, Netherlands": 2500, "Paris, France": 3200, "Stockholm, Sweden": 3500, "Istanbul, Turkey": 700, "Ankara, Turkey": 650
                },
                "containers": [
                    { "id": "CNT-1", "type": "Large", "capacity": 10000, "current_load": 0, "status": "Empty", "assigned_shipments": [] },
                    { "id": "CNT-2", "type": "Medium", "capacity": 5000, "current_load": 0, "status": "Empty", "assigned_shipments": [] },
                    { "id": "CNT-3", "type": "Small", "capacity": 2000, "current_load": 0, "status": "Empty", "assigned_shipments": [] }
                ],
                "fleet": [
                    { "id": "S001", "type": "Ship", "name": "BlueSea", "capacity": 100000, "fuel_cost_per_km": 40, "crew_cost": 20000, "maintenance": 10000, "total_expense": 70000 },
                    { "id": "S002", "type": "Ship", "name": "OceanStar", "capacity": 120000, "fuel_cost_per_km": 50, "crew_cost": 25000, "maintenance": 12000, "total_expense": 87000 },
                    { "id": "S003", "type": "Ship", "name": "Aegean Wind", "capacity": 90000, "fuel_cost_per_km": 35, "crew_cost": 18000, "maintenance": 8000, "total_expense": 61000 },
                    { "id": "T101", "type": "Truck", "name": "RoadKing", "capacity": 10000, "fuel_cost_per_km": 8, "crew_cost": 3000, "maintenance": 2000, "total_expense": 8000 },
                    { "id": "T102", "type": "Truck", "name": "FastMove", "capacity": 12000, "fuel_cost_per_km": 9, "crew_cost": 3500, "maintenance": 2500, "total_expense": 9000 },
                    { "id": "T103", "type": "Truck", "name": "CargoPro", "capacity": 9000, "fuel_cost_per_km": 7, "crew_cost": 2800, "maintenance": 2000, "total_expense": 7800 },
                    { "id": "T104", "type": "Truck", "name": "HeavyLoad", "capacity": 15000, "fuel_cost_per_km": 10, "crew_cost": 4000, "maintenance": 3000, "total_expense": 10500 }
                ],
                "inventory": [
                    { "category": "Fresh", "quantity": 10000, "min_stock": 2000, "status": "OK" },
                    { "category": "Frozen", "quantity": 10000, "min_stock": 1000, "status": "OK" },
                    { "category": "Organic", "quantity": 10000, "min_stock": 2500, "status": "OK" }
                ],
                "financials": { "total_revenue": 0, "other_expenses": 80000, "tax_rate": 0.20 },
                "shipments": [], "trips": []
            };
            localStorage.setItem(DATA_KEY, JSON.stringify(initialData));
            return initialData;
        }
        return JSON.parse(data);
    }

    function saveAppData() { localStorage.setItem(DATA_KEY, JSON.stringify(appData)); }
    function getStatusClass(status) { return status ? 'status-' + status.toLowerCase().replace(/\s/g, '-') : ''; }

    // --- MODULE 1: SHIPMENTS & ACTIONS ---

    function loadShipments() {
        if (!shipmentsTableBody) return;
        shipmentsTableBody.innerHTML = '';

        if (!appData.shipments || appData.shipments.length === 0) {
            document.querySelectorAll('.btn-save').forEach(b => b.addEventListener('click', onSave));
            document.querySelectorAll('.btn-delete').forEach(b => b.addEventListener('click', onDelete));
            return;
        }

        appData.shipments.forEach((s) => {
            const statusClass = getStatusClass(s.status);
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${s.id}</td>
                <td>${s.customer_name}</td>
                <td>${s.product}</td>
                <td>${s.category}</td>
                <td>${s.weight}</td>
                <td>${s.container_type}</td>
                <td><span style="font-weight: bold;">${s.container_assigned || 'NONE'}</span></td>
                <td>${s.destination}</td>
                <td>${(s.price || 0).toLocaleString()} ₺</td>
                <td id="status-${s.id}" class="${statusClass}">${s.status}</td>
                <td>
                    <select id="sel-${s.id}">
                        <option value="Pending" ${s.status === 'Pending' ? 'selected' : ''}>Pending</option>
                        <option value="Ready for Transport" ${s.status === 'Ready for Transport' ? 'selected' : ''}>Ready for Transport</option>
                        <option value="In Transit" ${s.status === 'In Transit' ? 'selected' : ''}>In Transit</option>
                        <option value="Delivered" ${s.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
                    </select>
                    <button data-id="${s.id}" class="btn-save">Save</button>
                    <button data-id="${s.id}" class="btn-delete">Delete</button>
                </td>
            `;
            shipmentsTableBody.appendChild(tr);
        });

        document.querySelectorAll('.btn-save').forEach(b => b.addEventListener('click', onSave));
        document.querySelectorAll('.btn-delete').forEach(b => b.addEventListener('click', onDelete));
    }

    function onSave(e) {
        const id = e.currentTarget.dataset.id;
        const sel = document.getElementById(`sel-${id}`);
        const newStatus = sel.value;
        const s = appData.shipments.find(x => x.id === id);
        if (!s) return;

        if (newStatus === 'Delivered' && s.status !== 'Delivered') {
            const container = appData.containers.find(c => c.id === s.container_assigned);
            if (container) {
                container.current_load = Math.max(0, (container.current_load || 0) - s.weight);
                container.status = container.current_load === 0 ? 'Empty' : 'Loaded';
            }
            s.container_assigned = 'None';
            appData.financials.total_revenue += s.price;
        }

        s.status = newStatus;
        saveAppData();
        loadContentForTab('shipments');
    }

    function onDelete(e) {
        const id = e.currentTarget.dataset.id;
        const s = appData.shipments.find(x => x.id === id);
        if (!s) return;

        let confirmMessage = `Are you sure you want to delete shipment ${id}?`;
        if (s.status === 'In Transit' || s.status === 'Delivered') {
            confirmMessage += `\n\nThis shipment is ${s.status}. Deleting it will NOT restore inventory.`;
        } else {
            confirmMessage += `\n\nThis will restore inventory and container capacity.`;
        }
        if (!confirm(confirmMessage)) return;

        if ((s.status === 'Pending' || s.status === 'Ready for Transport') && s.container_assigned && s.container_assigned !== 'NONE') {
            const container = appData.containers.find(c => c.id === s.container_assigned);
            if (container) {
                container.current_load = Math.max(0, container.current_load - s.weight);
                container.status = container.current_load === 0 ? 'Empty' : 'Loaded';
            }
        }

        if (s.status === 'Pending' || s.status === 'Ready for Transport') {
            const inventoryItem = appData.inventory.find(i => i.category === s.category);
            if (inventoryItem) {
                inventoryItem.quantity += s.weight;
                inventoryItem.status = inventoryItem.quantity >= inventoryItem.min_stock ? 'OK' : 'Low';
            }
        }

        appData.shipments = appData.shipments.filter(x => x.id !== id);
        saveAppData();
        loadContentForTab('shipments');
    }

    // --- MODULE 2: CONTAINER OPTIMIZATION (FULL CORRECTED LOGIC) ---
    function optimizeContainers() {
        let shipmentsToProcess = appData.shipments.filter(s => s.status === 'Pending');
        let availableContainers = appData.containers.filter(c => c.status !== 'Ready for Transport' && c.status !== 'In Transit');

        const lockedContainers = appData.containers.filter(c => c.status === 'Ready for Transport' || c.status === 'In Transit');
        if (lockedContainers.length > 0 && shipmentsToProcess.length > 0) {
            const assignedShipmentStillPending = shipmentsToProcess.find(s =>
                lockedContainers.some(lc => lc.assigned_shipments && lc.assigned_shipments.includes(s.id))
            );
            if (assignedShipmentStillPending) {
                alert(`ERROR (Locked Container): Container ${lockedContainers[0].id} is locked. Please process its shipments before re-running optimization.`);
                return;
            }
        }

        shipmentsToProcess.forEach(s => { s.container_assigned = 'None'; });
        availableContainers.forEach(c => { c.current_load = 0; c.status = 'Empty'; c.assigned_shipments = []; });

        shipmentsToProcess.sort((a, b) => b.weight - a.weight);

        for (const shipment of shipmentsToProcess) {
            const requiredType = shipment.container_type;
            const requiredDestination = shipment.destination;
            const requiredCategory = shipment.category;

            let relevantContainers = availableContainers.filter(c => c.type === requiredType);

            for (const container of relevantContainers) {
                const remaining = container.capacity - container.current_load;
                let containerDestination = null;
                let containerCategory = null;
                if (container.assigned_shipments.length > 0) {
                    const firstShipment = appData.shipments.find(s => s.id === container.assigned_shipments[0]);
                    if (firstShipment) {
                        containerDestination = firstShipment.destination;
                        containerCategory = firstShipment.category;
                    }
                }

                const capacityOK = shipment.weight <= remaining;
                const destinationOK = (containerDestination === null || containerDestination === requiredDestination);
                const categoryOK = (containerCategory === null || containerCategory === requiredCategory);

                if (capacityOK && destinationOK && categoryOK) {
                    container.current_load += shipment.weight;
                    container.assigned_shipments.push(shipment.id);
                    const mainShipment = appData.shipments.find(s => s.id === shipment.id);
                    if (mainShipment) { mainShipment.container_assigned = container.id; }
                    break;
                }
            }
        }

        availableContainers.forEach(container => {
            if (container.current_load === 0) return;
            const remainingCapacity = container.capacity - container.current_load;
            let containerDestination = null;
            let containerCategory = null;
            if (container.assigned_shipments.length > 0) {
                const firstShipment = appData.shipments.find(s => s.id === container.assigned_shipments[0]);
                if (firstShipment) {
                    containerDestination = firstShipment.destination;
                    containerCategory = firstShipment.category;
                }
            }

            let canAnyShipmentFit = shipmentsToProcess
                .filter(s => s.container_assigned === 'None' && s.container_type === container.type)
                .some(s =>
                    s.weight <= remainingCapacity &&
                    s.destination === containerDestination &&
                    s.category === containerCategory
                );

            if (!canAnyShipmentFit) {
                if (!container.max_load || container.current_load > container.max_load) {
                    container.max_load = container.current_load;
                }

                container.status = 'Ready for Transport';
                container.assigned_shipments.forEach(shipmentId => {
                    const s = appData.shipments.find(x => x.id === shipmentId);
                    if (s) s.status = 'Ready for Transport';
                });
            } else {
                container.status = 'Loaded';
            }
        });

        saveAppData();
        loadContentForTab('optimization');
        alert('Optimization Complete.');
    }

    function loadContainers() {
        if (!containersTableBody) return;
        containersTableBody.innerHTML = '';
        appData.containers.forEach(c => {
            const fillPercent = (c.current_load / c.capacity) * 100;
            const loadColor = (c.status === 'Ready for Transport' || c.status === 'In Transit') ? '#16a34a' : (fillPercent > 0 ? '#ff8800' : '#111');
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${c.id}</td>
                <td>${c.type}</td>
                <td>${c.capacity.toLocaleString()}</td>
                <td style="font-weight: bold; color: ${loadColor};">${(c.current_load || 0).toLocaleString()}</td>
                <td>${fillPercent.toFixed(1)}%</td>
                <td>${c.status || 'Empty'}</td>
            `;
            containersTableBody.appendChild(tr);
        });
    }

    // --- MODULE 3: FLEET MANAGEMENT ---
    function loadFleet() {
        if (!fleetTableBody || !tripVehicleEl || !assignShipmentSelect || !assignVehicleSelect) return;

        fleetTableBody.innerHTML = '';
        tripVehicleEl.innerHTML = '';
        assignVehicleSelect.innerHTML = '<option value="">-- Select an Available Vehicle --</option>';

        appData.fleet.forEach(f => {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td>${f.id}</td><td>${f.name}</td><td>${f.type}</td><td>${f.capacity.toLocaleString()}</td><td>${f.fuel_cost_per_km.toLocaleString()} ₺</td><td>${f.crew_cost.toLocaleString()} ₺</td><td>${f.maintenance.toLocaleString()} ₺</td><td>${f.total_expense.toLocaleString()} ₺</td>`;
            fleetTableBody.appendChild(tr);

            const optCalc = document.createElement('option');
            optCalc.value = f.id;
            optCalc.textContent = `${f.name} (${f.type})`;
            tripVehicleEl.appendChild(optCalc);

            const optAssign = document.createElement('option');
            optAssign.value = f.id;
            optAssign.textContent = `${f.name} (${f.type})`;
            assignVehicleSelect.appendChild(optAssign);
        });

        assignShipmentSelect.innerHTML = '<option value="">-- Select a Ready Shipment --</option>';
        const readyShipments = appData.shipments.filter(s => s.status === 'Ready for Transport');

        if (readyShipments.length === 0) {
            assignShipmentSelect.innerHTML = '<option value="">-- No shipments are Ready for Transport --</option>';
        } else {
            readyShipments.forEach(s => {
                const opt = document.createElement('option');
                opt.value = s.id;
                opt.textContent = `${s.id} (${s.product} - ${s.weight}kg) to ${s.destination}`;
                assignShipmentSelect.appendChild(opt);
            });
        }
    }

    function calculateTripExpense() {
        if (!tripVehicleEl || !tripDistanceEl || !tripOutputEl) return;
        const vehicle = appData.fleet.find(f => f.id === tripVehicleEl.value);
        const distance = Number(tripDistanceEl.value);
        if (!vehicle || !distance || distance < 1) {
            tripOutputEl.innerHTML = `<p style="color:#c0392b;">Please enter a valid distance.</p>`;
            return;
        }

        const fuelCost = vehicle.fuel_cost_per_km * distance;
        const crewMaintenanceCost = vehicle.crew_cost + vehicle.maintenance;
        const totalExpense = fuelCost + crewMaintenanceCost;

        tripOutputEl.innerHTML = `<h4>Trip Expense for ${vehicle.name} (${distance.toLocaleString()} km)</h4><p>Fuel Cost: ${fuelCost.toLocaleString()} ₺</p><p>Fixed Costs (Crew/Maint): ${crewMaintenanceCost.toLocaleString()} ₺</p><hr style="margin: 5px 0;"><p style="font-weight: bold;">Total Estimated Trip Expense: ${totalExpense.toLocaleString('en-US', DECIMAL_FORMAT)} ₺</p>`;
    }

    // --- MODULE 3.5: FLEET ASSIGNMENT LOGIC ---
    function onAssignFleet() {
        if (!assignShipmentSelect || !assignVehicleSelect || !assignOutputEl) return;

        const shipmentId = assignShipmentSelect.value;
        const vehicleId = assignVehicleSelect.value;

        if (!shipmentId || !vehicleId) {
            assignOutputEl.innerHTML = `<p style="color:#c0392b;">Please select both a shipment and a vehicle.</p>`;
            assignOutputEl.classList.remove('hidden');
            return;
        }

        const shipment = appData.shipments.find(s => s.id === shipmentId);
        if (shipment) {

            shipment.status = "In Transit";
            shipment.assigned_vehicle_id = vehicleId;

            const containerId = shipment.container_assigned;
            if (containerId && containerId !== 'NONE') {
                const container = appData.containers.find(c => c.id === containerId);
                if (container) {
                    container.status = "In Transit";
                }
            }

            saveAppData();

            assignOutputEl.innerHTML = `<p style="color:#16a34a;">Success: Shipment ${shipmentId} is now "In Transit" via ${vehicleId}.</p>`;
            assignOutputEl.classList.remove('hidden');

            loadContentForTab('fleet');

        } else {
            assignOutputEl.innerHTML = `<p style="color:#c0392b;">Error: Shipment not found.</p>`;
            assignOutputEl.classList.remove('hidden');
        }
    }


    // --- MODULE 4: FINANCIALS ---
    function loadFinancials() {
        if (!financialsSummaryEl) return;

        const revenue = appData.financials.total_revenue;
        const totalFleetExpense = appData.fleet.reduce((sum, f) => sum + f.total_expense, 0);
        const otherExpenses = 80000;

        const totalExpenses = totalFleetExpense + otherExpenses;
        const netIncome = revenue - totalExpenses;
        const taxRate = appData.financials.tax_rate;
        const tax = Math.max(0, netIncome * taxRate);
        const profitAfterTax = netIncome - tax;

        appData.financials.net_income = netIncome;
        appData.financials.tax = tax;
        appData.financials.profit_after_tax = profitAfterTax;
        appData.financials.total_expenses = totalExpenses;
        saveAppData();

        financialsSummaryEl.innerHTML = `
            <p><strong>Total Revenue (Delivered Shipments):</strong> ${revenue.toLocaleString('en-US', DECIMAL_FORMAT)} ₺</p>
            <p><strong>Total Fixed Fleet Expense:</strong> ${totalFleetExpense.toLocaleString('en-US', DECIMAL_FORMAT)} ₺</p>
            <p><strong>Other Fixed Expenses:</strong> ${otherExpenses.toLocaleString('en-US', DECIMAL_FORMAT)} ₺</p>
            <hr style="margin: 10px 0;">
            <p style="font-size: 1.1em; font-weight: bold;">Total Expenses: ${totalExpenses.toLocaleString('en-US', DECIMAL_FORMAT)} ₺</p>
            <p style="font-size: 1.1em; font-weight: bold;">Net Income: ${netIncome.toLocaleString('en-US', DECIMAL_FORMAT)} ₺</p>
            <p>Tax (${(taxRate * 100).toFixed(0)}%): ${tax.toLocaleString('en-US', DECIMAL_FORMAT)} ₺</p>
            <p style="font-size: 1.2em; color: ${profitAfterTax > 0 ? '#16a34a' : '#c0392b'}; font-weight: bold;">
                Profit After Tax: ${profitAfterTax.toLocaleString('en-US', DECIMAL_FORMAT)} ₺
            </p>
        `;
    }

    // --- MODULE 5: INVENTORY ---
    function loadInventory() {
        if (!inventoryTableBody || !inventoryAlertEl) return;
        inventoryTableBody.innerHTML = '';
        let lowStockCount = 0;

        if (!appData.inventory) appData.inventory = [];

        appData.inventory.forEach(i => {
            const statusClass = i.status.toLowerCase();
            const tr = document.createElement('tr');
            tr.innerHTML = `<td>${i.category}</td><td>${i.quantity.toLocaleString()} kg</td><td>${i.min_stock.toLocaleString()} kg</td><td class="status-${statusClass}">${i.status}</td>`;
            inventoryTableBody.appendChild(tr);
            if (i.status === 'Low') lowStockCount++;
        });

        if (lowStockCount > 0) {
            inventoryAlertEl.classList.remove('hidden');
            inventoryAlertEl.innerHTML = `<strong>Alert:</strong> ${lowStockCount} product categories are running low! Please restock.`;
        } else {
            inventoryAlertEl.classList.add('hidden');
        }
    }

    // --- MODULE 6: REPORTS ---
    function generateReports() {
        if (!reportsSummaryEl || !appData.shipments) return;

        // 1. Finansal verilerin güncel olduğundan emin ol (loadFinancials çağrılır)
        loadFinancials();

        // 2. Metrikleri Hesapla
        const deliveredShipments = appData.shipments.filter(s => s.status === 'Delivered');
        const totalShipments = appData.shipments.length;
        const totalDistance = deliveredShipments.reduce((sum, s) => sum + (s.distance_km || 0), 0);

        // --- KONTEYNER KULLANIMI İÇİN YENİ HESAPLAMA MANTIĞI BAŞLANGICI ---
        let totalCapacityForUtilization = 0;
        let totalMaxLoad = 0;

        // Yalnızca bir kere bile olsa optimizasyondan geçmiş (max_load kaydı olan) konteynerleri baz al.
        appData.containers.forEach(c => {
            // Eğer max_load daha önce hiç ayarlanmamışsa 0 kabul edilir.
            if (c.max_load && c.max_load > 0) {
                totalCapacityForUtilization += c.capacity;
                totalMaxLoad += c.max_load;
            }
        });

        // Ortalama doluluk oranı: Toplam Max Yük / Toplam Kapasite
        const utilizationRate = totalCapacityForUtilization > 0
            ? ((totalMaxLoad / totalCapacityForUtilization) * 100).toFixed(1)
            : '0';


        const routeCounts = deliveredShipments.reduce((acc, s) => {
            acc[s.destination] = (acc[s.destination] || 0) + 1;
            return acc;
        }, {});
        const popularRoute = Object.keys(routeCounts).length > 0 ? Object.keys(routeCounts).reduce((a, b) => routeCounts[a] > routeCounts[b] ? a : b) : 'N/A';

        const remainingInventory = appData.inventory.reduce((sum, i) => sum + i.quantity, 0);

        // 3. Raporu HTML Tablosu olarak oluştur (utilizationRate değişkeni artık tarihsel veriyi içerir)
        reportsSummaryEl.innerHTML = `
        <h4>Financial & Logistics Summary</h4>
        <div class="card">
            <table>
                <thead>
                    <tr>
                        <th style="text-align: left;">Metric</th>
                        <th>Value</th>
                    </tr>
                </thead>
                <tbody>
                    <tr><td style="text-align: left;">Total Revenue</td><td>${appData.financials.total_revenue.toLocaleString('en-US', DECIMAL_FORMAT)} ₺</td></tr>
                    <tr><td style="text-align: left;">Total Fleet Expense</td><td>${(appData.financials.total_expenses - appData.financials.other_expenses).toLocaleString('en-US', DECIMAL_FORMAT)} ₺</td></tr>
                    <tr><td style="text-align: left;">Other Expenses</td><td>${appData.financials.other_expenses.toLocaleString('en-US', DECIMAL_FORMAT)} ₺</td></tr>
                    <tr style="font-weight: bold;">
                        <td style="text-align: left;">Net Income</td>
                        <td>${(appData.financials.net_income || 0).toLocaleString('en-US', DECIMAL_FORMAT)} ₺</td>
                    </tr>
                    <tr><td style="text-align: left;">Tax (20%)</td><td>${(appData.financials.tax || 0).toLocaleString('en-US', DECIMAL_FORMAT)} ₺</td></tr>
                    <tr style="font-weight: bold; color: #16a34a;">
                        <td style="text-align: left;">Profit After Tax</td>
                        <td>${(appData.financials.profit_after_tax || 0).toLocaleString('en-US', DECIMAL_FORMAT)} ₺</td>
                    </tr>
                    
                    <tr><td style="text-align: left;">Total Shipments</td><td>${totalShipments}</td></tr>
                    <tr><td style="text-align: left;">Average Container Utilization</td><td>${utilizationRate}%</td></tr>
                    <tr><td style="text-align: left;">Most Popular Route</td><td>Muğla → ${popularRoute}</td></tr>
                    <tr><td style="text-align: left;">Total Distance Covered</td><td>${totalDistance.toLocaleString()} km</td></tr>
                    <tr><td style="text-align: left;">Remaining Inventory</td><td>${remainingInventory.toLocaleString()} kg</td></tr>
                </tbody>
            </table>
        </div>
    `;
    }

    // --- INITIALIZATION AND EVENT BINDING ---

    function loadContentForTab(tabId) {
        if (!appData) appData = getAppData();

        tabContents.forEach(content => {
            if (content) content.classList.add('hidden');
        });
        const activeTabContent = document.getElementById(`tab-${tabId}`);
        if (activeTabContent) activeTabContent.classList.remove('hidden');

        if (tabId === 'shipments' && typeof loadShipments === 'function') { loadShipments(); }
        else if (tabId === 'optimization' && typeof loadContainers === 'function') { loadContainers(); }
        else if (tabId === 'fleet' && typeof loadFleet === 'function') { loadFleet(); }
        else if (tabId === 'financials' && typeof loadFinancials === 'function') { loadFinancials(); }
        else if (tabId === 'inventory' && typeof loadInventory === 'function') { loadInventory(); }
        else if (tabId === 'reports' && typeof generateReports === 'function') {
            // Sekme açıldığında, sadece başlangıç mesajını göster
            if (reportsSummaryEl) {
                reportsSummaryEl.innerHTML = `<p class="card">Click 'Generate Reports' to view analytics.</p>`;
            }
        }
    }

    function switchTab(tabId) {
        tabButtons.forEach(btn => btn.classList.remove('active'));
        const activeTabButton = document.querySelector(`.tab-button[data-tab="${tabId}"]`);
        if (activeTabButton) activeTabButton.classList.add('active');
        loadContentForTab(tabId);
    }

    // --- BINDING LISTENERS (CRITICAL FIX) ---

    // 1. Tab Buttons
    tabButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            switchTab(e.target.dataset.tab);
        });
    });

    // 2. Global Action Buttons
    if (btnOptimize) btnOptimize.addEventListener('click', optimizeContainers);
    if (btnRefresh) btnRefresh.addEventListener('click', () => loadContentForTab('shipments'));
    if (btnGenerateReports) btnGenerateReports.addEventListener('click', generateReports);
    if (btnCalcTrip) btnCalcTrip.addEventListener('click', calculateTripExpense);
    if (btnAssignFleet) btnAssignFleet.addEventListener('click', onAssignFleet);

    // Initial Setup
    appData = getAppData(); // Ensures appData structure is initialized
    switchTab('shipments'); // Sets the default active tab
})();