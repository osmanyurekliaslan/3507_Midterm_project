// customer.js — Handles Customer Interface Logic (Now with Full Data Failsafe)
(function () {
    const DATA_KEY = 'logistics_data';

    // UI elements
    const destEl = document.getElementById('destination');
    const distanceEl = document.getElementById('distance');
    const calcBtn = document.getElementById('calc-price');
    const priceOut = document.getElementById('price-output');
    const orderOut = document.getElementById('order-output');
    const form = document.getElementById('create-shipment-form');
    const successMsg = document.getElementById('success-message');
    const trackBtn = document.getElementById('btn-track');
    const trackInput = document.getElementById('track-id');
    const trackOut = document.getElementById('tracking-result');
    const clearTrackBtn = document.getElementById('btn-clear-track');
    const weightEl = document.getElementById('weight');
    const typeEl = document.getElementById('container-type');
    const categoryEl = document.getElementById('prod-category');

    let appData;

    // Helper: Gets data from localStorage (CRITICAL: Corrected syntax in initialData)
    function getAppData() {
        let data = localStorage.getItem(DATA_KEY);
        if (!data) {
            // CRITICAL: Initialize the full structure when localStorage is empty
            const initialData = {
                "base_location": "Mugla, Turkey",
                "rateMap": {
                    "Small": { "capacity": 2000, "rate": 5 },
                    "Medium": { "capacity": 5000, "rate": 8 },
                    "Large": { "capacity": 10000, "rate": 12 } // 🔴 DÜZELTME: Virgül eklendi
                },
                "distanceMap": {
                    "Berlin, Germany": 3000,
                    "Amsterdam, Netherlands": 2500,
                    "Paris, France": 3200,
                    "Stockholm, Sweden": 3500,
                    "Istanbul, Turkey": 700,
                    "Ankara, Turkey": 650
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
                "financials": { "total_revenue": 0, "other_expenses": 0, "tax_rate": 0.20 },
                "shipments": [], "trips": []
            };
            localStorage.setItem(DATA_KEY, JSON.stringify(initialData));
            return initialData;
        }
        return JSON.parse(data);
    }

    // Helper: Populates all <select> fields based on application data
    function populateFields() {
        appData = getAppData();
        const destinations = appData.distanceMap || {};
        const rates = appData.rateMap || {};
        const inventory = appData.inventory || [];

        // 1. Destinations (Loads from distanceMap)
        destEl.innerHTML = '';
        Object.keys(destinations).forEach(k => {
            const opt = document.createElement('option');
            opt.value = k;
            opt.textContent = k;
            destEl.appendChild(opt);
        });
        if (destEl.options.length) {
            destEl.selectedIndex = 0;
            distanceEl.value = destinations[destEl.value];
        }

        // 2. Categories (Dynamically loads from inventory)
        categoryEl.innerHTML = '';
        (inventory).forEach(item => {
            const opt = document.createElement('option');
            opt.value = item.category;
            opt.textContent = item.category;
            categoryEl.appendChild(opt);
        });

        // 3. Container Types (Dynamically loads from rateMap)
        typeEl.innerHTML = '';
        Object.keys(rates).forEach(k => {
            const opt = document.createElement('option');
            opt.value = k;
            const capacity = rates[k].capacity || 0;
            opt.textContent = `${k} (Max ${capacity.toLocaleString()} kg)`;
            typeEl.appendChild(opt);
        });
    }

    // Helper: Calculates price based on formula
    function calculatePrice(type, dist) {
        const ratesMap = appData.rateMap || { Small: { rate: 5 }, Medium: { rate: 8 }, Large: { rate: 12 } };
        const rate = (ratesMap[type] && ratesMap[type].rate) || 5;
        return dist * rate;
    }

    // --- Event Listeners and Submission Logic ---

    // Price Calculation
    calcBtn.addEventListener('click', () => {
        appData = getAppData();
        const type = typeEl.value;
        const dist = Number(distanceEl.value) || 1000;
        const weight = Number(weightEl.value) || 0;
        const ratesMap = appData.rateMap || { Small: { capacity: 2000 }, Medium: { capacity: 5000 }, Large: { capacity: 10000 } };
        const allowed = (ratesMap[type] && ratesMap[type].capacity) || 2000;

        if (weight > allowed) {
            alert(`Capacity check failed: Max: ${allowed} kg`);
            return;
        }
        const price = calculatePrice(type, dist);
        priceOut.innerHTML = `<strong>Price:</strong> ${price.toLocaleString()} ₺<br> Estimated Delivery Time: ${Math.ceil(dist / 500)} days`;
    });

    // Shipment Creation logic
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        appData = getAppData();
        const name = document.getElementById('cust-name').value.trim();
        const product = document.getElementById('prod-name').value;
        const category = categoryEl.value;
        const weight = Number(weightEl.value) || 0;
        const type = typeEl.value;
        const destination = destEl.value;
        const distance = Number(distanceEl.value) || 1000;
        const ratesMap = appData.rateMap || { Small: { capacity: 2000 }, Medium: { capacity: 5000 }, Large: { capacity: 10000 } };
        const allowed = (ratesMap[type] && ratesMap[type].capacity) || 2000;

        if (!name || !product || !category || !type || !destination) {
            alert('Please fill all required fields.');
            return;
        }
        if (weight > allowed) {
            alert('Ensure weight does not exceed container capacity.');
            return;
        }


        const price = calculatePrice(type, distance);
        const id = 'SHP-' + (Math.floor(Math.random() * 9000) + 100);

        const newShipment = {
            id, customer_name: name, product, category, weight, destination, container_type: type,
            container_assigned: 'None', distance_km: distance, price, status: 'Pending',
            created_at: new Date().toISOString()
        };

        // Update Inventory (Subtract stock)
        const inventoryItem = appData.inventory.find(i => i.category === category);
        if (inventoryItem) {
            if (inventoryItem.quantity < weight) {
                alert(`Not enough stock for ${category}. Only ${inventoryItem.quantity} kg available.`);
                return;
            }
            inventoryItem.quantity -= weight;
            inventoryItem.status = inventoryItem.quantity < inventoryItem.min_stock ? 'Low' : 'OK';
        }

        // Save Shipment
        appData.shipments.push(newShipment);
        localStorage.setItem(DATA_KEY, JSON.stringify(appData));

        successMsg.innerHTML = `<strong>Success:</strong> Shipment ${id} created.`;
        successMsg.classList.remove('hidden');
        setTimeout(() => successMsg.classList.add('hidden'), 5000);

        orderOut.innerHTML = `<div class="item">Order ID: <b>${id}</b><br>Price: ${price.toLocaleString()} ₺<br>Status: Pending</div>`;
        form.reset();
        populateFields();
    });

    // Tracking logic
    trackBtn.addEventListener('click', () => {
        const id = trackInput.value.trim();
        appData = getAppData();
        const s = (appData.shipments || []).find(x => x.id === id);
        if (!s) {
            trackOut.innerHTML = `<span style="color:#c0392b;">Shipment not found.</span>`;
        } else {
            const statusClass = s.status ? s.status.toLowerCase().replace(/\s/g, '-') : '';
            trackOut.innerHTML = `
            <strong>${s.id}</strong><br>
            Product: ${s.product} (${s.category})<br>
            Status: <span class="status-${statusClass}">${s.status}</span><br>
            Assigned Container: <b>${s.container_assigned || 'Not yet assigned'}</b>
          `;
        }
    });

    clearTrackBtn.addEventListener('click', () => { trackInput.value = ''; trackOut.innerHTML = ''; });

    // Helper: Auto-corrects the weight input field if value is less than 1
    weightEl.addEventListener('change', () => {
        if (weightEl.value === '') return;
        const val = Number(weightEl.value);

        // If the value is Not a Number or less than 1, set it to 1
        if (isNaN(val) || val < 1) {
            weightEl.value = 1;
        }
    });

    // Helper: Auto-updates distance when destination changes
    destEl.addEventListener('change', () => {
        appData = getAppData(); // Get the latest data
        const newDestination = destEl.value;

        // Find the new distance from the map, provide a fallback if not found
        const newDistance = appData.distanceMap[newDestination] || 1000;

        // Update the 'Distance (km)' input field
        distanceEl.value = newDistance;

        // Clear previous price calculation
        priceOut.textContent = 'Not yet calculated.';
        orderOut.innerHTML = '';
    });

    // Initial load
    appData = getAppData();
    populateFields();
})();